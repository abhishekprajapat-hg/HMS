const {
  Booking,
  Guest,
  Invoice,
  Payment,
  Room,
  RoomType,
  getNextSequence,
} = require('../models')
const { createHttpError } = require('../utils/httpError')

const SUCCESS_PAYMENT_STATUSES = ['paid', 'partially_refunded']

function toNumber(value, defaultValue = 0) {
  const parsed = Number(value)
  if (Number.isNaN(parsed)) {
    return defaultValue
  }
  return parsed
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

function calculateStayNights(checkInDateValue, checkOutDateValue) {
  const checkInDate = new Date(checkInDateValue)
  const checkOutDate = new Date(checkOutDateValue)

  if (Number.isNaN(checkInDate.getTime()) || Number.isNaN(checkOutDate.getTime())) {
    return 1
  }

  const millisecondsPerDay = 24 * 60 * 60 * 1000
  const differenceInMilliseconds = checkOutDate.getTime() - checkInDate.getTime()
  return Math.max(1, Math.ceil(differenceInMilliseconds / millisecondsPerDay))
}

function buildInvoiceNumber(bookingId, invoiceId) {
  const now = new Date()
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
    2,
    '0',
  )}${String(now.getDate()).padStart(2, '0')}`
  return `INV-${datePart}-${bookingId}-${invoiceId}`
}

function derivePaymentStatus(finalAmount, paidAmount) {
  const normalizedFinalAmount = Math.max(0, toNumber(finalAmount))
  const normalizedPaidAmount = Math.max(0, toNumber(paidAmount))

  if (normalizedFinalAmount === 0) {
    return 'paid'
  }
  if (normalizedPaidAmount <= 0) {
    return 'pending'
  }
  if (normalizedPaidAmount < normalizedFinalAmount) {
    return 'partial'
  }
  return 'paid'
}

function deriveInvoiceStatus({ bookingStatus, dueDate, balanceDue }) {
  const normalizedBookingStatus = String(bookingStatus || '').toLowerCase()
  if (normalizedBookingStatus === 'cancelled') {
    return 'cancelled'
  }

  const normalizedBalanceDue = Math.max(0, toNumber(balanceDue))
  if (normalizedBalanceDue === 0) {
    return 'paid'
  }

  const now = new Date()
  const normalizedDueDate = new Date(dueDate)
  if (!Number.isNaN(normalizedDueDate.getTime()) && normalizedDueDate < now) {
    return 'overdue'
  }

  return 'issued'
}

async function ensureBookingAndRelations(bookingId) {
  const normalizedBookingId = toNumber(bookingId, NaN)
  if (Number.isNaN(normalizedBookingId)) {
    throw createHttpError(400, 'Invalid booking id.')
  }

  const booking = await Booking.findOne({ id: normalizedBookingId }).lean()
  if (!booking) {
    throw createHttpError(404, 'Booking not found.')
  }

  const [guest, room] = await Promise.all([
    Guest.findOne({ id: booking.guestId }).lean(),
    Room.findOne({ id: booking.roomId }).lean(),
  ])

  if (!guest) {
    throw createHttpError(404, 'Guest not found for this booking.')
  }
  if (!room) {
    throw createHttpError(404, 'Room not found for this booking.')
  }

  const roomType = await RoomType.findOne({ id: room.roomTypeId }).lean()

  return {
    booking,
    guest,
    room,
    roomType,
  }
}

async function getBookingPaidAmount(bookingId) {
  const rows = await Payment.aggregate([
    {
      $match: {
        bookingId: toNumber(bookingId),
        status: { $in: SUCCESS_PAYMENT_STATUSES },
      },
    },
    {
      $group: {
        _id: null,
        totalPaidAmount: { $sum: '$amount' },
      },
    },
  ])

  return Math.max(0, toNumber(rows[0]?.totalPaidAmount))
}

function computeChargeBreakdown({ booking, roomType, paidAmount }) {
  const stayNights = calculateStayNights(booking.checkInDate, booking.checkOutDate)
  const nightlyRate = Math.max(0, toNumber(roomType?.basePrice))
  const bookingSubtotal = Math.max(0, toNumber(booking.totalAmount))
  const discountAmount = Math.max(0, toNumber(booking.discountAmount))
  const taxAmount = Math.max(0, toNumber(booking.taxAmount))

  let roomCharges = nightlyRate * stayNights
  if (roomCharges === 0 && bookingSubtotal > 0) {
    roomCharges = bookingSubtotal
  }

  let serviceCharges = bookingSubtotal - roomCharges
  if (serviceCharges < 0) {
    if (bookingSubtotal > 0 && roomCharges > bookingSubtotal) {
      roomCharges = bookingSubtotal
    }
    serviceCharges = 0
  }

  const subtotal = Math.max(0, roomCharges + serviceCharges)
  const computedFinalAmount = subtotal + taxAmount - discountAmount
  const finalAmount = Math.max(
    0,
    toNumber(booking.finalAmount) > 0 ? toNumber(booking.finalAmount) : computedFinalAmount,
  )
  const normalizedPaidAmount = Math.max(0, toNumber(paidAmount))
  const balanceDue = Math.max(0, finalAmount - normalizedPaidAmount)
  const paymentStatus = derivePaymentStatus(finalAmount, normalizedPaidAmount)

  return {
    stayNights,
    nightlyRate,
    roomCharges,
    serviceCharges,
    subtotal,
    taxAmount,
    discountAmount,
    finalAmount,
    paidAmount: normalizedPaidAmount,
    balanceDue,
    paymentStatus,
  }
}

async function syncBookingPaymentSnapshot(bookingId, breakdown) {
  await Booking.updateOne(
    { id: toNumber(bookingId) },
    {
      $set: {
        paidAmount: breakdown.paidAmount,
        paymentStatus: breakdown.paymentStatus,
      },
    },
  )
}

function mapInvoiceDocumentToResponse({
  invoice,
  booking,
  guest,
  room,
  roomType,
  chargeBreakdown,
}) {
  return {
    id: invoice.id,
    invoiceNumber: invoice.invoiceNumber,
    invoiceStatus: invoice.status,
    booking: {
      id: booking.id,
      bookingCode: booking.bookingCode,
      bookingStatus: booking.status,
      paymentStatus: chargeBreakdown.paymentStatus,
      checkInDate: formatDateOnly(booking.checkInDate),
      checkOutDate: formatDateOnly(booking.checkOutDate),
      roomId: room.id,
      roomNumber: room.roomNumber,
      roomTypeId: room.roomTypeId,
      roomTypeName: roomType?.name || null,
      guestId: guest.id,
      guestName: `${guest.firstName} ${guest.lastName}`.trim(),
      guestEmail: guest.email || null,
      guestPhone: guest.phone || null,
    },
    stay: {
      nights: chargeBreakdown.stayNights,
      nightlyRate: chargeBreakdown.nightlyRate,
    },
    charges: {
      roomCharges: chargeBreakdown.roomCharges,
      serviceCharges: chargeBreakdown.serviceCharges,
      subtotal: chargeBreakdown.subtotal,
      taxAmount: chargeBreakdown.taxAmount,
      discountAmount: chargeBreakdown.discountAmount,
      finalAmount: chargeBreakdown.finalAmount,
      paidAmount: chargeBreakdown.paidAmount,
      balanceDue: chargeBreakdown.balanceDue,
    },
    issuedDate: formatDateOnly(invoice.issuedDate),
    dueDate: formatDateOnly(invoice.dueDate),
    notes: invoice.notes,
    createdAt: invoice.createdAt,
    updatedAt: invoice.updatedAt,
  }
}

async function upsertInvoiceForBooking(bookingId) {
  const { booking, guest, room, roomType } = await ensureBookingAndRelations(bookingId)
  const paidAmount = await getBookingPaidAmount(booking.id)
  const chargeBreakdown = computeChargeBreakdown({
    booking,
    roomType,
    paidAmount,
  })

  await syncBookingPaymentSnapshot(booking.id, chargeBreakdown)

  const existingInvoice = await Invoice.findOne({ bookingId: booking.id }).lean()
  const dueDate = booking.checkOutDate ? new Date(booking.checkOutDate) : new Date()
  if (booking.checkOutDate) {
    dueDate.setHours(23, 59, 59, 999)
  }
  const issuedDate = existingInvoice?.issuedDate ? new Date(existingInvoice.issuedDate) : new Date()
  const invoiceStatus = deriveInvoiceStatus({
    bookingStatus: booking.status,
    dueDate,
    balanceDue: chargeBreakdown.balanceDue,
  })

  const invoicePayload = {
    bookingId: booking.id,
    guestId: guest.id,
    issuedDate,
    dueDate,
    subtotal: chargeBreakdown.subtotal,
    taxAmount: chargeBreakdown.taxAmount,
    discountAmount: chargeBreakdown.discountAmount,
    totalAmount: chargeBreakdown.finalAmount,
    balanceDue: chargeBreakdown.balanceDue,
    status: invoiceStatus,
    notes:
      chargeBreakdown.serviceCharges > 0
        ? 'Includes room and service charges.'
        : 'Room charges only.',
  }

  if (existingInvoice) {
    await Invoice.updateOne(
      { id: existingInvoice.id },
      {
        $set: invoicePayload,
      },
    )
  } else {
    const nextInvoiceId = await getNextSequence('invoices')
    await Invoice.create({
      id: nextInvoiceId,
      invoiceNumber: buildInvoiceNumber(booking.id, nextInvoiceId),
      ...invoicePayload,
    })
  }

  const invoice = await Invoice.findOne({ bookingId: booking.id }).lean()
  if (!invoice) {
    throw createHttpError(500, 'Unable to generate invoice.')
  }

  return mapInvoiceDocumentToResponse({
    invoice,
    booking,
    guest,
    room,
    roomType,
    chargeBreakdown,
  })
}

async function getInvoiceByBookingId(bookingId) {
  return upsertInvoiceForBooking(bookingId)
}

module.exports = {
  getInvoiceByBookingId,
  upsertInvoiceForBooking,
}
