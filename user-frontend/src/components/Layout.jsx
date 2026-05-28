import {
  CalendarCheck,
  Headphones,
  Hotel,
  LogOut,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

function Layout() {
  const { isAuthenticated, user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const isAuthPage = ['/login', '/register'].includes(location.pathname)

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="app-shell">
      {!isAuthPage ? (
        <header className="topbar">
          <div className="topbar-strip">
            <div className="container topbar-strip-inner">
              <span>
                <ShieldCheck size={14} />
                Verified stay support
              </span>
              <span>
                <CalendarCheck size={14} />
                Flexible booking flow
              </span>
              <span>
                <Headphones size={14} />
                Stay desk: 8 AM to 10 PM
              </span>
            </div>
          </div>

          <div className="container topbar-inner">
            <Link to="/" className="brand-link">
              <span className="brand-mark">
                <Hotel size={18} />
              </span>
              <span className="brand-copy">
                <strong>HMS Stay</strong>
                <small>Curated hotel booking</small>
              </span>
            </Link>

            <nav className="topbar-nav">
              <NavLink to="/" end>
                Home
              </NavLink>
              <NavLink to="/rooms">Explore</NavLink>
              <NavLink to="/about">About</NavLink>
              <NavLink to="/contact">Contact</NavLink>
              {isAuthenticated && <NavLink to="/my-bookings">My Bookings</NavLink>}
            </nav>

            <div className="topbar-actions">
              {isAuthenticated ? (
                <>
                  <span className="user-chip">
                    <UserRound size={15} />
                    {user?.fullName}
                  </span>
                  <button type="button" className="button button-ghost" onClick={handleLogout}>
                    <LogOut size={15} />
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    state={{ from: location.state?.from || { pathname: '/my-bookings' } }}
                    className="button button-ghost"
                  >
                    Login
                  </Link>
                  <Link to="/register" className="button button-primary">
                    <Sparkles size={15} />
                    Sign Up
                  </Link>
                </>
              )}
            </div>
          </div>
        </header>
      ) : null}

      <main className="page-content">
        <Outlet />
      </main>

      {!isAuthPage ? (
      <footer className="site-footer">
        <div className="container footer-cta">
          <div>
            <p className="eyebrow-text">HMS Stay</p>
            <h2>Ready for a calmer room booking?</h2>
          </div>
          <div className="footer-cta-actions">
            <Link to="/rooms" className="button button-primary">
              <Hotel size={16} />
              Explore rooms
            </Link>
            <Link to="/contact" className="button button-ghost">
              Contact desk
            </Link>
          </div>
        </div>

        <div className="container footer-grid">
          <div className="footer-brand">
            <Link to="/" className="brand-link">
              <span className="brand-mark">
                <Hotel size={18} />
              </span>
              <span className="brand-copy">
                <strong>HMS Stay</strong>
                <small>Guest booking desk</small>
              </span>
            </Link>
            <p>Curated rooms, calm booking, and simple trip management from one place.</p>
            <div className="footer-badges">
              <span>
                <ShieldCheck size={14} />
                Secure booking
              </span>
              <span>
                <Sparkles size={14} />
                Curated stays
              </span>
            </div>
          </div>

          <div className="footer-column">
            <h3>Explore</h3>
            <nav className="footer-links" aria-label="Footer navigation">
              <Link to="/">Home</Link>
              <Link to="/rooms">Explore rooms</Link>
              <Link to="/about">About</Link>
              <Link to="/contact">Contact</Link>
              {isAuthenticated ? <Link to="/my-bookings">My Bookings</Link> : null}
            </nav>
          </div>

          <div className="footer-column">
            <h3>Guest Support</h3>
            <nav className="footer-links" aria-label="Footer support navigation">
              <Link to="/rooms">Find a room</Link>
              <Link to="/contact">Stay enquiry</Link>
              <Link to={isAuthenticated ? '/my-bookings' : '/login'}>Manage booking</Link>
              <Link to="/about">Our promise</Link>
            </nav>
          </div>

          <div className="footer-contact">
            <h3>Stay Desk</h3>
            <a href="tel:+911234567890">
              <Phone size={15} />
              +91 12345 67890
            </a>
            <a href="mailto:staydesk@hmsstay.com">
              <Mail size={15} />
              staydesk@hmsstay.com
            </a>
            <span>
              <MapPin size={15} />
              Reception and online stay desk
            </span>
          </div>
        </div>

        <div className="container footer-bottom">
          <span>Guest-first hotel booking for comfortable city stays.</span>
          <span>Open daily | 8:00 AM to 10:00 PM</span>
        </div>
      </footer>
      ) : null}
    </div>
  )
}

export default Layout
