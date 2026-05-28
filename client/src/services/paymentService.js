import http from './http'

export async function addBookingPayment(payload) {
  const { data } = await http.post('/api/payments', payload)
  return data
}

export async function fetchBookingPaymentHistory(bookingId) {
  const { data } = await http.get(`/api/payments/booking/${bookingId}`)
  return data
}

export async function fetchInvoiceByBookingId(bookingId) {
  const { data } = await http.get(`/api/invoices/booking/${bookingId}`)
  return data
}
