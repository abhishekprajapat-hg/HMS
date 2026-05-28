import { ArrowRight, CalendarCheck, Hotel, LockKeyhole, Mail, ShieldCheck } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

function LoginPage() {
  const { login, isAuthenticated } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const redirectPath = useMemo(() => location.state?.from?.pathname || '/my-bookings', [location.state])

  const [formState, setFormState] = useState({
    email: '',
    password: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  if (isAuthenticated) {
    return <Navigate to={redirectPath} replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setErrorMessage('')

    try {
      await login(formState)
      navigate(redirectPath, { replace: true })
    } catch (error) {
      setErrorMessage(error?.response?.data?.message || error?.message || 'Unable to login right now.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="auth-page auth-login-page">
      <Link to="/" className="auth-home-link">
        <Hotel size={18} />
        HMS Stay
      </Link>

      <div className="auth-shell">
        <aside className="auth-visual">
          <p className="eyebrow-text">Welcome Back</p>
          <h1>Your stay desk is ready.</h1>
          <p>
            Continue where you left off with bookings, saved rooms, stay details, and support in one
            calm space.
          </p>
          <div className="auth-proof-grid">
            <span>
              <ShieldCheck size={15} />
              Secure access
            </span>
            <span>
              <CalendarCheck size={15} />
              Booking history
            </span>
          </div>
        </aside>

        <article className="auth-card auth-card-elevated">
          <div className="auth-card-head">
            <p className="eyebrow-text">Customer Login</p>
            <h2>Sign in to your account</h2>
            <p className="muted-text">Manage reservations and keep your next stay within reach.</p>
          </div>

          <form onSubmit={handleSubmit} className="auth-form">
            <label>
              Email
              <div className="auth-input">
                <Mail size={17} />
                <input
                  type="email"
                  value={formState.email}
                  onChange={(event) =>
                    setFormState((previous) => ({
                      ...previous,
                      email: event.target.value,
                    }))
                  }
                  placeholder="you@example.com"
                  required
                />
              </div>
            </label>

            <label>
              Password
              <div className="auth-input">
                <LockKeyhole size={17} />
                <input
                  type="password"
                  value={formState.password}
                  onChange={(event) =>
                    setFormState((previous) => ({
                      ...previous,
                      password: event.target.value,
                    }))
                  }
                  placeholder="Enter password"
                  required
                />
              </div>
            </label>

            <button type="submit" className="button button-primary button-full" disabled={submitting}>
              {submitting ? 'Logging in...' : 'Login'}
              {!submitting ? <ArrowRight size={16} /> : null}
            </button>
          </form>

          {errorMessage && <p className="error-text">{errorMessage}</p>}

          <p className="auth-switch-text">
            New here? <Link to="/register">Create your customer account</Link>
          </p>
        </article>
      </div>
    </section>
  )
}

export default LoginPage
