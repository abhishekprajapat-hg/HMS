import { CalendarDays, Download, Hotel, RefreshCw, XCircle } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { cancelMyBooking, getMyBookings } from '../services/customerBookingService'
import { formatDate, formatMoney } from '../services/formatters'

function MyBookingsPage() {
  const [statusFilter, setStatusFilter] = useState('')
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [actionLoadingId, setActionLoadingId] = useState(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const stats = useMemo(
    () => ({
      total: bookings.length,
      upcoming: bookings.filter((booking) => ['pending', 'confirmed'].includes(booking.bookingStatus)).length,
      completed: bookings.filter((booking) => booking.bookingStatus === 'checked_out').length,
    }),
    [bookings],
  )

  async function refreshBookings() {
    setLoading(true)
    setErrorMessage('')

    try {
      const response = await getMyBookings({
        limit: 50,
        bookingStatus: statusFilter || undefined,
      })

      setBookings(response.data || [])
    } catch (error) {
      setBookings([])
      setErrorMessage(error?.response?.data?.message || 'Unable to load your bookings right now.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true

    async function loadBookings() {
      setLoading(true)
      setErrorMessage('')

      try {
        const response = await getMyBookings({
          limit: 50,
          bookingStatus: statusFilter || undefined,
        })

        if (active) {
          setBookings(response.data || [])
        }
      } catch (error) {
        if (active) {
          setBookings([])
          setErrorMessage(error?.response?.data?.message || 'Unable to load your bookings right now.')
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadBookings()

    return () => {
      active = false
    }
  }, [statusFilter])

  async function handleCancelBooking(bookingId) {
    setActionLoadingId(bookingId)
    setErrorMessage('')
    setSuccessMessage('')

    try {
      await cancelMyBooking(bookingId)
      setSuccessMessage('Booking cancelled successfully.')
      await refreshBookings()
    } catch (error) {
      setErrorMessage(error?.response?.data?.message || 'Unable to cancel this booking.')
    } finally {
      setActionLoadingId(null)
    }
  }

  return (
    <section className="container section-block bookings-page">
      <div className="section-title-row">
        <div>
          <h1>My Bookings</h1>
          <p className="muted-text">Track upcoming stays, payment status, and booking history.</p>
        </div>
        <button type="button" className="button button-ghost" onClick={refreshBookings}>
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      <div className="booking-stats">
        <article>
          <Hotel size={18} />
          <span>{stats.total}</span>
          <p>Total bookings</p>
        </article>
        <article>
          <CalendarDays size={18} />
          <span>{stats.upcoming}</span>
          <p>Upcoming</p>
        </article>
        <article>
          <Download size={18} />
          <span>{stats.completed}</span>
          <p>Completed</p>
        </article>
      </div>

      <div className="booking-tabs">
        {[
          ['', 'All'],
          ['pending', 'Pending'],
          ['confirmed', 'Confirmed'],
          ['checked_in', 'Checked in'],
          ['checked_out', 'Completed'],
          ['cancelled', 'Cancelled'],
        ].map(([value, label]) => (
          <button
            key={label}
            type="button"
            className={statusFilter === value ? 'is-active' : ''}
            onClick={() => setStatusFilter(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {successMessage && <p className="success-text">{successMessage}</p>}
      {errorMessage && <p className="error-text">{errorMessage}</p>}

      {loading ? (
        <div className="center-screen">Loading your bookings...</div>
      ) : (
        <div className="booking-list">
          {bookings.map((booking) => {
            const canCancel = ['pending', 'confirmed'].includes(booking.bookingStatus)

            return (
              <article key={booking.id} className="booking-card-item booking-itinerary">
                <div className="booking-row">
                  <div>
                    <p className="room-tag">{booking.bookingCode}</p>
                    <h2>Room {booking.roomNumber || booking.roomId}</h2>
                  </div>
                  <span className={`status-pill status-${booking.bookingStatus}`}>{booking.bookingStatus}</span>
                </div>

                <div className="itinerary-grid">
                  <span>
                    <strong>{formatDate(booking.checkInDate)}</strong>
                    Check-in
                  </span>
                  <span>
                    <strong>{formatDate(booking.checkOutDate)}</strong>
                    Check-out
                  </span>
                  <span>
                    <strong>
                      {booking.adults} adults, {booking.children} children
                    </strong>
                    Guests
                  </span>
                  <span>
                    <strong>{formatMoney(booking.finalAmount || booking.totalAmount)}</strong>
                    Total amount
                  </span>
                </div>

                <div className="booking-actions-row">
                  <p className="muted-text">Payment: {booking.paymentStatus}</p>
                  {canCancel && (
                    <button
                      type="button"
                      className="button button-danger"
                      disabled={actionLoadingId === booking.id}
                      onClick={() => handleCancelBooking(booking.id)}
                    >
                      <XCircle size={15} />
                      {actionLoadingId === booking.id ? 'Cancelling...' : 'Cancel booking'}
                    </button>
                  )}
                </div>
              </article>
            )
          })}

          {!bookings.length && (
            <div className="empty-state">
              <h2>No bookings found</h2>
              <p className="muted-text">Your reservations will appear here after you book a room.</p>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

export default MyBookingsPage
