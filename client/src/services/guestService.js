import http from './http'

export async function fetchGuests(params = {}) {
  const { data } = await http.get('/api/guests', { params })
  return data
}

export async function createGuest(payload) {
  const { data } = await http.post('/api/guests', payload)
  return data
}

export async function fetchGuestProfile(guestId) {
  const { data } = await http.get(`/api/guests/${guestId}`)
  return data
}

export async function updateGuest(guestId, payload) {
  const { data } = await http.put(`/api/guests/${guestId}`, payload)
  return data
}

export async function deactivateGuest(guestId) {
  const { data } = await http.delete(`/api/guests/${guestId}`)
  return data
}

export async function fetchGuestBookingHistory(guestId) {
  const { data } = await http.get(`/api/guests/${guestId}/bookings`)
  return data
}

export async function fetchGuestPreferences(guestId) {
  const { data } = await http.get(`/api/guests/${guestId}/preferences`)
  return data
}

export async function addGuestPreference(guestId, payload) {
  const { data } = await http.post(`/api/guests/${guestId}/preferences`, payload)
  return data
}

export async function fetchGuestNotes(guestId) {
  const { data } = await http.get(`/api/guests/${guestId}/notes`)
  return data
}

export async function addGuestNote(guestId, payload) {
  const { data } = await http.post(`/api/guests/${guestId}/notes`, payload)
  return data
}

export async function setGuestVipStatus(guestId, isVip) {
  const { data } = await http.patch(`/api/guests/${guestId}/vip`, { isVip })
  return data
}
