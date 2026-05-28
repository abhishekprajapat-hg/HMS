export const BOOKING_STATUSES = ['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled']
export const PAYMENT_STATUSES = ['pending', 'partial', 'paid', 'refunded']

const BOOKING_STATUS_LABELS = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  checked_in: 'Checked In',
  checked_out: 'Checked Out',
  cancelled: 'Cancelled',
}

const PAYMENT_STATUS_LABELS = {
  pending: 'Unpaid',
  partial: 'Partial',
  paid: 'Paid',
  refunded: 'Refunded',
}

export function getBookingStatusLabel(status) {
  return BOOKING_STATUS_LABELS[String(status || '').toLowerCase()] || 'Unknown'
}

export function getPaymentStatusLabel(status) {
  return PAYMENT_STATUS_LABELS[String(status || '').toLowerCase()] || 'Unknown'
}

export function getBookingStatusBadgeClass(status) {
  const normalized = String(status || '').toLowerCase()

  if (normalized === 'confirmed') {
    return 'bg-sky-100 text-sky-700'
  }
  if (normalized === 'checked_in') {
    return 'bg-slate-100 text-black'
  }
  if (normalized === 'checked_out') {
    return 'bg-slate-100 text-slate-700'
  }
  if (normalized === 'cancelled') {
    return 'bg-rose-100 text-rose-700'
  }

  return 'bg-amber-100 text-amber-700'
}

export function getPaymentStatusBadgeClass(status) {
  const normalized = String(status || '').toLowerCase()

  if (normalized === 'paid') {
    return 'bg-slate-100 text-black'
  }
  if (normalized === 'partial') {
    return 'bg-amber-100 text-amber-700'
  }
  if (normalized === 'refunded') {
    return 'bg-indigo-100 text-indigo-700'
  }

  return 'bg-slate-100 text-slate-700'
}
