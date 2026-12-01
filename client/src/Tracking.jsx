
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './Tracking.css'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

function Tracking() {
  const [orderId, setOrderId] = useState('')
  const [searchedId, setSearchedId] = useState('')
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [lastUpdated, setLastUpdated] = useState('')
  const [cancelling, setCancelling] = useState(false)
  const [cancelMessage, setCancelMessage] = useState('')

  async function handleCancelOrder() {
    const confirmed = window.confirm(
      'Are you sure you want to cancel this order?'
    )

    if (!confirmed || !order) return

    setCancelling(true)
    setCancelMessage('')

    try {
      const response = await fetch(
        `${API_URL}/orders/${encodeURIComponent(order.orderId)}`,
        { method: 'DELETE' }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not cancel the order.')
      }

      setOrder(data.order || { ...order, status: 'Cancelled' })
      setCancelMessage('Your order has been cancelled successfully!')
    } catch (err) {
      setCancelMessage(err.message || 'Could not cancel the order.')
    } finally {
      setCancelling(false)
    }
  }

  useEffect(() => {
    if (!searchedId) return

    let active = true

    async function fetchOrder() {
      try {
        const response = await fetch(`${API_URL}/orders`)
        const orders = await response.json()

        if (!response.ok) {
          throw new Error('Could not retrieve order information.')
        }

        const foundOrder = orders.find(
          (item) =>
            item.orderId?.toLowerCase() === searchedId.toLowerCase()
        )

        if (!active) return

        if (!foundOrder) {
          setOrder(null)
          setError('Order not found. Please check your order ID.')
        } else {
          setOrder(foundOrder)
          setError('')
          setLastUpdated(new Date().toLocaleTimeString())
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Could not connect to the server.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    setLoading(true)
    fetchOrder()

    const interval = setInterval(fetchOrder, 5000)

    return () => {
      active = false
      clearInterval(interval)
    }
  }, [searchedId])

  function handleSearch(event) {
    event.preventDefault()

    const value = orderId.trim()

    if (!value) {
      setError('Please enter your order ID.')
      return
    }

    setOrder(null)
    setError('')
    setCancelMessage('')
    setSearchedId(value)
  }

  return (
    <main className="tracking-page">
      <header className="tracking-header">
        <Link to="/" className="tracking-brand">
          JAVASHIPPED
          <span>THE MIDNIGHT EDITION</span>
        </Link>

        <Link to="/" className="tracking-home-link">
          ← BACK TO HOME
        </Link>
      </header>

      <section className="tracking-content">
        <p className="tracking-eyebrow">✦ EVERY CUP HAS A JOURNEY ✦</p>

        <h1>
          Track Your <em>Order</em>
        </h1>

        <p className="tracking-description">
          Your coffee ritual is underway. Enter your order ID to
          discover where your brew is in its journey.
        </p>

        <form className="tracking-form" onSubmit={handleSearch}>
          <label htmlFor="tracking-order-id">Your Order ID</label>

          <input
            id="tracking-order-id"
            type="text"
            value={orderId}
            onChange={(event) => setOrderId(event.target.value)}
            placeholder="e.g. JS522202201"
            required
          />

          <button type="submit" className="tracking-button">
            TRACK MY ORDER ↗
          </button>
        </form>

        {loading && !order && (
          <p className="tracking-message">Finding your order...</p>
        )}

        {error && (
          <p className="tracking-error" role="alert">
            {error}
          </p>
        )}

        {order && (
          <article className="tracking-result">
            <p className="tracking-eyebrow">YOUR BREW, YOUR JOURNEY</p>

            <h2>{order.drink}</h2>

            <p>
              Order ID: <strong>{order.orderId}</strong>
            </p>

            <p>Customer: {order.customerName}</p>
            <p>Size: {order.size}</p>
            <p>Quantity: {order.quantity}</p>
            <p>Total: ₹{order.total}</p>

            <div className="tracking-status">
              <span>Current Status</span>
              <strong>{order.status}</strong>
            </div>

            {order.status === 'Received' && (
              <button
                type="button"
                className="tracking-button"
                onClick={handleCancelOrder}
                disabled={cancelling}
              >
                {cancelling ? 'CANCELLING...' : 'CANCEL ORDER'}
              </button>
            )}

            {cancelMessage && (
              <p
                className={
                  order.status === 'Cancelled'
                    ? 'tracking-message'
                    : 'tracking-error'
                }
                role="status"
              >
                {cancelMessage}
              </p>
            )}

            <div className="tracking-progress">
              {['Received', 'Being Prepared', 'Delivered'].map(
                (status, index) => {
                  const statuses = [
                    'Received',
                    'Being Prepared',
                    'Delivered',
                  ]

                  const currentIndex = statuses.indexOf(order.status)
                  const completed =
                    currentIndex >= index && currentIndex !== -1

                  return (
                    <div
                      className={`tracking-step ${
                        completed ? 'completed' : ''
                      }`}
                      key={status}
                    >
                      <span className="tracking-step-marker">
                        {completed ? '✓' : index + 1}
                      </span>
                      <span>{status}</span>
                    </div>
                  )
                }
              )}
            </div>

            {lastUpdated && (
              <p className="tracking-updated">
                Last updated: {lastUpdated}
              </p>
            )}
          </article>
        )}
      </section>

      <footer className="tracking-footer">
        JAVASHIPPED · BREWED AFTER DARK
      </footer>
    </main>
  )
}

export default Tracking
