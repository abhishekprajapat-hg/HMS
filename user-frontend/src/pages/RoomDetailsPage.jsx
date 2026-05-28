import {
  ArrowLeft,
  BadgePercent,
  BedDouble,
  CalendarCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  Heart,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
  UsersRound,
  Wifi,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  calculateStayQuote,
  getRoomProfile,
  getSavedRoomIds,
  offerCodes,
  paymentModes,
  toggleSavedRoom,
} from '../services/bookingExperience'
import { createCustomerBooking } from '../services/customerBookingService'
import { formatMoney, getTodayDate, getTomorrowDate } from '../services/formatters'
import { getPublicRoom } from '../services/publicService'
import { useAuth } from '../hooks/useAuth'

function RoomDetailsPage() {
  const { roomId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { isAuthenticated } = useAuth()

  const query = new URLSearchParams(location.search)
  const initialCheckIn = query.get('checkInDate') || getTodayDate()
  const initialCheckOut = query.get('checkOutDate') || getTomorrowDate()

  const [room, setRoom] = useState(null)
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [savedRoomIds, setSavedRoomIds] = useState(() => getSavedRoomIds())

  const [formState, setFormState] = useState({
    checkInDate: initialCheckIn,
    checkOutDate: initialCheckOut,
    adults: 1,
    children: 0,
    specialRequests: '',
    couponCode: 'STAYCURATED',
    paymentMode: 'pay_at_hotel',
  })

  const profile = useMemo(() => (room ? getRoomProfile(room) : null), [room])
  const quote = useMemo(
    () =>
      calculateStayQuote({
        nightlyRate: room?.roomType?.basePrice || 0,
        checkInDate: formState.checkInDate,
        checkOutDate: formState.checkOutDate,
        couponCode: formState.couponCode,
      }),
    [formState.checkInDate, formState.checkOutDate, formState.couponCode, room],
  )
  const isSaved = savedRoomIds.includes(String(roomId))

  useEffect(() => {
    let active = true

    async function loadRoom() {
      setLoading(true)
      setErrorMessage('')

      try {
        const response = await getPublicRoom(roomId, {
          checkInDate: formState.checkInDate,
          checkOutDate: formState.checkOutDate,
        })

        if (!active) {
          return
        }

        setRoom(response.data)
      } catch (error) {
        if (!active) {
          return
        }

        setRoom(null)
        setErrorMessage(error?.response?.data?.message || 'Unable to load room details.')
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadRoom()

    return () => {
      active = false
    }
  }, [roomId, formState.checkInDate, formState.checkOutDate])

  async function handleBookingSubmit(event) {
    event.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')

    if (!isAuthenticated) {
      navigate('/login', { replace: true, state: { from: location } })
      return
    }

    setSubmitting(true)
    try {
      const response = await createCustomerBooking({
        room_id: Number(roomId),
        check_in_date: formState.checkInDate,
        check_out_date: formState.checkOutDate,
        adults: Number(formState.adults),
        children: Number(formState.children),
        special_requests: formState.specialRequests || undefined,
        coupon_code: formState.couponCode || undefined,
        payment_mode: formState.paymentMode,
      })

      const bookingCode = response.data?.bookingCode || 'Booking'
      setSuccessMessage(`${bookingCode} created successfully. Track it from My Bookings.`)
    } catch (error) {
      setErrorMessage(error?.response?.data?.message || 'Unable to place booking. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  function handleSaveRoom() {
    setSavedRoomIds(toggleSavedRoom(roomId))
  }

  if (loading) {
    return <main className="center-screen">Loading room details...</main>
  }

  if (!room || !profile) {
    return (
      <section className="container section-block">
        <p className="error-text">{errorMessage || 'Room not found.'}</p>
      </section>
    )
  }

  return (
    <section className="detail-page">
      <div className="container">
        <div className="detail-back-row">
          <Link to="/rooms" className="text-link">
            <ArrowLeft size={16} />
            Back to search
          </Link>
          <span>
            <Clock size={15} />
            Instant room request
          </span>
        </div>

        <section className="detail-showcase">
          <div className="gallery-grid">
            {profile.gallery.map((photo, index) => (
              <div
                key={photo}
                className={`gallery-photo ${index === 0 ? 'gallery-photo-main' : ''}`}
                style={{ backgroundImage: `url(${photo})` }}
              >
                <span className="detail-photo-label">
                  {index === 0 ? 'Featured room' : index === 1 ? 'Lounge corner' : 'Stay detail'}
                </span>
              </div>
            ))}
          </div>

          <div className="detail-hero-card">
            <p className="room-tag">{profile.badge}</p>
            <h1>{profile.title}</h1>
            <p className="location-line">
              <MapPin size={15} />
              {profile.locality} | {profile.distance}
            </p>

            <div className="detail-hero-metrics">
              <span>
                <Star size={14} fill="currentColor" />
                {profile.rating} rating
              </span>
              <span>
                <UsersRound size={14} />
                Up to {room.capacity}
              </span>
              <span>
                <ShieldCheck size={14} />
                Flexible stay
              </span>
            </div>

            <p>{profile.urgency}</p>
          </div>
        </section>

        <div className="detail-layout">
          <article className="property-content">
            <div className="property-head">
              <div>
                <p className="room-tag">Stay overview</p>
                <h2>Everything you need before booking</h2>
                <p className="muted-text">Comfort details, guest fit, policies, and active offers.</p>
              </div>
              <button
                type="button"
                className={`button button-ghost ${isSaved ? 'saved-button' : ''}`}
                onClick={handleSaveRoom}
              >
                <Heart size={16} fill={isSaved ? 'currentColor' : 'none'} />
                {isSaved ? 'Saved' : 'Save'}
              </button>
            </div>

            <div className="rating-block">
              <span className="rating-pill">
                <Star size={13} fill="currentColor" />
                {profile.rating}
              </span>
              <span>{profile.reviewCount} verified ratings</span>
              <span>Guest-ready</span>
              <span>Comfort checked</span>
            </div>

            <section className="stay-highlights">
              <article>
                <Sparkles size={18} />
                <strong>Curated match</strong>
                <span>{profile.badge} for this travel mood</span>
              </article>
              <article>
                <CalendarCheck size={18} />
                <strong>{quote.nights} night stay</strong>
                <span>{formState.checkInDate} to {formState.checkOutDate}</span>
              </article>
              <article>
                <CreditCard size={18} />
                <strong>{formatMoney(quote.total)}</strong>
                <span>Estimated payable amount</span>
              </article>
            </section>

            <section className="content-section">
              <h2>Amenities</h2>
              <div className="amenity-grid">
                {profile.amenities.map((amenity) => (
                  <span key={amenity}>
                    {amenity === 'Wi-Fi' ? <Wifi size={15} /> : <BedDouble size={15} />}
                    {amenity}
                  </span>
                ))}
              </div>
            </section>

            <section className="content-section">
              <h2>About this stay</h2>
              <p className="muted-text">
                {room.roomType?.description ||
                  'A thoughtfully prepared room with essential amenities, flexible payment options, and quick booking confirmation.'}
              </p>
              <div className="policy-grid">
                <span>
                  <CalendarCheck size={16} />
                  Check-in after 12 PM
                </span>
                <span>
                  <ShieldCheck size={16} />
                  Free cancellation before check-in
                </span>
                <span>
                  <UsersRound size={16} />
                  Up to {room.capacity} guests
                </span>
                <span>
                  <CreditCard size={16} />
                  Pay online or at reception
                </span>
              </div>
            </section>

            <section className="content-section">
              <h2>Offers</h2>
              <div className="offer-grid">
                {offerCodes.map((offer) => (
                  <button
                    type="button"
                    key={offer.code}
                    className={`offer-tile ${formState.couponCode === offer.code ? 'is-selected' : ''}`}
                    onClick={() =>
                      setFormState((previous) => ({
                        ...previous,
                        couponCode: offer.code,
                      }))
                    }
                  >
                    <BadgePercent size={16} />
                    <strong>{offer.code}</strong>
                    <span>{offer.title}</span>
                    <small>{offer.description}</small>
                  </button>
                ))}
              </div>
            </section>
          </article>

          <aside className="checkout-panel">
            <form className="checkout-card" onSubmit={handleBookingSubmit}>
              <div className="checkout-head">
                <div>
                  <p className="eyebrow-text">Reserve Stay</p>
                  <h2>Confirm your dates</h2>
                </div>
                <span className="rating-pill">
                  <Star size={13} fill="currentColor" />
                  {profile.rating}
                </span>
              </div>

              <div className="checkout-price">
                <span>{formatMoney(room.roomType?.basePrice || 0)}</span>
                <small>per night before taxes</small>
              </div>

              <div className="checkout-grid">
                <label>
                  Check-in
                  <input
                    type="date"
                    value={formState.checkInDate}
                    onChange={(event) =>
                      setFormState((previous) => ({
                        ...previous,
                        checkInDate: event.target.value,
                      }))
                    }
                    required
                  />
                </label>

                <label>
                  Check-out
                  <input
                    type="date"
                    value={formState.checkOutDate}
                    onChange={(event) =>
                      setFormState((previous) => ({
                        ...previous,
                        checkOutDate: event.target.value,
                      }))
                    }
                    required
                  />
                </label>

                <label>
                  Adults
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={formState.adults}
                    onChange={(event) =>
                      setFormState((previous) => ({
                        ...previous,
                        adults: event.target.value,
                      }))
                    }
                    required
                  />
                </label>

                <label>
                  Children
                  <input
                    type="number"
                    min="0"
                    max="20"
                    value={formState.children}
                    onChange={(event) =>
                      setFormState((previous) => ({
                        ...previous,
                        children: event.target.value,
                      }))
                    }
                  />
                </label>
              </div>

              <label>
                Payment preference
                <select
                  value={formState.paymentMode}
                  onChange={(event) =>
                    setFormState((previous) => ({
                      ...previous,
                      paymentMode: event.target.value,
                    }))
                  }
                >
                  {paymentModes.map((mode) => (
                    <option key={mode.value} value={mode.value}>
                      {mode.label}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Coupon code
                <input
                  type="text"
                  value={formState.couponCode}
                  onChange={(event) =>
                    setFormState((previous) => ({
                      ...previous,
                      couponCode: event.target.value.toUpperCase(),
                    }))
                  }
                />
              </label>

              <label>
                Special requests
                <textarea
                  rows="3"
                  value={formState.specialRequests}
                  onChange={(event) =>
                    setFormState((previous) => ({
                      ...previous,
                      specialRequests: event.target.value,
                    }))
                  }
                  placeholder="Late check-in, extra pillows, etc."
                />
              </label>

              <div className="price-breakdown">
                <p>
                  <span>
                    Room price x {quote.nights} {quote.nights === 1 ? 'night' : 'nights'}
                  </span>
                  <strong>{formatMoney(quote.subtotal)}</strong>
                </p>
                <p>
                  <span>Coupon discount</span>
                  <strong>-{formatMoney(quote.discount)}</strong>
                </p>
                <p>
                  <span>Taxes and fees</span>
                  <strong>{formatMoney(quote.taxes)}</strong>
                </p>
                <p className="total-row">
                  <span>Payable amount</span>
                  <strong>{formatMoney(quote.total)}</strong>
                </p>
              </div>

              <button type="submit" className="button button-primary button-full" disabled={submitting}>
                <CheckCircle2 size={16} />
                {submitting ? 'Creating booking...' : 'Confirm stay'}
              </button>

              {!isAuthenticated && <p className="muted-text">Login is required before placing a booking.</p>}
              {errorMessage && <p className="error-text">{errorMessage}</p>}
              {successMessage && <p className="success-text">{successMessage}</p>}
            </form>
          </aside>
        </div>
      </div>
    </section>
  )
}

export default RoomDetailsPage
