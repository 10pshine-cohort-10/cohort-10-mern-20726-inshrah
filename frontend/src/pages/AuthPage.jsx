import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import PasswordField from '../components/PasswordField.jsx'
import { authenticate } from '../services/authService.js'

function isValidEmail(email) {
  if (!email || /\s/u.test(email)) return false

  const atIndex = email.indexOf('@')
  if (atIndex <= 0 || atIndex !== email.lastIndexOf('@')) return false

  const domain = email.slice(atIndex + 1)
  if (!domain) return false

  return domain.length > 2 && domain.slice(1, -1).includes('.')
}

function AuthPage({ mode }) {
  const isSignup = mode === 'signup'
  const navigate = useNavigate()
  const location = useLocation()
  const [values, setValues] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState(
    location.state?.sessionExpired
      ? 'Your session expired. Please sign in again.'
      : '',
  )
  const [isSubmitting, setIsSubmitting] = useState(false)

  function handleChange(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: '' }))
    setApiError('')
  }

  function validate() {
    const nextErrors = {}
    const email = values.email.trim()

    if (isSignup && !values.name.trim()) {
      nextErrors.name = 'Please enter your name.'
    }

    if (!email) {
      nextErrors.email = 'Please enter your email address.'
    } else if (!isValidEmail(email)) {
      nextErrors.email = 'Enter a valid email address.'
    }

    if (!values.password) {
      nextErrors.password = 'Please enter your password.'
    } else if (isSignup && values.password.length < 8) {
      nextErrors.password = 'Use at least 8 characters.'
    }

    if (isSignup && !values.confirmPassword) {
      nextErrors.confirmPassword = 'Please confirm your password.'
    } else if (isSignup && values.password !== values.confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.'
    }

    return nextErrors
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = validate()
    setErrors(nextErrors)
    setApiError('')

    if (Object.keys(nextErrors).length > 0) return

    setIsSubmitting(true)
    try {
      const { token, user } = await authenticate(mode, {
        ...(isSignup ? { name: values.name.trim() } : {}),
        email: values.email.trim(),
        password: values.password,
      })

      if (typeof token !== 'string' || !token) {
        throw new Error('The server did not return an authentication token.')
      }

      window.localStorage.setItem('notes-auth-token', token)
      window.localStorage.setItem(
        'notes-auth-user',
        JSON.stringify({
          name: user?.name || '',
          email: user?.email || values.email.trim(),
        }),
      )
      navigate('/dashboard', { replace: true })
    } catch (error) {
      setApiError(
        error.response?.data?.message ||
          error.message ||
          'Something went wrong. Please try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="auth-shell">
      <section className="welcome-panel" aria-label="About Notes">
        <Link aria-label="Notes home" className="brand brand-light" to="/">
          <span aria-hidden="true" className="brand-mark">
            <span />
            <span />
            <span />
          </span>
          <span>papertrail</span>
        </Link>

        <div className="welcome-copy">
          <p className="eyebrow">A little more clarity, every day</p>
          <h1>Make room for your best thinking.</h1>
          <p className="welcome-description">
            A calm place to collect ideas, keep track of the details, and get
            back to what matters.
          </p>
        </div>

        <div className="note-preview" aria-hidden="true">
          <div className="preview-topline">
            <span className="preview-dot" />
            <span>Today&apos;s thoughts</span>
            <span className="preview-date">MON, 09:41</span>
          </div>
          <div className="preview-title">Small steps count.</div>
          <div className="preview-line preview-line-long" />
          <div className="preview-line preview-line-short" />
          <div className="preview-tag">PERSONAL</div>
        </div>

        <p className="panel-footer">Your ideas, right where you left them.</p>
      </section>

      <section className="form-panel">
        <div className="mobile-brand">
          <Link aria-label="Notes home" className="brand" to="/">
            <span aria-hidden="true" className="brand-mark">
              <span />
              <span />
              <span />
            </span>
            <span>papertrail</span>
          </Link>
        </div>

        <div className="auth-card">
          <div className="form-heading">
            <p className="eyebrow">{isSignup ? 'GET STARTED' : 'WELCOME BACK'}</p>
            <h2>{isSignup ? 'Create your account' : 'Sign in to your account'}</h2>
            <p className="form-description">
              {isSignup
                ? 'A fresh space for everything on your mind.'
                : 'Pick up right where your thoughts left off.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            {isSignup && (
              <div className="field">
                <label htmlFor="name">Your name</label>
                <input
                  autoComplete="name"
                  className={errors.name ? 'has-error' : ''}
                  id="name"
                  name="name"
                  onChange={handleChange}
                  placeholder="e.g. Alex Morgan"
                  type="text"
                  value={values.name}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'name-error' : undefined}
                  required
                />
                {errors.name && (
                  <span className="field-error" id="name-error">
                    {errors.name}
                  </span>
                )}
              </div>
            )}

            <div className="field">
              <label htmlFor="email">Email address</label>
              <input
                autoComplete="email"
                className={errors.email ? 'has-error' : ''}
                id="email"
                name="email"
                onChange={handleChange}
                placeholder="you@example.com"
                type="email"
                value={values.email}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'email-error' : undefined}
                required
              />
              {errors.email && (
                <span className="field-error" id="email-error">
                  {errors.email}
                </span>
              )}
            </div>

            <PasswordField
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              error={errors.password}
              id="password"
              label="Password"
              name="password"
              onChange={handleChange}
              value={values.password}
            />

            {isSignup && (
              <>
                <PasswordField
                  autoComplete="new-password"
                  error={errors.confirmPassword}
                  id="confirm-password"
                  label="Confirm password"
                  name="confirmPassword"
                  onChange={handleChange}
                  value={values.confirmPassword}
                />
                <p className="password-hint">Use at least 8 characters.</p>
              </>
            )}

            {apiError && (
              <div className="api-error" role="alert">
                <span aria-hidden="true" className="alert-icon">!</span>
                {apiError}
              </div>
            )}

            <button
              className="submit-button"
              disabled={isSubmitting}
              type="submit"
            >
              {isSubmitting
                ? 'Please wait…'
                : isSignup
                  ? 'Create account'
                  : 'Sign in'}
              {!isSubmitting && (
                <svg aria-hidden="true" viewBox="0 0 20 20">
                  <path d="M4 10h12m-5-5 5 5-5 5" />
                </svg>
              )}
            </button>
          </form>

          <p className="switch-auth">
            {isSignup ? 'Already have an account?' : 'New to papertrail?'}{' '}
            <Link to={isSignup ? '/login' : '/signup'}>
              {isSignup ? 'Sign in' : 'Create an account'}
            </Link>
          </p>

          <p className="terms">
            By continuing, you agree to keep your notes yours.
          </p>
        </div>
      </section>
    </main>
  )
}

export default AuthPage
