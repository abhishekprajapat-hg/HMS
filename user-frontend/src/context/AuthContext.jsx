import { useEffect, useState } from 'react'
import {
  clearAuthStorage,
  getAuthToken,
  getAuthUser,
  setAuthStorage,
} from '../services/authStorage'
import { getCurrentUser, loginUser, registerUser } from '../services/authService'
import { AuthContext } from './authContextObject'

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getAuthToken())
  const [user, setUser] = useState(() => getAuthUser())
  const [initializing, setInitializing] = useState(true)

  useEffect(() => {
    let active = true

    async function bootstrap() {
      const currentToken = getAuthToken()
      if (!currentToken) {
        if (active) {
          setInitializing(false)
        }
        return
      }

      try {
        const response = await getCurrentUser()
        if (!active) {
          return
        }

        const nextUser = response.user
        if (!nextUser || nextUser.role !== 'customer') {
          clearAuthStorage()
          setToken(null)
          setUser(null)
        } else {
          setUser(nextUser)
          setAuthStorage({ token: currentToken, user: nextUser })
          setToken(currentToken)
        }
      } catch {
        if (active) {
          clearAuthStorage()
          setToken(null)
          setUser(null)
        }
      } finally {
        if (active) {
          setInitializing(false)
        }
      }
    }

    bootstrap()

    function handleExternalLogout() {
      clearAuthStorage()
      setToken(null)
      setUser(null)
    }

    window.addEventListener('auth:logout', handleExternalLogout)

    return () => {
      active = false
      window.removeEventListener('auth:logout', handleExternalLogout)
    }
  }, [])

  async function login(credentials) {
    const response = await loginUser(credentials)
    const nextUser = response.user

    if (!nextUser || nextUser.role !== 'customer') {
      throw new Error('Please login with a customer account.')
    }

    setAuthStorage({ token: response.token, user: nextUser })
    setToken(response.token)
    setUser(nextUser)
    return nextUser
  }

  async function register(payload) {
    await registerUser(payload)
    return login({
      email: payload.email,
      password: payload.password,
    })
  }

  function logout() {
    clearAuthStorage()
    setToken(null)
    setUser(null)
  }

  const value = {
    initializing,
    isAuthenticated: Boolean(token && user),
    token,
    user,
    login,
    logout,
    register,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
