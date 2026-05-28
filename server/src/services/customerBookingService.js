const {
  Guest,
  Role,
  Room,
  RoomType,
  User,
  getNextSequence,
} = require('../models')
const { createHttpError } = require('../utils/httpError')
const { normalizeRole } = require('../utils/roleUtils')
const {
  BOOKING_STATUSES,
  cancelBooking,
  createBooking,
  getBooking,
  getBookings,
} = require('./bookingService')

const DEFAULT_TAX_RATE = 0.12
const MS_PER_DAY = 24 * 60 * 60 * 1000
const OFFER_CODES = {
  HMSWELCOME: {
    label: 'HMSWELCOME',
    type: 'percent',
    value: 15,
    minSubtotal: 0,
  },
  STAYSMART: {
    label: 'STAYSMART',
    type: 'flat',
    value: 500,
    minSubtotal: 2500,
  },
  WEEKEND10: {
    label: 'WEEKEND10',
    type: 'percent',
    value: 10,
    minSubtotal: 0,
  },
}

function toNumber(value, defaultValue = 0) {
  const parsed = Number(value)
  if (Number.isNaN(parsed)) {
    return defaultValue
  }
  return parsed
}

function toMoney(value) {
  return Number(toNumber(value, 0).toFixed(2))
}

function splitFullName(fullName) {
  const parts = String(fullName || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  if (!parts.length) {
    return {
      firstName: 'Guest',
      lastName: 'User',
    }
  }

  if (parts.length === 1) {
    return {
      firstName: parts[0],
      lastName: 'Guest',
    }
  }

  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(' '),
  }
}

function parseDate(value, label) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    throw createHttpError(400, `${label} must be a valid date.`)
  }
  return date
}

function validateDateRange(checkInDate, checkOutDate) {
  const checkIn = parseDate(checkInDate, 'check_in_date')
  const checkOut = parseDate(checkOutDate, 'check_out_date')
  if (checkOut <= checkIn) {
    throw createHttpError(400, 'check_out_date must be after check_in_date.')
  }
  return { checkIn, checkOut }
}

function getNights(checkInDate, checkOutDate) {
  const diff = checkOutDate.getTime() - checkInDate.getTime()
  return Math.max(1, Math.ceil(diff / MS_PER_DAY))
}

function normalizeOfferCode(value) {
  return String(value || '')
    .trim()
    .toUpperCase()
}

function getDiscountForOffer(subtotal, couponCode) {
  const normalizedCouponCode = normalizeOfferCode(couponCode)
  const offer = OFFER_CODES[normalizedCouponCode]

  if (!offer || subtotal < offer.minSubtotal) {
    return {
      appliedCoupon: null,
      discountAmount: 0,
    }
  }

  const rawDiscount =
    offer.type === 'percent'
      ? subtotal * (offer.value / 100)
      : offer.value

  return {
    appliedCoupon: offer.label,
    discountAmount: toMoney(Math.min(subtotal, rawDiscount)),
  }
}

async function getCustomerUser(userId) {
  const normalizedUserId = toNumber(userId, NaN)
  if (Number.isNaN(normalizedUserId) || normalizedUserId < 1) {
    throw createHttpError(401, 'Unauthorized user.')
  }

  const user = await User.findOne({ id: normalizedUserId }).lean()
  if (!user) {
    throw createHttpError(404, 'User not found.')
  }

  const role = await Role.findOne({ id: user.roleId }).select('name').lean()
  if (normalizeRole(role?.name) !== 'customer') {
    throw createHttpError(403, 'This resource is only available for customer accounts.')
  }

  return user
}

async function findGuestLinkedToUser(user) {
  const conditions = []
  if (user.email) {
    conditions.push({ email: user.email })
  }
  if (user.phone) {
    conditions.push({ phone: user.phone })
  }

  if (!conditions.length) {
    return null
  }

  return Guest.findOne({ $or: conditions }).sort({ updatedAt: -1 })
}

async function ensureGuestForUser(user) {
  let guest = await findGuestLinkedToUser(user)
  const { firstName, lastName } = splitFullName(user.fullName)

  if (!guest) {
    try {
      guest = await Guest.create({
        id: await getNextSequence('guests'),
        firstName,
        lastName,
        email: user.email || null,
        phone: user.phone || null,
        status: 'active',
      })
    } catch (error) {
      if (error?.code === 11000) {
        guest = await findGuestLinkedToUser(user)
      }
      if (!guest) {
        throw createHttpError(500, 'Unable to prepare guest profile for this user.')
      }
    }
  }

  if (guest.status === 'blacklisted') {
    throw createHttpError(403, 'Your guest profile is restricted from creating bookings.')
  }

  const updates = {}
  if (!guest.firstName) {
    updates.firstName = firstName
  }
  if (!guest.lastName) {
    updates.lastName = lastName
  }
  if (!guest.email && user.email) {
    updates.email = user.email
  }
  if (!guest.phone && user.phone) {
    updates.phone = user.phone
  }

  if (Object.keys(updates).length) {
    await Guest.updateOne(
      { id: guest.id },
      {
        $set: updates,
      },
    )
    guest = await Guest.findOne({ id: guest.id })
  }

  return {
    id: guest.id,
    firstName: guest.firstName,
    lastName: guest.lastName,
    email: guest.email,
    phone: guest.phone,
    status: guest.status,
  }
}

