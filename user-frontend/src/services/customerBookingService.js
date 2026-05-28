import http from './http'

export async function getMyBookings(filters = {}) {
  const { data } = await http.get('/api/customer/bookings', {
    params: filters,
  })

  return data
}

export async function getMyBookingById(bookingId) {
  const { data } = await http.get(`/api/customer/bookings/${bookingId}`)
  return data
}

export async function cancelMyBooking(bookingId) {
  const { data } = await http.patch(`/api/customer/bookings/${bookingId}/cancel`)
  return data
}

export async function createCustomerBooking(payload) {
  const { data } = await http.post('/api/customer/bookings', payload)
  return data
}
