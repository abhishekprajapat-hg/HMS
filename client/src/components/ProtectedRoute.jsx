import { Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

function ProtectedRoute({ allowedRoles = [], children }) {
  const { user, initializing } = useAuth()

  if (initializing) {
    return <main className="center-message">Checking your session...</main>
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (allowedRoles.length && !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />
  }

  return children
}

export default ProtectedRoute
