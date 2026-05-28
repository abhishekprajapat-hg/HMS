import { useCallback, useEffect, useMemo, useState } from 'react'
import { DASHBOARD_PATHS } from '../config/roles'
import { getCurrentUser, loginUser } from '../services/authService'
import {
  clearAuthStorage,
  getAuthToken,
  getStoredUser,
  setAuthToken,
  setStoredUser,
} from '../services/authStorage'
import { AuthContext } from './authContextObject'

function normalizeRole(role) {
  if (!role) {
    return ''
  }
  if (role === 'front_desk') {
    return 'receptionist'
  }
  return String(role).toLowerCase()
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser())
  const [token, setToken] = useState(getAuthToken())
  const [initializing, setInitializing] = useState(true)

  const logout = useCallback(() => {
    clearAuthStorage()
    setUser(null)
    setToken(null)
  }, [])

  const getDashboardPath = useCallback((role) => {
    return DASHBOARD_PATHS[normalizeRole(role)] || '/unauthorized'
  }, [])

  useEffect(() => {
    let isMounted = true

    async function bootstrapAuth() {
      const storedToken = getAuthToken()
      if (!storedToken) {
        if (isMounted) {
          setInitializing(false)
        }
        return
      }

      try {
        const response = await getCurrentUser()
        if (!isMounted) {
          return
        }

        const normalizedUser = {
          ...response.user,
          role: normalizeRole(response.user.role),
        }

        setUser(normalizedUser)
        setToken(storedToken)
        setStoredUser(normalizedUser)
      } catch {
        if (isMounted) {
          logout()
        }
      } finally {
        if (isMounted) {
          setInitializing(false)
        }
      }
    }

    bootstrapAuth()

    return () => {
      isMounted = false
    }
  }, [logout])

  useEffect(() => {
    function handleForcedLogout() {
      logout()
    }

    window.addEventListener('auth:logout', handleForcedLogout)
    return () => {
      window.removeEventListener('auth:logout', handleForcedLogout)
    }
  }, [logout])

  const login = useCallback(async ({ email, password }) => {
    const response = await loginUser({ email, password })
    const normalizedUser = {
      ...response.user,
      role: normalizeRole(response.user.role),
    }

    setAuthToken(response.token)
    setStoredUser(normalizedUser)
    setToken(response.token)
    setUser(normalizedUser)

    return normalizedUser
  }, [])

  const value = useMemo(
    () => ({
      user,
      token,
      initializing,
      isAuthenticated: Boolean(token && user),
      login,
      logout,
      getDashboardPath,
    }),
    [user, token, initializing, login, logout, getDashboardPath],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
