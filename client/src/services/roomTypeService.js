import http from './http'

export async function fetchRoomTypes(params = {}) {
  const { data } = await http.get('/api/room-types', { params })
  return data
}

export async function fetchRoomType(roomTypeId) {
  const { data } = await http.get(`/api/room-types/${roomTypeId}`)
  return data
}

export async function createRoomType(payload) {
  const { data } = await http.post('/api/room-types', payload)
  return data
}

export async function updateRoomType(roomTypeId, payload) {
  const { data } = await http.put(`/api/room-types/${roomTypeId}`, payload)
  return data
}

export async function deleteRoomType(roomTypeId) {
  const { data } = await http.delete(`/api/room-types/${roomTypeId}`)
  return data
}
