import http from './http'

export async function fetchApiHealth() {
  const { data } = await http.get('/api/health')
  return data
}

export async function fetchDbHealth() {
  const { data } = await http.get('/api/health/db')
  return data
}