async function getExistingGuestForUser(user) {
  const guest = await findGuestLinkedToUser(user)
  if (!guest) {
    return null
  }

  if (guest.status === 'blacklisted') {
    throw createHttpError(403, 'Your guest profile is restricted from viewing bookings.')
  }

  return {
    id: guest.id,
    firstName: guest.firstName,
    lastName: guest.lastName,
    email: guest.email,
    phone: guest.phone,
    status: guest.status,
  }
}

async function getCustomerBookings(userId, filters = {}) {
  const user = await getCustomerUser(userId)
  const guest = await getExistingGuestForUser(user)

  if (!guest) {
    return {
      bookings: [],
      pagination: {
        page: Math.max(1, toNumber(filters.page, 1)),
        limit: Math.min(100, Math.max(1, toNumber(filters.limit, 10))),
        total: 0,
        totalPages: 1,
      },
      guest: null,
    }
  }

  if (filters.bookingStatus) {
    const normalizedBookingStatus = String(filters.bookingStatus).trim().toLowerCase()
    if (!BOOKING_STATUSES.includes(normalizedBookingStatus)) {
      throw createHttpError(
        400,
        `bookingStatus must be one of: ${BOOKING_STATUSES.join(', ')}.`,
      )
    }
  }

  const response = await getBookings({
    page: filters.page,
    limit: filters.limit,
    search: filters.search,
    bookingStatus: filters.bookingStatus,
    guestId: guest.id,
  })

  return {
    bookings: response.bookings,
    pagination: response.pagination,
    guest,
  }
}

async function getCustomerBookingById(userId, bookingId) {
  const user = await getCustomerUser(userId)
  const guest = await getExistingGuestForUser(user)
  if (!guest) {
    throw createHttpError(404, 'Booking not found.')
  }

  const booking = await getBooking(bookingId)
  if (booking.guestId !== guest.id) {
    throw createHttpError(404, 'Booking not found.')
  }

  return booking
}

async function cancelCustomerBooking(userId, bookingId) {
  const booking = await getCustomerBookingById(userId, bookingId)

  if (!['pending', 'confirmed'].includes(booking.bookingStatus)) {
    throw createHttpError(400, 'Only pending or confirmed bookings can be cancelled online.')
  }

  return cancelBooking(bookingId)
}

async function createCustomerBooking(userId, payload = {}) {
  const user = await getCustomerUser(userId)
  const guest = await ensureGuestForUser(user)

  const roomId = toNumber(payload.roomId, NaN)
  if (Number.isNaN(roomId) || roomId < 1) {
    throw createHttpError(400, 'room_id must be a positive number.')
  }

  const room = await Room.findOne({ id: roomId }).lean()
  if (!room) {
    throw createHttpError(404, 'Room not found.')
  }

  const roomType = await RoomType.findOne({ id: room.roomTypeId }).lean()

  const adults = Math.max(1, toNumber(payload.adults, 1))
  const children = Math.max(0, toNumber(payload.children, 0))
  const totalGuests = adults + children
  if (room.capacity && totalGuests > toNumber(room.capacity, 2)) {
    throw createHttpError(
      400,
      `This room allows up to ${room.capacity} guests. Please reduce adults/children.`,
    )
  }

  const { checkIn, checkOut } = validateDateRange(payload.checkInDate, payload.checkOutDate)
  const nights = getNights(checkIn, checkOut)

  const nightlyRate = toMoney(roomType?.basePrice || 0)
  const totalAmount = toMoney(nightlyRate * nights)
  const { appliedCoupon, discountAmount } = getDiscountForOffer(totalAmount, payload.couponCode)
  const taxableAmount = Math.max(0, totalAmount - discountAmount)
  const taxAmount = toMoney(taxableAmount * DEFAULT_TAX_RATE)
  const finalAmount = toMoney(taxableAmount + taxAmount)
  const paymentMode = String(payload.paymentMode || 'pay_at_hotel').trim()
  const specialRequests = [
    payload.specialRequests,
    paymentMode ? `Payment preference: ${paymentMode}` : null,
    appliedCoupon ? `Coupon applied: ${appliedCoupon}` : null,
  ]
    .filter(Boolean)
    .join('\n')

  const booking = await createBooking(
    {
      guestId: guest.id,
      roomId,
      checkInDate: payload.checkInDate,
      checkOutDate: payload.checkOutDate,
      adults,
      children,
      totalAmount,
      discount: discountAmount,
      tax: taxAmount,
      finalAmount,
      bookingStatus: 'pending',
      paymentStatus: 'pending',
      paidAmount: 0,
      specialRequests,
      bookingSource: 'website',
    },
    user.id,
  )

  return {
    booking,
    pricing: {
      nights,
      nightlyRate,
      totalAmount,
      discountAmount,
      taxAmount,
      finalAmount,
      appliedCoupon,
      paymentMode,
    },
  }
}

module.exports = {
  cancelCustomerBooking,
  createCustomerBooking,
  getCustomerBookingById,
  getCustomerBookings,
}
