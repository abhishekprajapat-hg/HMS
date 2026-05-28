import { LogIn } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

function LoginPage() {
  const navigate = useNavigate()
  const { login, getDashboardPath } = useAuth()
  const [apiError, setApiError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      email: '',
      password: '',
    },
  })

  async function onSubmit(values) {
    setApiError('')
    try {
      const user = await login(values)
      navigate(getDashboardPath(user.role), { replace: true })
    } catch (error) {
      setApiError(error?.response?.data?.message || 'Login failed. Please try again.')
    }
  }

  return (
    <main className="center-wrapper">
      <section className="panel auth-panel">
        <div className="auth-panel__icon">
          <LogIn size={20} />
        </div>
        <h1>Login</h1>
        <p>Sign in with your account credentials to open your dashboard.</p>

        <form className="form" onSubmit={handleSubmit(onSubmit)}>
          <label className="form__field">
            <span>Email</span>
            <input
              type="email"
              placeholder="you@example.com"
              {...register('email', { required: 'Email is required.' })}
            />
            {errors.email && <small>{errors.email.message}</small>}
          </label>

          <label className="form__field">
            <span>Password</span>
            <input
              type="password"
              placeholder="Enter your password"
              {...register('password', { required: 'Password is required.' })}
            />
            {errors.password && <small>{errors.password.message}</small>}
          </label>

          {apiError && <p className="form__error">{apiError}</p>}

          <button className="btn btn--primary btn--full" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="auth-panel__footer">
          Back to <Link to="/">Home</Link>
        </p>
      </section>
    </main>
  )
}

export default LoginPage
