import http from './http'

export async function listPublicRooms(filters = {}) {
  const { data } = await http.get('/api/public/rooms', {
    params: filters,
  })

  return data
}

export async function getPublicRoom(roomId, filters = {}) {
  const { data } = await http.get(`/api/public/rooms/${roomId}`, {
    params: filters,
  })

  return data
}