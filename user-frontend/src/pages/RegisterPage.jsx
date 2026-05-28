import { ArrowRight, BedDouble, Hotel, LockKeyhole, Mail, Phone, Sparkles, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

function RegisterPage() {
  const { register, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [formState, setFormState] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  if (isAuthenticated) {
    return <Navigate to="/my-bookings" replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setErrorMessage('')

    if (formState.password !== formState.confirmPassword) {
      setErrorMessage('Password and confirm password must match.')
      return
    }

    setSubmitting(true)

    try {
      await register({
        fullName: formState.fullName,
        email: formState.email,
        phone: formState.phone,
        password: formState.password,
      })
      navigate('/my-bookings', { replace: true })
    } catch (error) {
      setErrorMessage(error?.response?.data?.message || error?.message || 'Unable to create account right now.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="auth-page auth-register-page">
      <Link to="/" className="auth-home-link">
        <Hotel size={18} />
        HMS Stay
      </Link>

      <div className="auth-shell">
        <aside className="auth-visual auth-register-visual">
          <p className="eyebrow-text">Join HMS Stay</p>
          <h1>Start with comfort, then book with confidence.</h1>
          <p>
            Create a customer account for smoother reservations, saved preferences, and easier stay
            management.
          </p>
          <div className="auth-proof-grid">
            <span>
              <BedDouble size={15} />
              Room-first booking
            </span>
            <span>
              <Sparkles size={15} />
              Curated stays
            </span>
          </div>
        </aside>

        <article className="auth-card auth-card-elevated">
          <div className="auth-card-head">
            <p className="eyebrow-text">Create Account</p>
            <h2>Plan your next stay</h2>
            <p className="muted-text">A few details keep your bookings easy to manage.</p>
          </div>

          <form onSubmit={handleSubmit} className="auth-form auth-register-form">
            <label>
              Full name
              <div className="auth-input">
                <UserRound size={17} />
                <input
                  type="text"
                  value={formState.fullName}
                  onChange={(event) =>
                    setFormState((previous) => ({
                      ...previous,
                      fullName: event.target.value,
                    }))
                  }
                  placeholder="Your name"
                  required
                  minLength={2}
                />
              </div>
            </label>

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
              Phone (optional)
              <div className="auth-input">
                <Phone size={17} />
                <input
                  type="tel"
                  value={formState.phone}
                  onChange={(event) =>
                    setFormState((previous) => ({
                      ...previous,
                      phone: event.target.value,
                    }))
                  }
                  placeholder="+91"
                  minLength={8}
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
                  placeholder="Minimum 6 characters"
                  required
                  minLength={6}
                />
              </div>
            </label>

            <label>
              Confirm password
              <div className="auth-input">
                <LockKeyhole size={17} />
                <input
                  type="password"
                  value={formState.confirmPassword}
                  onChange={(event) =>
                    setFormState((previous) => ({
                      ...previous,
                      confirmPassword: event.target.value,
                    }))
                  }
                  placeholder="Repeat password"
                  required
                  minLength={6}
                />
              </div>
            </label>

            <button type="submit" className="button button-primary button-full" disabled={submitting}>
              {submitting ? 'Creating account...' : 'Create Account'}
              {!submitting ? <ArrowRight size={16} /> : null}
            </button>
          </form>

          {errorMessage && <p className="error-text">{errorMessage}</p>}

          <p className="auth-switch-text">
            Already registered? <Link to="/login">Login now</Link>
          </p>
        </article>
      </div>
    </section>
  )
}

export default RegisterPage
