
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './Analytics.css'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

function handleLogout() {
  sessionStorage.removeItem('token')
  sessionStorage.removeItem('staff')
  window.location.href = '/login'
}

function Analytics() {
  const [orders, setOrders] = useState([])
  const [drinks, setDrinks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [lastUpdated, setLastUpdated] = useState('')

  const fetchAnalytics = useCallback(async () => {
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
        throw new Error('Could not load analytics data.')
      }

      const [ordersData, drinksData] = await Promise.all([
        ordersResponse.json(),
        drinksResponse.json(),
      ])

      setOrders(ordersData)
      setDrinks(drinksData)
      setLastUpdated(new Date().toLocaleTimeString())
      setError('')
    } catch (err) {
      setError(err.message || 'Could not connect to the server.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchAnalytics()

    const interval = setInterval(fetchAnalytics, 5000)

    return () => clearInterval(interval)
  }, [fetchAnalytics])

  const totalOrders = orders.length

  const totalItems = orders.reduce(
    (sum, order) => sum + Number(order.quantity || 1),
    0
  )

  const totalSales = orders.reduce(
    (sum, order) =>
      sum + Number(order.total ?? order.totalAmount ?? 0),
    0
  )

  const drinkStats = drinks.map((drink) => {
    const matchingOrders = orders.filter(
      (order) =>
        String(order.drinkId) === String(drink._id) ||
        order.drink === drink.name
    )

    const orderCount = matchingOrders.reduce(
      (sum, order) => sum + Number(order.quantity || 1),
      0
    )

    const sales = matchingOrders.reduce(
      (sum, order) =>
        sum + Number(order.total ?? order.totalAmount ?? 0),
      0
    )

    const percentage =
      totalItems === 0
        ? 0
        : (orderCount / totalItems) * 100

    return {
      ...drink,
      orderCount,
      sales,
      percentage,
    }
  })

  return (
    <main className="analytics-page">
      <header className="analytics-header">
        <Link to="/" className="analytics-brand">
          JAVASHIPPED
          <span>THE MIDNIGHT LEDGER</span>
        </Link>

        <nav className="analytics-nav">
          <Link to="/">HOME</Link>
          <Link to="/tracking">TRACK ORDER</Link>
          <Link to="/kitchen">KITCHEN</Link>
          <button type="button" onClick={handleLogout}>
            LOG OUT
          </button>
        </nav>
      </header>

      <section className="analytics-intro">
        <p className="analytics-eyebrow">✦ THE NUMBERS BEHIND THE MAGIC ✦</p>

        <h1>
          Live <em>Analytics</em>
        </h1>

        <p>
          A closer look at every brew, every order, and every rupee earned
          after dark.
        </p>

        <span className="analytics-live">
          <span className="analytics-live-dot" />
          LIVE DATA · REFRESHES EVERY 5 SECONDS
        </span>
      </section>

      {error && (
        <p className="analytics-error" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p className="analytics-empty">Opening the midnight ledger...</p>
      ) : (
        <>
          <section className="analytics-summary">
            <article className="analytics-summary-card">
              <span className="analytics-card-icon">✦</span>
              <p>TOTAL ORDERS</p>
              <h2>{totalOrders}</h2>
              <span>All recorded orders</span>
            </article>

            <article className="analytics-summary-card">
              <span className="analytics-card-icon">₹</span>
              <p>TOTAL SALES</p>
              <h2>₹{totalSales.toLocaleString('en-IN')}</h2>
              <span>Revenue from all orders</span>
            </article>

            <article className="analytics-summary-card">
              <span className="analytics-card-icon">☕</span>
              <p>DRINK VARIETIES</p>
              <h2>{drinks.length}</h2>
              <span>On the JavaShipped menu</span>
            </article>
          </section>

          <section className="analytics-menu-section">
            <div className="analytics-section-heading">
              <div>
                <p className="analytics-eyebrow">THE CUSTOMER'S CHOICE</p>
                <h2>Drink <em>Performance</em></h2>
              </div>

              <span>{drinks.length} DRINKS</span>
            </div>

            {drinkStats.length === 0 ? (
              <p className="analytics-empty">
                No drinks found in the menu.
              </p>
            ) : (
              <div className="analytics-drink-grid">
                {drinkStats.map((drink) => (
                  <article className="analytics-drink-card" key={drink._id}>
                    {drink.image && (
                      <img
                        src={`/images/images/${drink.image}`}
                        alt={drink.name}
                        onError={(event) => {
                          event.currentTarget.style.display = 'none'
                        }}
                      />
                    )}

                    <div className="analytics-drink-content">
                      <h3>{drink.name}</h3>

                      <div className="analytics-stat-row">
                        <span>Orders</span>
                        <strong>{drink.orderCount}</strong>
                      </div>

                      <div className="analytics-stat-row">
                        <span>Sales</span>
                        <strong>
                          ₹{drink.sales.toLocaleString('en-IN')}
                        </strong>
                      </div>

                      <div className="analytics-stat-row">
                        <span>Share of orders</span>
                        <strong>{drink.percentage.toFixed(1)}%</strong>
                      </div>

                      <div
                        className="analytics-progress-track"
                        role="progressbar"
                        aria-label={`${drink.name} share of orders`}
                        aria-valuenow={Number(drink.percentage.toFixed(1))}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <div
                          className="analytics-progress-fill"
                          style={{ width: `${drink.percentage}%` }}
                        />
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="analytics-table-section">
            <p className="analytics-eyebrow">THE FULL LEDGER</p>
            <h2>Sales <em>Breakdown</em></h2>

            <div className="analytics-table-wrap">
              <table className="analytics-table">
                <thead>
                  <tr>
                    <th>Drink</th>
                    <th>Order Count</th>
                    <th>Sales</th>
                    <th>Order Share</th>
                  </tr>
                </thead>

                <tbody>
                  {drinkStats.map((drink) => (
                    <tr key={drink._id}>
                      <td>{drink.name}</td>
                      <td>{drink.orderCount}</td>
                      <td>₹{drink.sales.toLocaleString('en-IN')}</td>
                      <td>{drink.percentage.toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>

                <tfoot>
                  <tr>
                    <th>Total</th>
                    <th>{totalItems}</th>
                    <th>₹{totalSales.toLocaleString('en-IN')}</th>
                    <th>{totalItems === 0 ? '0.0%' : '100.0%'}</th>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          {lastUpdated && (
            <p className="analytics-updated">
              Last updated: {lastUpdated}
            </p>
          )}
        </>
      )}

      <footer className="analytics-footer">
        JAVASHIPPED · BREWED AFTER DARK
      </footer>
    </main>
  )
}

export default Analytics
