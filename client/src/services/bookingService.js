import http from './http'

export async function fetchBookings(params = {}) {
  const { data } = await http.get('/api/bookings', { params })
  return data
}

export async function fetchBooking(bookingId) {
  const { data } = await http.get(`/api/bookings/${bookingId}`)
  return data
}

export async function checkRoomAvailability(params) {
  const { data } = await http.get('/api/bookings/availability', { params })
  return data
}

export async function createBooking(payload) {
  const { data } = await http.post('/api/bookings', payload)
  return data
}

export async function updateBooking(bookingId, payload) {
  const { data } = await http.put(`/api/bookings/${bookingId}`, payload)
  return data
}

export async function cancelBooking(bookingId) {
  const { data } = await http.patch(`/api/bookings/${bookingId}/cancel`)
  return data
}

export async function checkInBooking(bookingId) {
  const { data } = await http.patch(`/api/bookings/${bookingId}/check-in`)
  return data
}

export async function checkOutBooking(bookingId) {
  const { data } = await http.patch(`/api/bookings/${bookingId}/check-out`)
  return data
}
