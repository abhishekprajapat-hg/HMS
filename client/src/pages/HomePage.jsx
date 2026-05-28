import { Database, LockKeyhole, Server } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import StatusCard from '../components/StatusCard'
import { useAuth } from '../hooks/useAuth'
import { fetchApiHealth, fetchDbHealth } from '../services/healthService'

function HomePage() {
  const { isAuthenticated, getDashboardPath, user } = useAuth()
  const [apiHealth, setApiHealth] = useState({ status: 'pending', message: 'Loading...' })
  const [dbHealth, setDbHealth] = useState({ status: 'pending', message: 'Loading...' })

  useEffect(() => {
    let isMounted = true

    async function loadHealth() {
      try {
        const [api, db] = await Promise.all([fetchApiHealth(), fetchDbHealth()])
        if (!isMounted) {
          return
        }
        setApiHealth({ status: api.status, message: api.message })
        setDbHealth({ status: db.status, message: db.message })
      } catch {
        if (!isMounted) {
          return
        }
        setApiHealth({
          status: 'error',
          message: 'Unable to connect to backend API.',
        })
        setDbHealth({
          status: 'error',
          message: 'Unable to run MySQL connection test.',
        })
      }
    }

    loadHealth()

    return () => {
      isMounted = false
    }
  }, [])

  return (
    <main className="page">
      <section className="panel hero-panel">
        <div className="hero-panel__head">
          <LockKeyhole size={26} />
        </div>
        <h1>Hotel Management CRM</h1>
        <p>
          Authentication and role-based access control starter with React, Express, JWT,
          and MySQL.
        </p>
        <div className="action-row">
          {isAuthenticated ? (
            <Link className="btn btn--primary" to={getDashboardPath(user.role)}>
              Open Dashboard
            </Link>
          ) : (
            <Link className="btn btn--primary" to="/login">
              Login
            </Link>
          )}
        </div>
      </section>

      <section className="status-grid">
        <StatusCard
          title="API Health"
          status={apiHealth.status}
          description={apiHealth.message}
          icon={<Server size={18} />}
        />
        <StatusCard
          title="MySQL Health"
          status={dbHealth.status}
          description={dbHealth.message}
          icon={<Database size={18} />}
        />
      </section>
    </main>
  )
}

export default HomePage
