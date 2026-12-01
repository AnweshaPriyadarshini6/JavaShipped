
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import DrinkCard from './DrinkCard'
import './App.css'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

function App() {
  const [drinks, setDrinks] = useState([])
  const [loadingDrinks, setLoadingDrinks] = useState(true)
  const [drinksError, setDrinksError] = useState('')
  const [selectedDrink, setSelectedDrink] = useState(null)
  const [orderConfirmation, setOrderConfirmation] = useState(null)
  const [orderError, setOrderError] = useState('')
  const [cancellingOrder, setCancellingOrder] = useState(false)
  const [cancelMessage, setCancelMessage] = useState('')
  const [placingOrder, setPlacingOrder] = useState(false)

  const [customer, setCustomer] = useState({
    name: '',
    mobile: '',
    size: 'Medium',
    quantity: 1,
    address: '',
  })

  useEffect(() => {
    async function fetchDrinks() {
      try {
        const response = await fetch(`${API_URL}/drinks`)

        if (!response.ok) {
          throw new Error('Failed to fetch drinks')
        }

        const data = await response.json()
        setDrinks(data)
      } catch (error) {
        console.error('Error fetching drinks:', error)
        setDrinksError('Could not load drinks. Please try again.')
      } finally {
        setLoadingDrinks(false)
      }
    }

    fetchDrinks()
  }, [])

  const totalAmount = selectedDrink
    ? selectedDrink.price * Number(customer.quantity)
    : 0

  function handleCustomerChange(event) {
    const { name, value } = event.target

    setCustomer((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  async function handlePlaceOrder(event) {
    event.preventDefault()

    if (!selectedDrink || placingOrder) return

    setOrderError('')
    setPlacingOrder(true)

    try {
      const response = await fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          customerName: customer.name,
          mobile: customer.mobile,
          drinkId: selectedDrink._id,
          size: customer.size,
          quantity: Number(customer.quantity),
          address: customer.address,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not place your order.')
      }

      const savedOrder = data.order || data

      setOrderConfirmation({
        orderId: savedOrder.orderId || savedOrder._id,
        customerName: customer.name,
        mobile: customer.mobile,
        address: customer.address,
        size: customer.size,
        quantity: Number(customer.quantity),
        drink: selectedDrink.name,
        total:
          savedOrder.total ??
          savedOrder.totalAmount ??
          totalAmount,
        status: savedOrder.status || 'Received',
      })

      setSelectedDrink(null)

      setCustomer({
        name: '',
        mobile: '',
        size: 'Medium',
        quantity: 1,
        address: '',
      })

      const drinksResponse = await fetch(`${API_URL}/drinks`)

      if (drinksResponse.ok) {
        const updatedDrinks = await drinksResponse.json()
        setDrinks(updatedDrinks)
      }

      document
        .getElementById('order-form')
        ?.scrollIntoView({ behavior: 'smooth' })
    } catch (error) {
      console.error('Error placing order:', error)
      setOrderError(error.message || 'Could not place your order.')
    } finally {
      setPlacingOrder(false)
    }
  }

  async function handleCancelOrder() {
    if (!orderConfirmation || cancellingOrder) return

    const confirmed = window.confirm(
      'Are you sure you want to cancel this order?'
    )

    if (!confirmed) return

    setCancellingOrder(true)
    setCancelMessage('')

    try {
      const response = await fetch(
        `${API_URL}/orders/${orderConfirmation.orderId}`,
        { method: 'DELETE' }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not cancel the order.')
      }

      setCancelMessage(data.message)
      setOrderConfirmation(null)

      const drinksResponse = await fetch(`${API_URL}/drinks`)

      if (drinksResponse.ok) {
        setDrinks(await drinksResponse.json())
      }
    } catch (error) {
      setCancelMessage(error.message || 'Could not cancel the order.')
    } finally {
      setCancellingOrder(false)
    }
  }

  function handleStartOrder(drink) {
    setSelectedDrink(drink)
    setOrderConfirmation(null)
    setOrderError('')

    setCustomer({
      name: '',
      mobile: '',
      size: 'Medium',
      quantity: 1,
      address: '',
    })

    setTimeout(() => {
      document
        .getElementById('order-form')
        ?.scrollIntoView({ behavior: 'smooth' })
    }, 0)
  }

  return (
    <main className="site">
      <div className="announcement">
        BREWED AFTER DARK · SERVED WITH A LITTLE MAGIC
      </div>

      <header className="navbar">
        <a href="#home" className="brand">
          <span className="brand-mark">J</span>
          <span>
            <strong>JAVASHIPPED</strong>
            <small>THE ART OF THE DARK BREW</small>
          </span>
        </a>

        <nav>
          <a href="#home">Home</a>
          <a href="#story">Our Story</a>
          <a href="#menu">The Menu</a>
        </nav>

        <a href="#menu" className="nav-button">
          EXPLORE BREWS <span>↗</span>
        </a>
      </header>

      {/* HERO SECTION */}
      <section className="hero" id="home">
        <div className="hero-background"></div>

        <div className="hero-content">
          <h1>JavaShipped</h1>

          <p className="hero-tagline">
            More Than Coffee. A Story Delivered.
          </p>

          <p className="hero-description">
            At JavaShipped, we brew more than just coffee —
            <br className="desktop-break" />
            we deliver moments of comfort, inspiration and connection
            <br className="desktop-break" />
            right to your door.
          </p>

          <div className="hero-actions">
            <a href="#menu" className="primary-button">
              Explore Our Drinks <span>→</span>
            </a>
          </div>
        </div>

        <div className="hero-art">
          <img
            src="/images/images/coffee-style.png.jpeg"
            alt="A freshly brewed cup of coffee"
          />
        </div>
      </section>

      <section className="home-feature-links">
        <a href="#menu" className="home-feature-card">
          <span className="home-feature-icon">♙</span>
          <span>
            <strong>Our Drinks</strong>
            <small>Discover a curated menu of handcrafted coffees.</small>
          </span>
        </a>

        <Link to="/tracking" className="home-feature-card">
          <span className="home-feature-icon">♧</span>
          <span>
            <strong>Track Your Order</strong>
            <small>Stay updated from brew to delivery.</small>
          </span>
        </Link>

        <Link to="/analytics" className="home-feature-card">
          <span className="home-feature-icon">♜</span>
          <span>
            <strong>Live Analytics</strong>
            <small>See what's brewing in real time.</small>
          </span>
        </Link>

        <Link to="/kitchen" className="home-feature-card">
          <span className="home-feature-icon">☕</span>
          <span>
            <strong>Kitchen Dashboard</strong>
            <small>Manage orders and update their status.</small>
          </span>
        </Link>
      </section>

      {/* MARQUEE */}
      <section className="marquee">
        <span>ESPRESSO & SOUL</span>
        <span>✦</span>
        <span>AFTER-DARK INDULGENCE</span>
        <span>✦</span>
        <span>CRAFTED WITH MYSTERY</span>
        <span>✦</span>
        <span>ESPRESSO & SOUL</span>
      </section>

      {/* OUR STORY */}
      <section className="story" id="story">
        <div className="story-symbol">❦</div>

        <p className="eyebrow">OUR LITTLE OBSESSION</p>

        <h2>
          Not just a cup.
          <br />
          <em>A whole atmosphere.</em>
        </h2>

        <div className="story-copy">
          <p>
            At JavaShipped, coffee is more than a daily ritual.
            It's a moment to slow down, breathe, and savour the
            little things that make an ordinary day extraordinary.
          </p>

          <p>
            Inspired by old-world elegance, candlelit evenings,
            and the quiet magic of midnight, we bring together
            carefully crafted brews and an atmosphere that feels
            like stepping into another time.
          </p>

          <p>
            From rich, velvety mochas to delicate lattes and bold
            espresso, every cup is made to turn a simple coffee
            break into something worth remembering.
          </p>

          <p>
            Whether you're chasing inspiration, finding comfort
            after a long day, or simply staying for one more cup,
            there's always a place for you here.
          </p>

          <p className="story-signature">
            Your story. Your ritual. Your cup.
          </p>
        </div>
      </section>

      {/* DRINKS MENU */}
      <section className="menu-section" id="menu">
        <div className="section-heading">
          <div>
            <p className="eyebrow">THE ALCHEMY OF COFFEE</p>
            <h2>
              The <em>Dark</em> Menu
            </h2>
          </div>

          <p className="menu-intro">
            Eight signature creations. One very good reason to stay
            a little longer.
          </p>
        </div>

        {loadingDrinks ? (
          <p className="menu-intro">
            Loading our signature brews...
          </p>
        ) : drinksError ? (
          <p className="menu-intro">{drinksError}</p>
        ) : (
          <div className="drink-grid">
            {drinks.map((drink, index) => (
              <DrinkCard
                key={drink._id}
                drink={drink}
                index={index}
                onOrder={handleStartOrder}
              />
            ))}
          </div>
        )}
      </section>

      {/* ORDER FORM */}
      <section className="order-section" id="order-form">
        <div className="section-heading">
          <div>
            <p className="eyebrow">YOUR NEXT COFFEE RITUAL</p>
            <h2>
              Place Your <em>Order</em>
            </h2>
          </div>
        </div>

        {orderConfirmation ? (
          <div className="order-confirmation">
            <p className="eyebrow">YOUR ORDER IS CONFIRMED</p>
            <h3>Consider it brewing.</h3>

            <p>
              Order ID: <strong>{orderConfirmation.orderId}</strong>
            </p>
            <p>Customer: {orderConfirmation.customerName}</p>
            <p>Drink: {orderConfirmation.drink}</p>
            <p>Size: {orderConfirmation.size}</p>
            <p>Quantity: {orderConfirmation.quantity}</p>
            <p>Total: ₹{orderConfirmation.total}</p>

            <p>
              Status: <strong>{orderConfirmation.status}</strong>
            </p>

            <button
              type="button"
              className="primary-button"
              onClick={handleCancelOrder}
              disabled={cancellingOrder}
            >
              {cancellingOrder ? 'CANCELLING...' : 'CANCEL ORDER'}
            </button>

            {cancelMessage && (
              <p role="status" className="menu-intro">
                {cancelMessage}
              </p>
            )}

            <button
              type="button"
              className="primary-button"
              onClick={() => setOrderConfirmation(null)}
            >
              CLOSE
            </button>
          </div>
        ) : selectedDrink ? (
          <form
            className="order-form"
            onSubmit={handlePlaceOrder}
          >
            <div className="form-field">
              <label htmlFor="customer-name">
                Customer Name
              </label>
              <input
                id="customer-name"
                name="name"
                type="text"
                value={customer.name}
                onChange={handleCustomerChange}
                placeholder="Enter your full name"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="customer-mobile">
                Mobile Number
              </label>
              <input
                id="customer-mobile"
                name="mobile"
                type="tel"
                value={customer.mobile}
                onChange={handleCustomerChange}
                placeholder="10-digit mobile number"
                pattern="[0-9]{10}"
                maxLength={10}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="drink-choice">
                Choose Your Drink
              </label>
              <select
                id="drink-choice"
                value={selectedDrink._id}
                onChange={(event) => {
                  const drink = drinks.find(
                    (item) => item._id === event.target.value
                  )

                  if (drink) setSelectedDrink(drink)
                }}
              >
                {drinks.map((drink) => (
                  <option key={drink._id} value={drink._id}>
                    {drink.name} — ₹{drink.price}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="drink-size">Size</label>
              <select
                id="drink-size"
                name="size"
                value={customer.size}
                onChange={handleCustomerChange}
              >
                <option value="Small">Small</option>
                <option value="Medium">Medium</option>
                <option value="Large">Large</option>
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="drink-quantity">
                Quantity
              </label>
              <input
                id="drink-quantity"
                name="quantity"
                type="number"
                min="1"
                max="99"
                value={customer.quantity}
                onChange={handleCustomerChange}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="delivery-address">
                Delivery Address
              </label>
              <textarea
                id="delivery-address"
                name="address"
                value={customer.address}
                onChange={handleCustomerChange}
                placeholder="Enter your complete delivery address"
                rows="3"
                required
              />
            </div>

            <div className="order-total">
              <span>Total Amount</span>
              <strong>₹{totalAmount}</strong>
            </div>

            {orderError && (
              <p role="alert" className="menu-intro">
                {orderError}
              </p>
            )}

            <button
              type="submit"
              className="primary-button"
              disabled={placingOrder}
            >
              {placingOrder ? 'PLACING ORDER...' : 'PLACE ORDER'}
              {' '}<span>→</span>
            </button>
          </form>
        ) : (
          <p className="menu-intro">
            Select ORDER NOW on any drink to begin your order.
          </p>
        )}
      </section>

      {/* CLOSING SECTION */}
      <section className="closing">
        <span className="closing-symbol">☾</span>
        <p className="eyebrow">YOUR NEXT OBSESSION AWAITS</p>

        <h2>
          Stay for
          <br />
          <em>one more cup.</em>
        </h2>

        <a href="#menu" className="primary-button">
          FIND YOUR FAVOURITE <span>→</span>
        </a>
      </section>

      {/* FOOTER */}
      <footer className="footer">
        <a href="#home" className="footer-brand">
          JAVASHIPPED
        </a>

        <p>
          AN ODE TO COFFEE, CRAFT & THE BEAUTY OF DARKNESS.
        </p>

        <span>© 2026 JAVASHIPPED</span>
      </footer>
    </main>
  )
}

export default App
