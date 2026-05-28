import { BadgePercent, Building2, CalendarDays, MapPin, Search, Star } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getRoomProfile, offerCodes } from '../services/bookingExperience'
import { formatMoney, getTodayDate, getTomorrowDate } from '../services/formatters'
import { listPublicRooms } from '../services/publicService'

function HomePage() {
  const navigate = useNavigate()
  const [filters, setFilters] = useState({
    search: '',
    checkInDate: getTodayDate(),
    checkOutDate: getTomorrowDate(),
    guests: 2,
  })
  const [featuredRooms, setFeaturedRooms] = useState([])

  useEffect(() => {
    let active = true

    async function loadFeaturedRooms() {
      try {
        const response = await listPublicRooms({
          limit: 4,
          availableOnly: true,
        })

        if (active) {
          setFeaturedRooms(response.data || [])
        }
      } catch {
        if (active) {
          setFeaturedRooms([])
        }
      }
    }

    loadFeaturedRooms()

    return () => {
      active = false
    }
  }, [])

  function handleSearchSubmit(event) {
    event.preventDefault()
    const params = new URLSearchParams({
      search: filters.search,
      checkInDate: filters.checkInDate,
      checkOutDate: filters.checkOutDate,
      guests: String(filters.guests),
      availableOnly: 'true',
    })

    navigate(`/rooms?${params.toString()}`)
  }

  return (
    <section className="home-page">
      <div className="home-hero">
        <div className="container home-hero-inner">
          <h1>HMS Stay</h1>
          <p>Find rooms by mood, comfort, and schedule. A calmer way to plan your next stay.</p>

          <form className="stay-search hero-search" onSubmit={handleSearchSubmit}>
            <label className="search-field search-field-wide">
              <span>Destination or preference</span>
              <div className="input-with-icon">
                <MapPin size={17} />
                <input
                  type="text"
                  placeholder="Search area, room type, quiet stay"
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
              />
            </label>

            <button type="submit" className="button button-primary">
              <Search size={16} />
              Search
            </button>
          </form>

          <div className="home-proof-row">
            {['Comfort checked rooms', 'Live availability', 'Saved preferences'].map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
        </div>
      </div>

      <div className="container home-sections">
        <section className="quick-band">
          {['Quiet rooms', 'Work-ready stays', 'Family comfort', 'Flexible payment'].map((item) => (
            <Link key={item} to={`/rooms?search=${encodeURIComponent(item)}&availableOnly=true`}>
              <Building2 size={16} />
              {item}
            </Link>
          ))}
        </section>

        <section className="offer-grid">
          {offerCodes.map((offer) => (
            <article key={offer.code} className="offer-card">
              <BadgePercent size={18} />
              <strong>{offer.code}</strong>
              <span>{offer.title}</span>
              <p>{offer.description}</p>
            </article>
          ))}
        </section>

        <section className="section-block">
          <div className="section-title-row">
            <div>
              <h2>Curated for you</h2>
              <p className="muted-text">Rooms selected around comfort, convenience, and live availability.</p>
            </div>
            <Link to="/rooms" className="text-link">
              Explore rooms
            </Link>
          </div>

          <div className="home-room-grid">
            {featuredRooms.map((room) => {
              const profile = getRoomProfile(room)

              return (
                <Link key={room.id} to={`/rooms/${room.id}`} className="home-room-card">
                  <div className="home-room-photo" style={{ backgroundImage: `url(${profile.photo})` }}>
                    <span className="rating-pill">
                      <Star size={13} fill="currentColor" />
                      {profile.rating}
                    </span>
                  </div>
                  <div>
                    <h3>{profile.title}</h3>
                    <p className="muted-text">
                      <CalendarDays size={13} />
                      {profile.locality} | {profile.distance}
                    </p>
                    <strong>{formatMoney(room.roomType?.basePrice || 0)} / night</strong>
                  </div>
                </Link>
              )
            })}

            {!featuredRooms.length && <p className="muted-text">No rooms available to display right now.</p>}
          </div>
        </section>
      </div>
    </section>
  )
}

export default HomePage
