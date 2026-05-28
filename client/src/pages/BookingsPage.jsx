import { CalendarRange, Plus, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BOOKING_STATUSES,
  getBookingStatusBadgeClass,
  getBookingStatusLabel,
  getPaymentStatusBadgeClass,
  getPaymentStatusLabel,
  PAYMENT_STATUSES,
} from '../config/bookingStatuses'
import { fetchBookings } from '../services/bookingService'

function formatDate(value) {
  if (!value) {
    return '-'
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return '-'
  }
  return date.toLocaleDateString('en-GB')
}

function BookingsPage() {
  const [bookings, setBookings] = useState([])
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  })
  const [searchInput, setSearchInput] = useState('')
  const [searchText, setSearchText] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [paymentFilter, setPaymentFilter] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  async function loadBookings(
    pageToLoad = 1,
    {
      search = searchText,
      bookingStatus = statusFilter,
      paymentStatus = paymentFilter,
      activeDateFrom = dateFrom,
      activeDateTo = dateTo,
    } = {},
  ) {
    setLoading(true)
    setErrorMessage('')

    try {
      const response = await fetchBookings({
        page: pageToLoad,
        limit: 10,
        search: search || undefined,
        bookingStatus: bookingStatus || undefined,
        paymentStatus: paymentStatus || undefined,
        dateFrom: activeDateFrom || undefined,
        dateTo: activeDateTo || undefined,
      })

      setBookings(response.data || [])
      setPagination(response.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 })
    } catch (error) {
      setErrorMessage(error?.response?.data?.message || 'Unable to load bookings.')
      setBookings([])
      setPagination({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1,
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let isMounted = true

    async function loadFilteredBookings() {
      setLoading(true)
      setErrorMessage('')

      try {
        const response = await fetchBookings({
          page: 1,
          limit: 10,
          search: searchText || undefined,
          bookingStatus: statusFilter || undefined,
          paymentStatus: paymentFilter || undefined,
          dateFrom: dateFrom || undefined,
          dateTo: dateTo || undefined,
        })

        if (!isMounted) {
          return
        }

        setBookings(response.data || [])
        setPagination(response.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 })
      } catch (error) {
        if (!isMounted) {
          return
        }
        setErrorMessage(error?.response?.data?.message || 'Unable to load bookings.')
        setBookings([])
        setPagination({
          page: 1,
          limit: 10,
          total: 0,
          totalPages: 1,
        })
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadFilteredBookings()

    return () => {
      isMounted = false
    }
  }, [searchText, statusFilter, paymentFilter, dateFrom, dateTo])

  function handleSearchSubmit(event) {
    event.preventDefault()
    setSearchText(searchInput.trim())
  }

  return (
    <main className="w-full space-y-5 p-4 md:p-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex justify-end">
          <Link
            to="/bookings/new"
            className="inline-flex items-center gap-2 rounded-lg bg-black px-3 py-2 text-sm font-semibold text-white hover:bg-slate-900"
          >
            <Plus size={16} />
            Create Booking
          </Link>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <form className="grid grid-cols-1 gap-3 lg:grid-cols-6" onSubmit={handleSearchSubmit}>
          <div className="relative lg:col-span-2">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by code, guest, room"
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">All Booking Statuses</option>
            {BOOKING_STATUSES.map((status) => (
              <option key={status} value={status}>
                {getBookingStatusLabel(status)}
              </option>
            ))}
          </select>

          <select
            value={paymentFilter}
            onChange={(event) => setPaymentFilter(event.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">All Payment Statuses</option>
            {PAYMENT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {getPaymentStatusLabel(status)}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dateFrom}
            onChange={(event) => setDateFrom(event.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(event) => setDateTo(event.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 lg:col-span-1"
          >
            <CalendarRange size={16} />
            Search
          </button>
        </form>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {errorMessage ? (
          <div className="border-b border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {errorMessage}
          </div>
        ) : null}

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left">
            <thead>
              <tr className="text-xs uppercase text-slate-500">
                <th className="px-4 py-3">Booking</th>
                <th className="px-4 py-3">Guest</th>
                <th className="px-4 py-3">Room</th>
                <th className="px-4 py-3">Stay</th>
                <th className="px-4 py-3">Booking Status</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Final Amount</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                    Loading bookings...
                  </td>
                </tr>
              ) : bookings.length ? (
                bookings.map((booking) => (
                  <tr key={booking.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{booking.bookingCode}</p>
                      <p className="text-xs text-slate-500">ID: {booking.id}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{booking.guestName || '-'}</td>
                    <td className="px-4 py-3 text-slate-600">{booking.roomNumber || '-'}</td>
                    <td className="px-4 py-3 text-slate-600">
                      <p>{formatDate(booking.checkInDate)}</p>
                      <p className="text-xs">to {formatDate(booking.checkOutDate)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getBookingStatusBadgeClass(
                          booking.bookingStatus,
                        )}`}
                      >
                        {getBookingStatusLabel(booking.bookingStatus)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getPaymentStatusBadgeClass(
                          booking.paymentStatus,
                        )}`}
                      >
                        {getPaymentStatusLabel(booking.paymentStatus)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">INR {booking.finalAmount}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        <Link
                          to={`/bookings/${booking.id}`}
                          className="rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          View
                        </Link>
                        <Link
                          to={`/bookings/${booking.id}/payments`}
                          className="rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          Payments
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                    No bookings found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm">
          <p className="text-slate-500">
            Page {pagination.page} of {pagination.totalPages}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1 || loading}
              onClick={() => loadBookings(pagination.page - 1)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages || loading}
              onClick={() => loadBookings(pagination.page + 1)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </main>
  )
}

export default BookingsPage
