import { ArrowLeft, CalendarDays, CircleDollarSign, DoorOpen, UserRound } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  cancelBooking,
  checkInBooking,
  checkOutBooking,
  fetchBooking,
} from '../services/bookingService'
import {
  getBookingStatusBadgeClass,
  getBookingStatusLabel,
  getPaymentStatusBadgeClass,
  getPaymentStatusLabel,
} from '../config/bookingStatuses'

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

function BookingDetailPage() {
  const { bookingId } = useParams()
  const [booking, setBooking] = useState(null)
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [actionLoading, setActionLoading] = useState(false)

  useEffect(() => {
    let isMounted = true

    async function loadBookingDetails() {
      setLoading(true)
      setErrorMessage('')

      try {
        const response = await fetchBooking(bookingId)
        if (!isMounted) {
          return
        }
        setBooking(response.data || null)
      } catch (error) {
        if (!isMounted) {
          return
        }
        setErrorMessage(error?.response?.data?.message || 'Unable to load booking details.')
        setBooking(null)
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadBookingDetails()

    return () => {
      isMounted = false
    }
  }, [bookingId])

  const canCheckIn = useMemo(
    () => ['pending', 'confirmed'].includes(String(booking?.bookingStatus || '').toLowerCase()),
    [booking?.bookingStatus],
  )

  const canCheckOut = useMemo(
    () => String(booking?.bookingStatus || '').toLowerCase() === 'checked_in',
    [booking?.bookingStatus],
  )

  const canCancel = useMemo(
    () =>
      !['checked_out', 'cancelled'].includes(
        String(booking?.bookingStatus || '').toLowerCase(),
      ),
    [booking?.bookingStatus],
  )

  async function handleCheckIn() {
    if (!booking) {
      return
    }
    setActionLoading(true)
    setErrorMessage('')
    try {
      const response = await checkInBooking(booking.id)
      setBooking(response.data || null)
    } catch (error) {
      setErrorMessage(error?.response?.data?.message || 'Unable to check in guest.')
    } finally {
      setActionLoading(false)
    }
  }

  async function handleCheckOut() {
    if (!booking) {
      return
    }
    setActionLoading(true)
    setErrorMessage('')
    try {
      const response = await checkOutBooking(booking.id)
      setBooking(response.data || null)
    } catch (error) {
      setErrorMessage(error?.response?.data?.message || 'Unable to check out guest.')
    } finally {
      setActionLoading(false)
    }
  }

  async function handleCancelBooking() {
    if (!booking) {
      return
    }
    const confirmed = window.confirm('Are you sure you want to cancel this booking?')
    if (!confirmed) {
      return
    }

    setActionLoading(true)
    setErrorMessage('')
    try {
      const response = await cancelBooking(booking.id)
      setBooking(response.data || null)
    } catch (error) {
      setErrorMessage(error?.response?.data?.message || 'Unable to cancel booking.')
    } finally {
      setActionLoading(false)
    }
  }

  return (
    <main className="w-full space-y-5 p-4 md:p-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex justify-end">
          <Link
            to="/bookings"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft size={16} />
            Back to Bookings
          </Link>
        </div>
      </section>

      {errorMessage ? (
        <section className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {errorMessage}
        </section>
      ) : null}

      {loading ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500 shadow-sm">
          Loading booking details...
        </section>
      ) : booking ? (
        <>
          <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-3 flex items-center gap-2">
                <CalendarDays size={18} className="text-black" />
                <h2 className="text-lg font-semibold text-slate-900">
                  {booking.bookingCode}
                </h2>
              </div>

              <div className="space-y-2 text-sm text-slate-600">
                <p>
                  <strong>Check In:</strong> {formatDate(booking.checkInDate)}
                </p>
                <p>
                  <strong>Check Out:</strong> {formatDate(booking.checkOutDate)}
                </p>
                <p>
                  <strong>Adults:</strong> {booking.adults}
                </p>
                <p>
                  <strong>Children:</strong> {booking.children}
                </p>
                <p>
                  <strong>Booking Status:</strong>{' '}
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getBookingStatusBadgeClass(
                      booking.bookingStatus,
                    )}`}
                  >
                    {getBookingStatusLabel(booking.bookingStatus)}
                  </span>
                </p>
                <p>
                  <strong>Payment Status:</strong>{' '}
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getPaymentStatusBadgeClass(
                      booking.paymentStatus,
                    )}`}
                  >
                    {getPaymentStatusLabel(booking.paymentStatus)}
                  </span>
                </p>
              </div>
            </article>

            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-3 flex items-center gap-2">
                <UserRound size={18} className="text-indigo-600" />
                <h2 className="text-lg font-semibold text-slate-900">Guest & Room</h2>
              </div>

              <div className="space-y-2 text-sm text-slate-600">
                <p>
                  <strong>Guest:</strong> {booking.guestName || '-'}
                </p>
                <p>
                  <strong>Guest ID:</strong> {booking.guestId}
                </p>
                <p>
                  <strong>Room:</strong> {booking.roomNumber || '-'}
                </p>
                <p>
                  <strong>Room ID:</strong> {booking.roomId}
                </p>
              </div>
            </article>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center gap-2">
              <CircleDollarSign size={18} className="text-slate-700" />
              <h3 className="text-base font-semibold text-slate-900">Amount Summary</h3>
            </div>

            <div className="grid grid-cols-1 gap-3 text-sm text-slate-600 md:grid-cols-3">
              <p>
                <strong>Total:</strong> INR {booking.totalAmount}
              </p>
              <p>
                <strong>Discount:</strong> INR {booking.discount}
              </p>
              <p>
                <strong>Tax:</strong> INR {booking.tax}
              </p>
              <p>
                <strong>Final:</strong> INR {booking.finalAmount}
              </p>
              <p>
                <strong>Paid:</strong> INR {booking.paidAmount}
              </p>
              <p>
                <strong>Created:</strong> {formatDate(booking.createdAt)}
              </p>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <DoorOpen size={18} className="text-black" />
              <h3 className="text-base font-semibold text-slate-900">Actions</h3>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                to={`/bookings/${booking.id}/payments`}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Payments
              </Link>

              <Link
                to={`/bookings/${booking.id}/invoice`}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Invoice
              </Link>

              {canCheckIn ? (
                <button
                  type="button"
                  onClick={handleCheckIn}
                  disabled={actionLoading}
                  className="rounded-lg bg-black px-4 py-2 text-sm font-semibold text-white hover:bg-slate-900 disabled:opacity-60"
                >
                  {actionLoading ? 'Processing...' : 'Check In Guest'}
                </button>
              ) : null}

              {canCheckOut ? (
                <button
                  type="button"
                  onClick={handleCheckOut}
                  disabled={actionLoading}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {actionLoading ? 'Processing...' : 'Check Out Guest'}
                </button>
              ) : null}

              {canCancel ? (
                <button
                  type="button"
                  onClick={handleCancelBooking}
                  disabled={actionLoading}
                  className="rounded-lg border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-60"
                >
                  {actionLoading ? 'Processing...' : 'Cancel Booking'}
                </button>
              ) : null}
            </div>
          </section>
        </>
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500 shadow-sm">
          Booking not found.
        </section>
      )}
    </main>
  )
}

export default BookingDetailPage
