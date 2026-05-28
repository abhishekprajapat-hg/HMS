import {
  BedDouble,
  CalendarDays,
  CircleDollarSign,
  CreditCard,
  DoorOpen,
  Users,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { fetchAdminDashboardOverview } from '../services/dashboardService'

const INRCurrency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

const EMPTY_DASHBOARD_DATA = {
  summary: {
    totalRooms: 0,
    availableRooms: 0,
    occupiedRooms: 0,
    totalBookings: 0,
    revenue: 0,
    pendingPayments: 0,
  },
  recentBookings: [],
  occupancyChart: [],
  revenueChart: [],
}

function formatDate(dateValue) {
  if (!dateValue) {
    return '-'
  }
  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) {
    return '-'
  }
  return date.toLocaleDateString('en-GB')
}

function getStatusClassName(status) {
  const normalized = String(status || '').toLowerCase()
  if (normalized === 'checked_in' || normalized === 'checked_out') {
    return 'bg-slate-100 text-black'
  }
  if (normalized === 'cancelled' || normalized === 'no_show') {
    return 'bg-rose-100 text-rose-700'
  }
  return 'bg-amber-100 text-amber-700'
}

function AdminDashboardPage() {
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [dashboardData, setDashboardData] = useState(EMPTY_DASHBOARD_DATA)

  useEffect(() => {
    let isMounted = true

    async function loadDashboard() {
      setLoading(true)
      setErrorMessage('')

      try {
        const response = await fetchAdminDashboardOverview()
        if (!isMounted) {
          return
        }
        setDashboardData(response.data || EMPTY_DASHBOARD_DATA)
        if (response.fallback) {
          setErrorMessage(response.message || 'Showing fallback empty state.')
        }
      } catch (error) {
        if (!isMounted) {
          return
        }
        setErrorMessage(
          error?.response?.data?.message ||
            'Unable to load dashboard right now. Showing fallback data.',
        )
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadDashboard()

    return () => {
      isMounted = false
    }
  }, [])

  const cards = useMemo(
    () => [
      {
        title: 'Total Rooms',
        value: dashboardData.summary.totalRooms,
        icon: <BedDouble size={18} />,
      },
      {
        title: 'Available Rooms',
        value: dashboardData.summary.availableRooms,
        icon: <DoorOpen size={18} />,
      },
      {
        title: 'Occupied Rooms',
        value: dashboardData.summary.occupiedRooms,
        icon: <Users size={18} />,
      },
      {
        title: 'Bookings',
        value: dashboardData.summary.totalBookings,
        icon: <CalendarDays size={18} />,
      },
      {
        title: 'Revenue',
        value: INRCurrency.format(dashboardData.summary.revenue || 0),
        icon: <CircleDollarSign size={18} />,
      },
      {
        title: 'Pending Payments',
        value: INRCurrency.format(dashboardData.summary.pendingPayments || 0),
        icon: <CreditCard size={18} />,
      },
    ],
    [dashboardData.summary],
  )

  const occupancyChartData = dashboardData.occupancyChart || []
  const revenueChartData = dashboardData.revenueChart || []
  const recentBookings = dashboardData.recentBookings || []

  return (
    <main className="w-full space-y-6 p-4 md:p-6">
      {errorMessage ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
          {errorMessage}
        </div>
      ) : null}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <article
            key={card.title}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">{card.title}</p>
              <span className="rounded-lg bg-slate-100 p-2 text-slate-600">{card.icon}</span>
            </div>
            <p className="mt-4 text-2xl font-bold text-slate-900">{loading ? '...' : card.value}</p>
          </article>
        ))}
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="mb-4 text-base font-semibold text-slate-900">Occupancy Status</h3>
          {occupancyChartData.length ? (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={occupancyChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#111827" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="grid h-72 place-items-center rounded-xl border border-dashed border-slate-200 text-sm text-slate-500">
              No occupancy data available.
            </div>
          )}
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="mb-4 text-base font-semibold text-slate-900">Revenue Trend</h3>
          {revenueChartData.length ? (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={revenueChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis />
                  <Tooltip formatter={(value) => INRCurrency.format(Number(value || 0))} />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    stroke="#111827"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="grid h-72 place-items-center rounded-xl border border-dashed border-slate-200 text-sm text-slate-500">
              No revenue data available.
            </div>
          )}
        </article>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h3 className="mb-4 text-base font-semibold text-slate-900">Recent Bookings</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left">
            <thead>
              <tr className="text-xs uppercase text-slate-500">
                <th className="px-3 py-3">Booking</th>
                <th className="px-3 py-3">Guest</th>
                <th className="px-3 py-3">Room</th>
                <th className="px-3 py-3">Check-In</th>
                <th className="px-3 py-3">Check-Out</th>
                <th className="px-3 py-3">Amount</th>
                <th className="px-3 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {recentBookings.length ? (
                recentBookings.map((booking) => (
                  <tr key={booking.id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-3 py-3 font-semibold text-slate-900">
                      {booking.bookingCode}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                      {booking.guestName}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                      {booking.roomNumber}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                      {formatDate(booking.checkInDate)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                      {formatDate(booking.checkOutDate)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                      {INRCurrency.format(booking.totalAmount || 0)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${getStatusClassName(
                          booking.status,
                        )}`}
                      >
                        {String(booking.status || '').replace('_', ' ')}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-3 py-8 text-center text-sm text-slate-500">
                    No recent bookings found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  )
}

export default AdminDashboardPage
