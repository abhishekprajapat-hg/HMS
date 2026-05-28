import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import http from '../services/http'
import { useAuth } from '../hooks/useAuth'

function RoleDashboardPage({ role, title, icon }) {
  const { user } = useAuth()
  const [statusMessage, setStatusMessage] = useState('Checking role access...')
  const [statusType, setStatusType] = useState('pending')

  useEffect(() => {
    let isMounted = true

    async function fetchDashboardData() {
      try {
        const { data } = await http.get(`/api/dashboard/${role}`)
        if (!isMounted) {
          return
        }
        setStatusType('ok')
        setStatusMessage(data.message || 'Dashboard access confirmed.')
      } catch (error) {
        if (!isMounted) {
          return
        }
        setStatusType('error')
        setStatusMessage(error?.response?.data?.message || 'Unable to load dashboard data.')
      }
    }

    fetchDashboardData()

    return () => {
      isMounted = false
    }
  }, [role])

  const statusChipClass =
    statusType === 'ok'
      ? 'border-slate-300 bg-slate-50 text-black'
      : statusType === 'error'
        ? 'border-rose-200 bg-rose-50 text-rose-700'
        : 'border-slate-200 bg-slate-50 text-slate-600'

  return (
    <main className="w-full space-y-5 p-4 md:p-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-start gap-3">
          <span className="rounded-xl bg-slate-100 p-2 text-slate-700">{icon}</span>
          <div>
            <h2 className="text-xl font-bold text-slate-900">{title}</h2>
            <p className="text-sm text-slate-500">Welcome back, {user?.fullName || 'User'}.</p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className={`rounded-lg border px-3 py-2 text-sm font-medium ${statusChipClass}`}>
          {statusMessage}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 text-sm text-slate-600 md:grid-cols-2">
          <p>
            <strong>Logged In As:</strong> {user?.email || '-'}
          </p>
          <p>
            <strong>Role:</strong> {user?.role || '-'}
          </p>
        </div>

        <div className="mt-4">
          <Link
            to="/dashboard"
            className="inline-flex rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Refresh Dashboard Route
          </Link>
        </div>
      </section>
    </main>
  )
}

export default RoleDashboardPage
