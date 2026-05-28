const TOKEN_KEY = 'hotel_crm_auth_token'
const USER_KEY = 'hotel_crm_auth_user'

export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setAuthToken(token) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function removeAuthToken() {
  localStorage.removeItem(TOKEN_KEY)
}

export function getStoredUser() {
  const rawValue = localStorage.getItem(USER_KEY)
  if (!rawValue) {
    return null
  }

  try {
    return JSON.parse(rawValue)
  } catch {
    localStorage.removeItem(USER_KEY)
    return null
  }
}

export function setStoredUser(user) {
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearAuthStorage() {
  removeAuthToken()
  localStorage.removeItem(USER_KEY)
}
