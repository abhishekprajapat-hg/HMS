import { Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

function DashboardRedirect() {
  const { user, initializing, getDashboardPath } = useAuth()

  if (initializing) {
    return <main className="center-message">Loading dashboard...</main>
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return <Navigate to={getDashboardPath(user.role)} replace />
}

export default DashboardRedirect
