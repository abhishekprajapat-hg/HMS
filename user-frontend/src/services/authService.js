import http from './http'

export async function registerUser(payload) {
  const { data } = await http.post('/api/auth/register', {
    fullName: payload.fullName,
    email: payload.email,
    phone: payload.phone || undefined,
    password: payload.password,
    role: 'customer',
  })

  return data
}

export async function loginUser(payload) {
  const { data } = await http.post('/api/auth/login', {
    email: payload.email,
    password: payload.password,
  })

  return data
}

export async function getCurrentUser() {
  const { data } = await http.get('/api/auth/me')
  return data
}