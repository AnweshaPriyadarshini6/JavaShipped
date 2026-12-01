
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './Kitchen.css'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

function handleLogout() {
  sessionStorage.removeItem('token')
  sessionStorage.removeItem('staff')
  window.location.href = '/login'
}

function Kitchen() {
  const [orders, setOrders] = useState([])
  const [drinks, setDrinks] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [updatingOrder, setUpdatingOrder] = useState('')
  const [message, setMessage] = useState('')

  const fetchOrders = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true)

    try {
      const [ordersResponse, drinksResponse] = await Promise.all([
        fetch(`${API_URL}/kitchen/orders`, {
          headers: {
            Authorization: `Bearer ${sessionStorage.getItem('token')}`,
          },
        }),
        fetch(`${API_URL}/drinks`),
      ])

      if (!ordersResponse.ok || !drinksResponse.ok) {
        throw new Error('Could not refresh kitchen data.')
      }

      const [ordersData, drinksData] = await Promise.all([
        ordersResponse.json(),
        drinksResponse.json(),
      ])

      setOrders(ordersData)
      setDrinks(drinksData)
      setError('')

      if (manual) setMessage('Orders refreshed successfully.')
    } catch (err) {
      setError(err.message || 'Could not connect to the server.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    fetchOrders()

    const interval = setInterval(() => {
      fetchOrders()
    }, 5000)

    return () => clearInterval(interval)
  }, [fetchOrders])

  async function updateStatus(orderId, status) {
    setUpdatingOrder(orderId)
    setMessage('')
    setError('')

    try {
      const response = await fetch(
        `${API_URL}/orders/${encodeURIComponent(orderId)}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sessionStorage.getItem('token')}`,
          },
          body: JSON.stringify({ status }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not update status.')
      }

      setMessage(`Order ${orderId} updated to ${status}.`)
      await fetchOrders()
    } catch (err) {
      setError(err.message || 'Could not update order status.')
    } finally {
      setUpdatingOrder('')
    }
  }

  function getDrinkImage(order) {
    const drink = drinks.find(
      (item) =>
        item._id === String(order.drinkId) ||
        item.name === order.drink
    )

    return drink?.image
      ? `/images/images/${drink.image}`
      : null
  }

  return (
    <main className="kitchen-page">
      <header className="kitchen-header">
        <Link to="/" className="kitchen-brand">
          JAVASHIPPED
          <span>THE MIDNIGHT KITCHEN</span>
        </Link>

        <Link to="/" className="kitchen-home-link">
          ← BACK TO HOME
        </Link>

        <button
          type="button"
          className="kitchen-home-link"
          onClick={handleLogout}
        >
          LOG OUT ↗
        </button>
      </header>

      <section className="kitchen-intro">
        <p className="kitchen-eyebrow">✦ STAFF ACCESS ✦</p>

        <h1>
          The <em>Kitchen</em>
        </h1>

        <p>
          Every order has a story. Let's make sure each one is
          beautifully brewed.
        </p>

        <button
          className="kitchen-refresh"
          type="button"
          disabled={refreshing}
          onClick={() => fetchOrders(true)}
        >
          {refreshing ? 'REFRESHING...' : '↻ REFRESH ORDERS'}
        </button>
      </section>

      {message && (
        <p className="kitchen-message" role="status">
          {message}
        </p>
      )}

      {error && (
        <p className="kitchen-error" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p className="kitchen-empty">Loading orders...</p>
      ) : orders.length === 0 ? (
        <p className="kitchen-empty">
          No orders yet. The kitchen is waiting.
        </p>
      ) : (
        <section className="kitchen-orders">
          {orders.map((order) => {
            const nextStatus = {
              Received: 'Being Prepared',
              'Being Prepared': 'Delivered',
            }[order.status]

            const image = getDrinkImage(order)

            return (
              <article className="kitchen-order-card" key={order._id}>
                <div className="kitchen-order-top">
                  <div>
                    <p className="kitchen-eyebrow">ORDER</p>
                    <h2>{order.orderId}</h2>
                  </div>

                  <span
                    className={`kitchen-status kitchen-status-${order.status
                      .toLowerCase()
                      .replaceAll(' ', '-')}`}
                  >
                    {order.status}
                  </span>
                </div>

                {image && (
                  <img
                    className="kitchen-drink-image"
                    src={image}
                    alt={order.drink}
                    onError={(event) => {
                      event.currentTarget.style.display = 'none'
                    }}
                  />
                )}

                <div className="kitchen-order-details">
                  <p><strong>Customer:</strong> {order.customerName}</p>
                  <p><strong>Drink:</strong> {order.drink}</p>
                  <p><strong>Size:</strong> {order.size}</p>
                  <p><strong>Quantity:</strong> {order.quantity}</p>
                  <p><strong>Total:</strong> ₹{order.total}</p>
                  <p><strong>Address:</strong> {order.address}</p>
                </div>

                {nextStatus ? (
                  <button
                    className="kitchen-status-button"
                    type="button"
                    disabled={updatingOrder === order.orderId}
                    onClick={() =>
                      updateStatus(order.orderId, nextStatus)
                    }
                  >
                    {updatingOrder === order.orderId
                      ? 'UPDATING...'
                      : `MARK AS ${nextStatus.toUpperCase()}`}
                  </button>
                ) : (
                  <p className="kitchen-complete">
                    ✦ Order completed
                  </p>
                )}
              </article>
            )
          })}
        </section>
      )}

      <footer className="kitchen-footer">
        JAVASHIPPED · BREWED AFTER DARK
      </footer>
    </main>
  )
}

export default Kitchen
