import http from './http'

export async function fetchRooms(params = {}) {
  const { data } = await http.get('/api/rooms', { params })
  return data
}

export async function fetchRoom(roomId) {
  const { data } = await http.get(`/api/rooms/${roomId}`)
  return data
}

export async function createRoom(payload) {
  const { data } = await http.post('/api/rooms', payload)
  return data
}

export async function updateRoom(roomId, payload) {
  const { data } = await http.put(`/api/rooms/${roomId}`, payload)
  return data
}

export async function updateRoomStatus(roomId, status) {
  const { data } = await http.patch(`/api/rooms/${roomId}/status`, { status })
  return data
}

export async function deleteRoom(roomId) {
  const { data } = await http.delete(`/api/rooms/${roomId}`)
  return data
}
