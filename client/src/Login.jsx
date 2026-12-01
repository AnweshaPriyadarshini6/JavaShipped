
import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import './Login.css'

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const navigate = useNavigate()
  const location = useLocation()

  async function handleLogin(event) {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/auth/login`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ email, password }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Login failed.')
      }

      sessionStorage.setItem('token', data.token)
      sessionStorage.setItem('staff', JSON.stringify(data.staff))

      const destination = location.state?.from?.pathname || '/kitchen'
      navigate(destination, { replace: true })
    } catch (err) {
      setError(err.message || 'Could not connect to server.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-page">
      <div className="login-card">
        <Link to="/" className="login-brand">
          JAVASHIPPED
          <span>THE MIDNIGHT KITCHEN</span>
        </Link>

        <p className="login-eyebrow">✦ STAFF ACCESS ✦</p>

        <h1>
          Welcome <em>Back</em>
        </h1>

        <p className="login-description">
          Sign in to enter the midnight kitchen.
        </p>

        <form onSubmit={handleLogin}>
          <label htmlFor="staff-email">Email Address</label>
          <input
            id="staff-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email"
            required
          />

          <label htmlFor="staff-password">Password</label>
          <input
            id="staff-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            required
          />

          {error && <p className="login-error">{error}</p>}

          <button type="submit" disabled={loading}>
            {loading ? 'SIGNING IN...' : 'ENTER THE KITCHEN →'}
          </button>
        </form>

        <Link to="/" className="login-back">
          ← BACK TO HOME
        </Link>
      </div>
    </main>
  )
}

export default Login
