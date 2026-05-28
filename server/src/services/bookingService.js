const { Booking, Guest, Room, getNextSequence } = require('../models')
const { createHttpError } = require('../utils/httpError')
const { recalculateRoomOperationalStatus } = require('./roomStatusService')

const BOOKING_STATUSES = ['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled']
const PAYMENT_STATUSES = ['pending', 'partial', 'paid', 'refunded']
const BOOKING_SOURCES = ['walk_in', 'website', 'ota', 'phone', 'corporate']
const ACTIVE_BOOKING_STATUSES = ['pending', 'confirmed', 'checked_in']

function toNumber(value, defaultValue = 0) {
  const parsed = Number(value)
  if (Number.isNaN(parsed)) {
    return defaultValue
  }
  return parsed
}

function sanitizePagination({ page = 1, limit = 10 }) {
  const safePage = Math.max(1, toNumber(page, 1))
  const safeLimit = Math.min(100, Math.max(1, toNumber(limit, 10)))
  return {
    page: safePage,
    limit: safeLimit,
    offset: (safePage - 1) * safeLimit,
  }
}

function normalizeStatus(status) {
  const normalized = String(status || '')
    .trim()
    .toLowerCase()
  if (!BOOKING_STATUSES.includes(normalized)) {
    return null
  }
  return normalized
}

function normalizePaymentStatus(status) {
  const normalized = String(status || '')
    .trim()
    .toLowerCase()
  if (!PAYMENT_STATUSES.includes(normalized)) {
    return null
  }
  return normalized
}

function normalizeBookingSource(source) {
  const normalized = String(source || '')
    .trim()
    .toLowerCase()
  if (!BOOKING_SOURCES.includes(normalized)) {
    return null
  }
  return normalized
}

function parseDate(dateValue, label) {
  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) {
    throw createHttpError(400, `Invalid ${label}.`)
  }
  return date
}

