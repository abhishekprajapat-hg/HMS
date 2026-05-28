import { CalendarRange, CreditCard, FileText, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  getPaymentStatusBadgeClass,
  getPaymentStatusLabel,
  PAYMENT_STATUSES,
} from '../config/bookingStatuses'
import { fetchBookings } from '../services/bookingService'

const INR_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

function toNumber(value, fallback = 0) {
  const parsedValue = Number(value)
  if (Number.isNaN(parsedValue)) {
    return fallback
  }
  return parsedValue
}

function PaymentsPage() {
  const [bookings, setBookings] = useState([])
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  })
  const [searchInput, setSearchInput] = useState('')
  const [searchText, setSearchText] = useState('')
  const [paymentFilter, setPaymentFilter] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  async function loadPayments(
    pageToLoad = 1,
    {
      search = searchText,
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
        paymentStatus: paymentStatus || undefined,
        dateFrom: activeDateFrom || undefined,
        dateTo: activeDateTo || undefined,
      })

      setBookings(response.data || [])
      setPagination(response.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 })
    } catch (error) {
      setErrorMessage(error?.response?.data?.message || 'Unable to load payment records.')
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

    async function loadFilteredPayments() {
      setLoading(true)
      setErrorMessage('')

      try {
        const response = await fetchBookings({
          page: 1,
          limit: 10,
          search: searchText || undefined,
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
        setErrorMessage(error?.response?.data?.message || 'Unable to load payment records.')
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

    loadFilteredPayments()

    return () => {
      isMounted = false
    }
  }, [searchText, paymentFilter, dateFrom, dateTo])

  function handleSearchSubmit(event) {
    event.preventDefault()
    setSearchText(searchInput.trim())
  }

  const summary = useMemo(() => {
    return bookings.reduce(
      (accumulator, booking) => {
        const finalAmount = toNumber(booking.finalAmount)
        const paidAmount = toNumber(booking.paidAmount)
        const balanceAmount = Math.max(0, finalAmount - paidAmount)

        accumulator.totalFinalAmount += finalAmount
        accumulator.totalPaidAmount += paidAmount
        accumulator.totalBalanceAmount += balanceAmount

        if (booking.paymentStatus === 'paid') {
          accumulator.paidCount += 1
        } else if (booking.paymentStatus === 'partial') {
          accumulator.partialCount += 1
        } else {
          accumulator.unpaidCount += 1
        }

        return accumulator
      },
      {
        totalFinalAmount: 0,
        totalPaidAmount: 0,
        totalBalanceAmount: 0,
        paidCount: 0,
        partialCount: 0,
        unpaidCount: 0,
      },
    )
  }, [bookings])

  return (
    <main className="w-full space-y-5 p-4 md:p-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap justify-end gap-2">
          <Link
            to="/bookings"
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Booking List
          </Link>
          <Link
            to="/bookings/new"
            className="rounded-lg bg-black px-3 py-2 text-sm font-semibold text-white hover:bg-slate-900"
          >
            Create Booking
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-6">
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm xl:col-span-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Invoice Value (In View)
          </p>
          <p className="mt-2 text-xl font-bold text-slate-900">
            {INR_FORMATTER.format(summary.totalFinalAmount)}
          </p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm xl:col-span-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Collected (In View)
          </p>
          <p className="mt-2 text-xl font-bold text-black">
            {INR_FORMATTER.format(summary.totalPaidAmount)}
          </p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm xl:col-span-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Pending Balance (In View)
          </p>
          <p className="mt-2 text-xl font-bold text-amber-700">
            {INR_FORMATTER.format(summary.totalBalanceAmount)}
          </p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Paid</p>
          <p className="mt-2 text-2xl font-bold text-black">{summary.paidCount}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Partial</p>
          <p className="mt-2 text-2xl font-bold text-amber-700">{summary.partialCount}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Unpaid</p>
          <p className="mt-2 text-2xl font-bold text-slate-700">{summary.unpaidCount}</p>
        </article>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <form className="grid grid-cols-1 gap-3 lg:grid-cols-5" onSubmit={handleSearchSubmit}>
          <div className="relative lg:col-span-2">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by booking, guest, room"
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
            />
          </div>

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
                <th className="px-4 py-3">Final Amount</th>
                <th className="px-4 py-3">Paid</th>
                <th className="px-4 py-3">Balance</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                    Loading payment records...
                  </td>
                </tr>
              ) : bookings.length ? (
                bookings.map((booking) => {
                  const finalAmount = toNumber(booking.finalAmount)
                  const paidAmount = toNumber(booking.paidAmount)
                  const balanceAmount = Math.max(0, finalAmount - paidAmount)

                  return (
                    <tr key={booking.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{booking.bookingCode}</p>
                        <p className="text-xs text-slate-500">ID: {booking.id}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{booking.guestName || '-'}</td>
                      <td className="px-4 py-3 text-slate-600">{booking.roomNumber || '-'}</td>
                      <td className="px-4 py-3 text-slate-700">
                        {INR_FORMATTER.format(finalAmount)}
                      </td>
                      <td className="px-4 py-3 text-black">
                        {INR_FORMATTER.format(paidAmount)}
                      </td>
                      <td className="px-4 py-3 text-amber-700">
                        {INR_FORMATTER.format(balanceAmount)}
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
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          <Link
                            to={`/bookings/${booking.id}/payments`}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <CreditCard size={12} />
                            Manage
                          </Link>
                          <Link
                            to={`/bookings/${booking.id}/invoice`}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <FileText size={12} />
                            Invoice
                          </Link>
                          <Link
                            to={`/bookings/${booking.id}`}
                            className="rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            View Booking
                          </Link>
                        </div>
                      </td>
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                    No payment records found.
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
              onClick={() => loadPayments(pagination.page - 1)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages || loading}
              onClick={() => loadPayments(pagination.page + 1)}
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

export default PaymentsPage

