const { Booking, Payment, getNextSequence } = require('../models')
const { createHttpError } = require('../utils/httpError')
const { upsertInvoiceForBooking } = require('./invoiceService')

const PAYMENT_METHODS = ['cash', 'card', 'upi', 'bank_transfer']
const PAYMENT_RECORD_STATUSES = ['pending', 'paid', 'failed', 'refunded', 'partially_refunded']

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
  return date.toISOString()
}

function parseDate(value, label) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    throw createHttpError(400, `Invalid ${label}.`)
  }
  return date
}

function normalizePaymentMethod(method) {
  const normalized = String(method || '')
    .trim()
    .toLowerCase()
  if (!PAYMENT_METHODS.includes(normalized)) {
    return null
  }
  return normalized
}

function mapPaymentRow(row) {
  return {
    id: row.id,
    bookingId: row.bookingId,
    guestId: row.guestId,
    amount: toNumber(row.amount),
    paymentMethod: row.paymentMethod,
    paymentDate: formatDateOnly(row.paymentDate),
    status: row.status,
    transactionReference: row.transactionReference,
    notes: row.notes,
    processedByUserId: row.processedByUserId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

async function ensureBookingCanReceivePayment(bookingId) {
  const normalizedBookingId = toNumber(bookingId, NaN)
  if (Number.isNaN(normalizedBookingId)) {
    throw createHttpError(400, 'Invalid booking id.')
  }

  const booking = await Booking.findOne({ id: normalizedBookingId }).lean()
  if (!booking) {
    throw createHttpError(404, 'Booking not found.')
  }
  if (booking.status === 'cancelled') {
    throw createHttpError(400, 'Cannot add payment to a cancelled booking.')
  }

  return booking
}

async function listPaymentsByBookingIdRaw(bookingId) {
  const rows = await Payment.find({ bookingId: toNumber(bookingId) })
    .sort({ paymentDate: -1, createdAt: -1 })
    .lean()

  return rows.map(mapPaymentRow)
}

async function addPayment(payload, processedByUserId) {
  const booking = await ensureBookingCanReceivePayment(payload.bookingId)

  const amount = toNumber(payload.amount, NaN)
  if (Number.isNaN(amount) || amount <= 0) {
    throw createHttpError(400, 'Payment amount must be greater than zero.')
  }

  const paymentMethod = normalizePaymentMethod(payload.paymentMethod)
  if (!paymentMethod) {
    throw createHttpError(400, `payment_method must be one of: ${PAYMENT_METHODS.join(', ')}`)
  }

  const paymentId = await getNextSequence('payments')
  const normalizedTransactionReference = payload.transactionReference
    ? String(payload.transactionReference).trim()
    : null

  try {
    await Payment.create({
      id: paymentId,
      bookingId: booking.id,
      guestId: booking.guestId,
      amount,
      paymentMethod,
      paymentDate: payload.paymentDate ? parseDate(payload.paymentDate, 'payment date') : new Date(),
      transactionReference: normalizedTransactionReference || null,
      status: 'paid',
      processedByUserId: processedByUserId || null,
      notes: payload.notes || null,
    })
  } catch (error) {
    if (error?.code === 11000 && error?.keyPattern?.transactionReference) {
      throw createHttpError(409, 'Transaction reference already exists.')
    }
    throw createHttpError(500, 'Unable to add payment.')
  }

  const [payment, payments, invoice] = await Promise.all([
    Payment.findOne({ id: paymentId }).lean(),
    listPaymentsByBookingIdRaw(booking.id),
    upsertInvoiceForBooking(booking.id),
  ])

  return {
    payment: payment ? mapPaymentRow(payment) : null,
    payments,
    invoice,
  }
}

async function getPaymentHistoryByBookingId(bookingId) {
  await ensureBookingCanReceivePayment(bookingId)

  const [payments, invoice] = await Promise.all([
    listPaymentsByBookingIdRaw(bookingId),
    upsertInvoiceForBooking(bookingId),
  ])

  const totalPaid = payments
    .filter((payment) => ['paid', 'partially_refunded'].includes(payment.status))
    .reduce((sum, payment) => sum + toNumber(payment.amount), 0)

  return {
    payments,
    invoice,
    summary: {
      bookingId: invoice.booking.id,
      paymentStatus: invoice.booking.paymentStatus,
      totalPaid,
      finalAmount: invoice.charges.finalAmount,
      balanceDue: invoice.charges.balanceDue,
    },
  }
}

module.exports = {
  PAYMENT_METHODS,
  PAYMENT_RECORD_STATUSES,
  addPayment,
  getPaymentHistoryByBookingId,
}