function formatDateOnly(value) {
  if (!value) {
    return null
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return null
  }
  return date.toISOString().slice(0, 10)
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function validateDateRange(checkInDate, checkOutDate) {
  const checkIn = parseDate(checkInDate, 'check-in or check-out date')
  const checkOut = parseDate(checkOutDate, 'check-in or check-out date')

  if (checkOut <= checkIn) {
    throw createHttpError(400, 'Check-out date must be after check-in date.')
  }
}

function buildFinalAmount({ totalAmount, discount, tax, finalAmount }) {
  const normalizedTotalAmount = toNumber(totalAmount, 0)
  const normalizedDiscount = toNumber(discount, 0)
  const normalizedTax = toNumber(tax, 0)
  const normalizedFinalAmount = toNumber(finalAmount, NaN)

  if (!Number.isNaN(normalizedFinalAmount)) {
    return {
      totalAmount: normalizedTotalAmount,
      discount: normalizedDiscount,
      tax: normalizedTax,
      finalAmount: normalizedFinalAmount,
    }
  }

  return {
    totalAmount: normalizedTotalAmount,
    discount: normalizedDiscount,
    tax: normalizedTax,
    finalAmount: normalizedTotalAmount - normalizedDiscount + normalizedTax,
  }
}

function buildBookingCode() {
  const now = new Date()
  const pad = (value) => String(value).padStart(2, '0')
  const datePart = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`
  const timePart = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
  const randomPart = Math.floor(Math.random() * 9000 + 1000)
  return `BKG-${datePart}-${timePart}-${randomPart}`
}

function mapBookingRow(row) {
  return {
    id: row.id,
    bookingCode: row.bookingCode,
    guestId: row.guestId,
    roomId: row.roomId,
    guestName: row.guestName || null,
    roomNumber: row.roomNumber || null,
    checkInDate: formatDateOnly(row.checkInDate),
    checkOutDate: formatDateOnly(row.checkOutDate),
    checkInAt: row.checkInAt,
    checkOutAt: row.checkOutAt,
    adults: toNumber(row.adults, 1),
    children: toNumber(row.children, 0),
    bookingSource: row.bookingSource || 'walk_in',
    totalAmount: toNumber(row.totalAmount),
    discount: toNumber(row.discountAmount),
    tax: toNumber(row.taxAmount),
    finalAmount: toNumber(row.finalAmount),
    bookingStatus: row.status,
    paymentStatus: row.paymentStatus,
    paidAmount: toNumber(row.paidAmount),
    specialRequests: row.specialRequests,
    createdByUserId: row.createdByUserId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

async function getGuestById(guestId) {
  return Guest.findOne({ id: toNumber(guestId) }).select('id firstName lastName status').lean()
}

async function getRoomById(roomId) {
  return Room.findOne({ id: toNumber(roomId) }).select('id roomNumber status').lean()
}

async function ensureGuestExists(guestId) {
  const guest = await getGuestById(guestId)
  if (!guest) {
    throw createHttpError(404, 'Guest not found.')
  }
  return guest
}

async function ensureRoomExists(roomId) {
  const room = await getRoomById(roomId)
  if (!room) {
    throw createHttpError(404, 'Room not found.')
  }
  return room
}

async function getBookingDocumentById(bookingId) {
  return Booking.findOne({ id: toNumber(bookingId) }).lean()
}

async function enrichBookings(bookings) {
  if (!bookings.length) {
    return []
  }

  const guestIds = [...new Set(bookings.map((booking) => booking.guestId))]
  const roomIds = [...new Set(bookings.map((booking) => booking.roomId))]

  const [guests, rooms] = await Promise.all([
    Guest.find({ id: { $in: guestIds } }).select('id firstName lastName').lean(),
    Room.find({ id: { $in: roomIds } }).select('id roomNumber').lean(),
  ])

  const guestNamesById = guests.reduce((accumulator, guest) => {
    accumulator.set(guest.id, `${guest.firstName} ${guest.lastName}`.trim())
    return accumulator
  }, new Map())
  const roomNumbersById = rooms.reduce((accumulator, room) => {
    accumulator.set(room.id, room.roomNumber)
    return accumulator
  }, new Map())

  return bookings.map((booking) => ({
    ...booking,
    guestName: guestNamesById.get(booking.guestId) || null,
    roomNumber: roomNumbersById.get(booking.roomId) || null,
  }))
}

async function getBookingByIdRaw(bookingId) {
  const booking = await getBookingDocumentById(bookingId)
  if (!booking) {
    return null
  }

  const [enrichedBooking] = await enrichBookings([booking])
  return enrichedBooking || null
}

async function ensureBookingExists(bookingId) {
  const booking = await getBookingDocumentById(bookingId)
  if (!booking) {
    throw createHttpError(404, 'Booking not found.')
  }
  return booking
}

async function getOverlappingBookings({
  roomId,
  checkInDate,
  checkOutDate,
  excludeBookingId = null,
}) {
  const normalizedRoomId = toNumber(roomId)
  const query = {
    roomId: normalizedRoomId,
    status: { $in: ACTIVE_BOOKING_STATUSES },
    checkInDate: { $lt: parseDate(checkOutDate, 'check-out date') },
    checkOutDate: { $gt: parseDate(checkInDate, 'check-in date') },
  }

  if (excludeBookingId) {
    query.id = { $ne: toNumber(excludeBookingId) }
  }

  const rows = await Booking.find(query)
    .sort({ checkInDate: 1 })
    .select('id bookingCode status checkInDate checkOutDate')
    .lean()

  return rows.map((row) => ({
    id: row.id,
    bookingCode: row.bookingCode,
    bookingStatus: row.status,
    checkInDate: formatDateOnly(row.checkInDate),
    checkOutDate: formatDateOnly(row.checkOutDate),
  }))
}

async function checkRoomAvailabilityByDateRange({
  roomId,
  checkInDate,
  checkOutDate,
  excludeBookingId = null,
}) {
  await ensureRoomExists(roomId)
  validateDateRange(checkInDate, checkOutDate)

  const conflicts = await getOverlappingBookings({
    roomId,
    checkInDate,
    checkOutDate,
    excludeBookingId,
  })

  return {
    available: conflicts.length === 0,
    conflicts,
  }
}

async function syncRoomStatusWithBookings(roomId) {
  await recalculateRoomOperationalStatus(roomId)
}

async function buildBookingQuery({
  search = '',
  roomId,
  guestId,
  bookingStatus,
  paymentStatus,
  dateFrom,
  dateTo,
}) {
  const query = {}
  const normalizedSearch = String(search || '').trim()

  if (roomId) {
    query.roomId = toNumber(roomId)
  }

  if (guestId) {
    query.guestId = toNumber(guestId)
  }

  const normalizedBookingStatus = normalizeStatus(bookingStatus)
  if (normalizedBookingStatus) {
    query.status = normalizedBookingStatus
  }

  const normalizedPaymentStatus = normalizePaymentStatus(paymentStatus)
  if (normalizedPaymentStatus) {
    query.paymentStatus = normalizedPaymentStatus
  }

  if (dateFrom) {
    query.checkInDate = {
      ...(query.checkInDate || {}),
      $gte: parseDate(dateFrom, 'dateFrom'),
    }
  }

  if (dateTo) {
    query.checkOutDate = {
      ...(query.checkOutDate || {}),
      $lte: parseDate(dateTo, 'dateTo'),
    }
  }

  if (normalizedSearch) {
    const regex = new RegExp(escapeRegex(normalizedSearch), 'i')
    const [matchingGuestIds, matchingRoomIds] = await Promise.all([
      Guest.find({
        $or: [{ firstName: regex }, { lastName: regex }],
      }).distinct('id'),
      Room.find({ roomNumber: regex }).distinct('id'),
    ])

    query.$or = [
      { bookingCode: regex },
      { guestId: { $in: matchingGuestIds } },
      { roomId: { $in: matchingRoomIds } },
    ]
  }

  return query
}

async function getBookings(filters = {}) {
  const pagination = sanitizePagination({
    page: filters.page,
    limit: filters.limit,
  })

  const query = await buildBookingQuery(filters)

  const [total, rows] = await Promise.all([
    Booking.countDocuments(query),
    Booking.find(query)
      .sort({ createdAt: -1 })
      .skip(pagination.offset)
      .limit(pagination.limit)
      .lean(),
  ])

  const enrichedRows = await enrichBookings(rows)
  return {
    bookings: enrichedRows.map(mapBookingRow),
    pagination: {
      page: pagination.page,
      limit: pagination.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / pagination.limit)),
    },
  }
}

async function getBooking(bookingId) {
  const booking = await getBookingByIdRaw(bookingId)
  if (!booking) {
    throw createHttpError(404, 'Booking not found.')
  }
  return mapBookingRow(booking)
}

async function createBooking(payload, createdByUserId) {
  await ensureGuestExists(payload.guestId)
  await ensureRoomExists(payload.roomId)
  validateDateRange(payload.checkInDate, payload.checkOutDate)

  const requestedBookingStatus = normalizeStatus(payload.bookingStatus || 'pending')
  if (!requestedBookingStatus) {
    throw createHttpError(400, 'Invalid booking status.')
  }

  const requestedPaymentStatus = normalizePaymentStatus(payload.paymentStatus || 'pending')
  if (!requestedPaymentStatus) {
    throw createHttpError(400, 'Invalid payment status.')
  }

  const requestedBookingSource = normalizeBookingSource(payload.bookingSource || 'walk_in')
  if (!requestedBookingSource) {
    throw createHttpError(400, 'Invalid booking source.')
  }

  const availability = await checkRoomAvailabilityByDateRange({
    roomId: payload.roomId,
    checkInDate: payload.checkInDate,
    checkOutDate: payload.checkOutDate,
  })

  if (!availability.available) {
    throw createHttpError(
      409,
      'Room is not available for the selected date range. Please choose another room or dates.',
    )
  }

  const amounts = buildFinalAmount({
    totalAmount: payload.totalAmount,
    discount: payload.discount,
    tax: payload.tax,
    finalAmount: payload.finalAmount,
  })

  const bookingId = await getNextSequence('bookings')
  await Booking.create({
    id: bookingId,
    bookingCode: buildBookingCode(),
    guestId: toNumber(payload.guestId),
    roomId: toNumber(payload.roomId),
    checkInDate: parseDate(payload.checkInDate, 'check-in date'),
    checkOutDate: parseDate(payload.checkOutDate, 'check-out date'),
    adults: toNumber(payload.adults, 1),
    children: toNumber(payload.children, 0),
    status: requestedBookingStatus,
    bookingSource: requestedBookingSource,
    totalAmount: amounts.totalAmount,
    discountAmount: amounts.discount,
    taxAmount: amounts.tax,
    finalAmount: amounts.finalAmount,
    paymentStatus: requestedPaymentStatus,
    paidAmount: toNumber(payload.paidAmount, 0),
    specialRequests: payload.specialRequests || null,
    createdByUserId: createdByUserId || null,
  })

  await syncRoomStatusWithBookings(payload.roomId)
  const booking = await getBookingByIdRaw(bookingId)
  return mapBookingRow(booking)
}

async function updateBooking(bookingId, payload) {
  const normalizedBookingId = toNumber(bookingId)
  const existingBooking = await ensureBookingExists(normalizedBookingId)

  if (existingBooking.status === 'checked_out' || existingBooking.status === 'cancelled') {
    throw createHttpError(
      400,
      'Checked-out or cancelled bookings cannot be updated. Use a new booking instead.',
    )
  }

  const nextGuestId = Object.prototype.hasOwnProperty.call(payload, 'guestId')
    ? toNumber(payload.guestId)
    : existingBooking.guestId
  const nextRoomId = Object.prototype.hasOwnProperty.call(payload, 'roomId')
    ? toNumber(payload.roomId)
    : existingBooking.roomId
  const nextCheckInDate = Object.prototype.hasOwnProperty.call(payload, 'checkInDate')
    ? payload.checkInDate
    : existingBooking.checkInDate
  const nextCheckOutDate = Object.prototype.hasOwnProperty.call(payload, 'checkOutDate')
    ? payload.checkOutDate
    : existingBooking.checkOutDate

  await ensureGuestExists(nextGuestId)
  await ensureRoomExists(nextRoomId)
  validateDateRange(nextCheckInDate, nextCheckOutDate)

  const availability = await checkRoomAvailabilityByDateRange({
    roomId: nextRoomId,
    checkInDate: nextCheckInDate,
    checkOutDate: nextCheckOutDate,
    excludeBookingId: normalizedBookingId,
  })
  if (!availability.available) {
    throw createHttpError(
      409,
      'Room is not available for the selected date range. Please choose another room or dates.',
    )
  }

  const updates = {}

  if (Object.prototype.hasOwnProperty.call(payload, 'guestId')) {
    updates.guestId = toNumber(payload.guestId)
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'roomId')) {
    updates.roomId = toNumber(payload.roomId)
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'checkInDate')) {
    updates.checkInDate = parseDate(payload.checkInDate, 'check-in date')
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'checkOutDate')) {
    updates.checkOutDate = parseDate(payload.checkOutDate, 'check-out date')
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'adults')) {
    updates.adults = payload.adults
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'children')) {
    updates.children = payload.children
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'specialRequests')) {
    updates.specialRequests = payload.specialRequests || null
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'paidAmount')) {
    updates.paidAmount = payload.paidAmount
  }

  if (
    Object.prototype.hasOwnProperty.call(payload, 'totalAmount') ||
    Object.prototype.hasOwnProperty.call(payload, 'discount') ||
    Object.prototype.hasOwnProperty.call(payload, 'tax') ||
    Object.prototype.hasOwnProperty.call(payload, 'finalAmount')
  ) {
    const amounts = buildFinalAmount({
      totalAmount: Object.prototype.hasOwnProperty.call(payload, 'totalAmount')
        ? payload.totalAmount
        : existingBooking.totalAmount,
      discount: Object.prototype.hasOwnProperty.call(payload, 'discount')
        ? payload.discount
        : existingBooking.discountAmount,
      tax: Object.prototype.hasOwnProperty.call(payload, 'tax')
        ? payload.tax
        : existingBooking.taxAmount,
      finalAmount: Object.prototype.hasOwnProperty.call(payload, 'finalAmount')
        ? payload.finalAmount
        : existingBooking.finalAmount,
    })

    updates.totalAmount = amounts.totalAmount
    updates.discountAmount = amounts.discount
    updates.taxAmount = amounts.tax
    updates.finalAmount = amounts.finalAmount
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'bookingStatus')) {
    const normalizedBookingStatus = normalizeStatus(payload.bookingStatus)
    if (!normalizedBookingStatus) {
      throw createHttpError(400, 'Invalid booking status.')
    }
    updates.status = normalizedBookingStatus
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'paymentStatus')) {
    const normalizedPaymentStatus = normalizePaymentStatus(payload.paymentStatus)
    if (!normalizedPaymentStatus) {
      throw createHttpError(400, 'Invalid payment status.')
    }
    updates.paymentStatus = normalizedPaymentStatus
  }

  if (Object.keys(updates).length) {
    await Booking.updateOne(
      { id: normalizedBookingId },
      {
        $set: updates,
      },
    )
  }

  if (existingBooking.roomId !== nextRoomId) {
    await syncRoomStatusWithBookings(existingBooking.roomId)
  }
  await syncRoomStatusWithBookings(nextRoomId)

  const updatedBooking = await getBookingByIdRaw(normalizedBookingId)
  return mapBookingRow(updatedBooking)
}

async function cancelBooking(bookingId) {
  const normalizedBookingId = toNumber(bookingId)
  const booking = await ensureBookingExists(normalizedBookingId)

  if (booking.status === 'checked_out') {
    throw createHttpError(400, 'Checked-out booking cannot be cancelled.')
  }

  if (booking.status === 'cancelled') {
    const existingBooking = await getBookingByIdRaw(normalizedBookingId)
    return mapBookingRow(existingBooking)
  }

  await Booking.updateOne(
    { id: normalizedBookingId },
    {
      $set: {
        status: 'cancelled',
      },
    },
  )

  await syncRoomStatusWithBookings(booking.roomId)
  const cancelledBooking = await getBookingByIdRaw(normalizedBookingId)
  return mapBookingRow(cancelledBooking)
}

async function checkInGuest(bookingId) {
  const normalizedBookingId = toNumber(bookingId)
  const booking = await ensureBookingExists(normalizedBookingId)

  if (!['pending', 'confirmed'].includes(booking.status)) {
    throw createHttpError(
      400,
      'Only pending or confirmed bookings can be checked in.',
    )
  }

  await Booking.updateOne(
    { id: normalizedBookingId },
    {
      $set: {
        status: 'checked_in',
        checkInAt: new Date(),
      },
    },
  )

  await syncRoomStatusWithBookings(booking.roomId)
  const updatedBooking = await getBookingByIdRaw(normalizedBookingId)
  return mapBookingRow(updatedBooking)
}

async function checkOutGuest(bookingId) {
  const normalizedBookingId = toNumber(bookingId)
  const booking = await ensureBookingExists(normalizedBookingId)

  if (booking.status !== 'checked_in') {
    throw createHttpError(400, 'Only checked-in bookings can be checked out.')
  }

  await Booking.updateOne(
    { id: normalizedBookingId },
    {
      $set: {
        status: 'checked_out',
        checkOutAt: new Date(),
      },
    },
  )

  await syncRoomStatusWithBookings(booking.roomId)
  const updatedBooking = await getBookingByIdRaw(normalizedBookingId)
  return mapBookingRow(updatedBooking)
}

module.exports = {
  BOOKING_SOURCES,
  BOOKING_STATUSES,
  PAYMENT_STATUSES,
  getBookings,
  getBooking,
  createBooking,
  updateBooking,
  cancelBooking,
  checkInGuest,
  checkOutGuest,
  checkRoomAvailabilityByDateRange,
  syncRoomStatusWithBookings,
}
