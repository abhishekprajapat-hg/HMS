import { Award, BedDouble, HeartHandshake, ShieldCheck, Sparkles, UsersRound } from 'lucide-react'
import { Link } from 'react-router-dom'

const values = [
  {
    icon: ShieldCheck,
    title: 'Checked Comfort',
    text: 'Rooms are surfaced with availability, guest fit, amenities, and stay-ready signals in one simple flow.',
  },
  {
    icon: HeartHandshake,
    title: 'Human Support',
    text: 'The stay desk keeps booking, arrival, changes, and cancellation support clear for every guest.',
  },
  {
    icon: Sparkles,
    title: 'Curated Choices',
    text: 'Filters and room profiles help guests choose by comfort, budget, mood, and travel purpose.',
  },
]

function AboutPage() {
  return (
    <section className="info-page about-page">
      <div className="info-hero">
        <div className="container info-hero-grid">
          <div>
            <p className="eyebrow-text">About HMS Stay</p>
            <h1>Built for guests who want booking to feel calm, clear, and reliable.</h1>
            <p>
              HMS Stay brings room discovery, booking, guest preferences, and trip management into
              a focused hotel experience that is simple before arrival and useful after booking.
            </p>
            <div className="info-actions">
              <Link to="/rooms" className="button button-primary">
                <BedDouble size={16} />
                Explore rooms
              </Link>
              <Link to="/contact" className="button button-ghost">
                Contact desk
              </Link>
            </div>
          </div>

          <div className="info-photo-panel about-photo-panel" aria-label="Hotel lounge" />
        </div>
      </div>

      <div className="container info-sections">
        <section className="info-stats">
          <article>
            <Award size={18} />
            <strong>Curated stays</strong>
            <span>Rooms shaped around comfort, purpose, and guest needs.</span>
          </article>
          <article>
            <UsersRound size={18} />
            <strong>Guest first</strong>
            <span>Booking flows designed for families, business trips, and quick breaks.</span>
          </article>
          <article>
            <ShieldCheck size={18} />
            <strong>Clear policies</strong>
            <span>Cancellation, stay details, and payment choices stay easy to review.</span>
          </article>
        </section>

        <section className="info-content-grid">
          <div>
            <p className="eyebrow-text">Our Promise</p>
            <h2>A better way to choose your stay.</h2>
            <p className="muted-text">
              Instead of making guests compare scattered room details, HMS Stay presents the
              essentials in a room-first journey: availability, pricing, amenities, guest fit,
              booking details, and saved stays.
            </p>
          </div>

          <div className="value-list">
            {values.map((item) => {
              const Icon = item.icon

              return (
                <article key={item.title}>
                  <Icon size={18} />
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      </div>
    </section>
  )
}

export default AboutPage
