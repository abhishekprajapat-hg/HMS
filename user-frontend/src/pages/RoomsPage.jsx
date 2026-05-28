import {
  ArrowDownUp,
  BadgePercent,
  BedDouble,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Heart,
  IndianRupee,
  LocateFixed,
  MapPin,
  ShieldCheck,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  UsersRound,
  Wifi,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  filterAndSortRooms,
  getAmenityOptions,
  getRoomProfile,
  getSavedRoomIds,
  toggleSavedRoom,
} from '../services/bookingExperience'
import { formatMoney, getTodayDate, getTomorrowDate } from '../services/formatters'
import { listPublicRooms } from '../services/publicService'

function getNights(checkInDate, checkOutDate) {
  const checkIn = new Date(checkInDate)
  const checkOut = new Date(checkOutDate)

  if (Number.isNaN(checkIn.getTime()) || Number.isNaN(checkOut.getTime()) || checkOut <= checkIn) {
    return 1
  }

  return Math.max(1, Math.ceil((checkOut - checkIn) / (24 * 60 * 60 * 1000)))
}

function RoomsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const amenityOptions = useMemo(() => getAmenityOptions(), [])

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    checkInDate: searchParams.get('checkInDate') || getTodayDate(),
    checkOutDate: searchParams.get('checkOutDate') || getTomorrowDate(),
    guests: Number(searchParams.get('guests') || 2),
    availableOnly: searchParams.get('availableOnly') || 'true',
    page: Number(searchParams.get('page') || 1),
    maxPrice: Number(searchParams.get('maxPrice') || 0),
    minRating: Number(searchParams.get('minRating') || 0),
    sortBy: searchParams.get('sortBy') || 'recommended',
    amenities: searchParams.get('amenities')?.split(',').filter(Boolean) || [],
  })

  const [rooms, setRooms] = useState([])
  const [pagination, setPagination] = useState(null)
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [savedRoomIds, setSavedRoomIds] = useState(() => getSavedRoomIds())
  const [areAmenitiesExpanded, setAreAmenitiesExpanded] = useState(
    () => filters.amenities.length > 0,
  )

  const queryForApi = useMemo(
    () => ({
      search: filters.search || undefined,
      checkInDate: filters.checkInDate,
      checkOutDate: filters.checkOutDate,
      guests: filters.guests,
      availableOnly: filters.availableOnly,
      page: filters.page,
      limit: 24,
    }),
    [filters],
  )

  const visibleRooms = useMemo(() => filterAndSortRooms(rooms, filters), [rooms, filters])

  useEffect(() => {
    let active = true

    async function loadRooms() {
      setLoading(true)
      setErrorMessage('')

      try {
        const response = await listPublicRooms(queryForApi)
        if (!active) {
          return
        }

        setRooms(response.data || [])
        setPagination(response.pagination || null)
      } catch (error) {
        if (!active) {
          return
        }

        setRooms([])
        setPagination(null)
        setErrorMessage(error?.response?.data?.message || 'Unable to fetch rooms right now.')
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadRooms()

    return () => {
      active = false
    }
  }, [queryForApi])

  function applyFilters(event) {
    event.preventDefault()
    const params = new URLSearchParams({
      search: filters.search,
      checkInDate: filters.checkInDate,
      checkOutDate: filters.checkOutDate,
      guests: String(filters.guests),
      availableOnly: filters.availableOnly,
      page: '1',
      sortBy: filters.sortBy,
    })

    if (filters.maxPrice) {
      params.set('maxPrice', String(filters.maxPrice))
    }
    if (filters.minRating) {
      params.set('minRating', String(filters.minRating))
    }
    if (filters.amenities.length) {
      params.set('amenities', filters.amenities.join(','))
    }

    setSearchParams(params)
    setFilters((previous) => ({ ...previous, page: 1 }))
  }

  function changePage(nextPage) {
    const safePage = Math.max(1, Number(nextPage || 1))
    const params = new URLSearchParams(searchParams)
    params.set('page', String(safePage))
    setSearchParams(params)
    setFilters((previous) => ({ ...previous, page: safePage }))
  }

  function toggleAmenity(amenity) {
    setFilters((previous) => {
      const selected = new Set(previous.amenities)
      if (selected.has(amenity)) {
        selected.delete(amenity)
      } else {
        selected.add(amenity)
      }

      return {
        ...previous,
        amenities: [...selected],
      }
    })
  }

  function handleSaveRoom(roomId) {
    setSavedRoomIds(toggleSavedRoom(roomId))
  }

  function clearFilters() {
    const nextFilters = {
      search: '',
      checkInDate: getTodayDate(),
      checkOutDate: getTomorrowDate(),
      guests: 2,
      availableOnly: 'true',
      page: 1,
      maxPrice: 0,
      minRating: 0,
      sortBy: 'recommended',
      amenities: [],
    }

    setFilters(nextFilters)
    setSearchParams(
      new URLSearchParams({
        checkInDate: nextFilters.checkInDate,
        checkOutDate: nextFilters.checkOutDate,
        guests: String(nextFilters.guests),
        availableOnly: nextFilters.availableOnly,
        page: '1',
        sortBy: nextFilters.sortBy,
      }),
    )
  }

  const selectedAmenityText = filters.amenities.length ? filters.amenities.join(', ') : 'Any amenities'
  const stayNights = getNights(filters.checkInDate, filters.checkOutDate)
  const averageRate = visibleRooms.length
    ? Math.round(
        visibleRooms.reduce((total, room) => total + Number(room.roomType?.basePrice || 0), 0) /
          visibleRooms.length,
      )
    : 0
  const topPick = visibleRooms[0] ? getRoomProfile(visibleRooms[0]) : null

  return (
    <section className="market-page">
      <div className="explore-hero">
        <div className="container explore-hero-grid">
          <div className="explore-intro">
            <p className="eyebrow-text">Explore stays</p>
            <h1>Stay somewhere that feels chosen.</h1>
            <p>
              A curated room finder for comfort, calm, work trips, family breaks, and easy arrivals.
            </p>

            <div className="explore-mood-row">
              {['Quiet', 'Work-ready', 'Family', 'Flexible'].map((mood) => (
                <button
                  type="button"
                  key={mood}
                  onClick={() =>
                    setFilters((previous) => ({
                      ...previous,
                      search: mood,
                    }))
                  }
                >
                  {mood}
                </button>
              ))}
            </div>
          </div>

          <form className="explore-search-card" onSubmit={applyFilters}>
            <label className="search-field search-field-wide">
              <span>Area, comfort or room</span>
              <div className="input-with-icon">
                <Search size={17} />
                <input
                  type="text"
                  placeholder="Search quiet, family, Deluxe, Room 101"
                  value={filters.search}
                  onChange={(event) =>
                    setFilters((previous) => ({
                      ...previous,
                      search: event.target.value,
                    }))
                  }
                />
              </div>
            </label>

            <div className="explore-date-grid">
              <label className="search-field">
                <span>Check-in</span>
                <input
                  type="date"
                  value={filters.checkInDate}
                  onChange={(event) =>
                    setFilters((previous) => ({
                      ...previous,
                      checkInDate: event.target.value,
                    }))
                  }
                  required
                />
              </label>

              <label className="search-field">
                <span>Check-out</span>
                <input
                  type="date"
                  value={filters.checkOutDate}
                  onChange={(event) =>
                    setFilters((previous) => ({
                      ...previous,
                      checkOutDate: event.target.value,
                    }))
                  }
                  required
                />
              </label>

              <label className="search-field compact-field">
                <span>Guests</span>
                <input
                  type="number"
                  min="1"
                  max="20"
                  value={filters.guests}
                  onChange={(event) =>
                    setFilters((previous) => ({
                      ...previous,
                      guests: Number(event.target.value || 1),
                    }))
                  }
                  required
                />
              </label>
            </div>

            <button type="submit" className="button button-primary button-full">
              <Search size={16} />
              Find my stay
            </button>
          </form>
        </div>
      </div>

      <div className="container explore-shell">
        <section className={`preference-dock ${areAmenitiesExpanded ? 'is-expanded' : 'is-collapsed'}`}>
          <div className="filter-heading">
            <SlidersHorizontal size={18} />
            <span>Shape your stay</span>
            <button
              type="button"
              className="preference-toggle"
              onClick={() => setAreAmenitiesExpanded((current) => !current)}
              aria-label={areAmenitiesExpanded ? 'Collapse amenities' : 'Expand amenities'}
              aria-expanded={areAmenitiesExpanded}
              title={areAmenitiesExpanded ? 'Collapse' : 'Expand'}
            >
              {areAmenitiesExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
          </div>

          <label>
            Availability
            <select
              value={filters.availableOnly}
              onChange={(event) =>
                setFilters((previous) => ({
                  ...previous,
                  availableOnly: event.target.value,
                }))
              }
            >
              <option value="true">Ready to book</option>
              <option value="false">Show every room</option>
            </select>
          </label>

          <label>
            Max price
            <div className="range-row">
              <IndianRupee size={15} />
              <input
                type="range"
                min="0"
                max="12000"
                step="500"
                value={filters.maxPrice}
                onChange={(event) =>
                  setFilters((previous) => ({
                    ...previous,
                    maxPrice: Number(event.target.value),
                  }))
                }
              />
            </div>
            <span className="filter-value">
              {filters.maxPrice ? `Up to ${formatMoney(filters.maxPrice)}` : 'Open budget'}
            </span>
          </label>

          <label>
            Minimum rating
            <select
              value={filters.minRating}
              onChange={(event) =>
                setFilters((previous) => ({
                  ...previous,
                  minRating: Number(event.target.value),
                }))
              }
            >
              <option value="0">Any rating</option>
              <option value="4">4.0+</option>
              <option value="4.3">4.3+</option>
              <option value="4.5">4.5+</option>
            </select>
          </label>

          <div className="amenity-filter amenity-pills" hidden={!areAmenitiesExpanded}>
            {amenityOptions.map((amenity) => (
              <label key={amenity} className="checkbox-row">
                <input
                  type="checkbox"
                  checked={filters.amenities.includes(amenity)}
                  onChange={() => toggleAmenity(amenity)}
                />
                {amenity}
              </label>
            ))}
          </div>

          <div className="dock-actions">
            <button type="button" className="button button-ghost" onClick={applyFilters}>
              Apply
            </button>
            <button type="button" className="button button-plain" onClick={clearFilters}>
              <X size={15} />
              Reset
            </button>
          </div>
        </section>

        {topPick ? (
          <section className="top-pick-panel">
            <div>
              <p className="eyebrow-text">Today's best match</p>
              <h2>{topPick.title}</h2>
              <p>{topPick.urgency}</p>
            </div>
            <span className="rating-pill">
              <Star size={13} fill="currentColor" />
              {topPick.rating}
            </span>
          </section>
        ) : null}

        <div className="market-layout">
        <div className="results-column">
          <div className="stay-summary-grid">
            <article>
              <CalendarDays size={17} />
              <div>
                <strong>
                  {stayNights} {stayNights === 1 ? 'night' : 'nights'}
                </strong>
                <span>{filters.checkInDate} to {filters.checkOutDate}</span>
              </div>
            </article>
            <article>
              <IndianRupee size={17} />
              <div>
                <strong>{averageRate ? formatMoney(averageRate) : 'No rate yet'}</strong>
                <span>Average visible rate</span>
              </div>
            </article>
            <article>
              <UsersRound size={17} />
              <div>
                <strong>{filters.guests} guests</strong>
                <span>{filters.availableOnly === 'true' ? 'Ready rooms only' : 'All rooms visible'}</span>
              </div>
            </article>
            <article>
              <Sparkles size={17} />
              <div>
                <strong>{selectedAmenityText}</strong>
                <span>{filters.maxPrice ? `Budget up to ${formatMoney(filters.maxPrice)}` : 'Open budget'}</span>
              </div>
            </article>
          </div>

          <div className="results-toolbar">
            <div>
              <h1>Handpicked rooms</h1>
              <p className="muted-text">
                {loading ? 'Finding calm options...' : `${visibleRooms.length} rooms matching your preferences`}
              </p>
            </div>
            <label className="sort-control">
              <ArrowDownUp size={15} />
              <select
                value={filters.sortBy}
                onChange={(event) =>
                  setFilters((previous) => ({
                    ...previous,
                    sortBy: event.target.value,
                  }))
                }
              >
                <option value="recommended">Recommended</option>
                <option value="rating">Top rated</option>
                <option value="price_low">Price low to high</option>
                <option value="price_high">Price high to low</option>
              </select>
            </label>
          </div>

          <div className="deal-strip editorial-strip">
            <BadgePercent size={17} />
            <span>Curated benefit: STAYCURATED unlocks 15% off on your first confirmed stay.</span>
          </div>

          {errorMessage && <p className="error-text">{errorMessage}</p>}

          {loading ? (
            <div className="center-screen">Loading rooms...</div>
          ) : (
            <div className="hotel-list immersive-list">
              {visibleRooms.map((room) => {
                const profile = getRoomProfile(room)
                const isSaved = savedRoomIds.includes(String(room.id))

                return (
                  <article key={room.id} className="hotel-card">
                    <div className="hotel-photo" style={{ backgroundImage: `url(${profile.photo})` }}>
                      <span>{profile.badge}</span>
                      <button
                        type="button"
                        className={`icon-button ${isSaved ? 'is-active' : ''}`}
                        onClick={() => handleSaveRoom(room.id)}
                        aria-label={isSaved ? 'Remove saved room' : 'Save room'}
                      >
                        <Heart size={17} fill={isSaved ? 'currentColor' : 'none'} />
                      </button>
                    </div>

                    <div className="hotel-card-body">
                      <div className="hotel-card-title">
                        <div>
                          <h2>{profile.title}</h2>
                          <p className="location-line">
                            <MapPin size={14} />
                            {profile.locality} | {profile.distance}
                          </p>
                        </div>
                        <span className="rating-pill">
                          <Star size={13} fill="currentColor" />
                          {profile.rating}
                        </span>
                      </div>

                      <div className="amenity-row">
                        {profile.amenities.slice(0, 4).map((amenity) => (
                          <span key={amenity}>
                            {amenity === 'Wi-Fi' ? <Wifi size={13} /> : <BedDouble size={13} />}
                            {amenity}
                          </span>
                        ))}
                      </div>

                      <p className="muted-text">{profile.urgency}</p>

                      <div className="room-insight-row">
                        <span>
                          <ShieldCheck size={14} />
                          Comfort checked
                        </span>
                        <span>
                          <UsersRound size={14} />
                          Up to {room.capacity} guests
                        </span>
                        <span>
                          <CalendarDays size={14} />
                          {stayNights} {stayNights === 1 ? 'night' : 'nights'}
                        </span>
                      </div>

                      <div className="hotel-card-footer">
                        <div>
                          <p className="price-line">
                            <span>{formatMoney(room.roomType?.basePrice || 0)}</span>
                            <s>{formatMoney(profile.strikePrice)}</s>
                          </p>
                          <p className="muted-text">nightly room rate</p>
                        </div>
                        <Link
                          to={`/rooms/${room.id}?checkInDate=${filters.checkInDate}&checkOutDate=${filters.checkOutDate}`}
                          className="button button-primary"
                        >
                          <LocateFixed size={15} />
                          Open stay
                        </Link>
                      </div>
                    </div>
                  </article>
                )
              })}

              {!visibleRooms.length && (
                <div className="empty-state">
                  <h2>No rooms matched these preferences</h2>
                  <p className="muted-text">Try widening the budget or removing one amenity.</p>
                </div>
              )}
            </div>
          )}

          {pagination && pagination.totalPages > 1 && (
            <div className="pagination-row">
              <button
                type="button"
                className="button button-ghost"
                disabled={pagination.page <= 1}
                onClick={() => changePage(pagination.page - 1)}
              >
                Previous
              </button>
              <span>
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                className="button button-ghost"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => changePage(pagination.page + 1)}
              >
                Next
              </button>
            </div>
          )}
        </div>
        </div>
      </div>
    </section>
  )
}

export default RoomsPage
