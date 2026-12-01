const express = require('express')
const mongoose = require('mongoose')
const cors = require('cors')
require('dotenv').config({
  path: require('path').resolve(__dirname, '../.env'),
})

const app = express()

app.use(cors({
  origin: 'https://java-shipped.vercel.app'
}))
app.use(express.json())
const authRoutes = require('./routes/authRoutes')
const authMiddleware = require('./middleware/authMiddleware')

app.use('/api/auth', authRoutes)

const PORT = process.env.PORT || 5000
const MONGO_URI =
  process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/coffeeDB'

const getCollection = (name) =>
  mongoose.connection.collection(name)

// Home route
app.get('/', (req, res) => {
  res.json({ message: 'JavaShipped backend is running!' })
})

// Fetch all drinks
app.get('/api/drinks', async (req, res) => {
  try {
    const drinks = await getCollection('drinks')
      .find({})
      .toArray()

    res.json(drinks)
  } catch (error) {
    console.error('Error fetching drinks:', error.message)
    res.status(500).json({
      message: 'Could not fetch drinks.',
    })
  }
})

// Fetch all orders
// Fetch orders by customer mobile number
app.get('/api/orders/customer/:mobile', async (req, res) => {
  try {
    const { mobile } = req.params

    if (!/^[0-9]{10}$/.test(mobile)) {
      return res.status(400).json({
        message: 'Invalid mobile number.',
      })
    }

    const orders = await getCollection('orders')
      .find({ mobile })
      .sort({ createdAt: -1 })
      .toArray()

    res.json(orders)
  } catch (error) {
    console.error('Error fetching customer orders:', error.message)
    res.status(500).json({
      message: 'Could not fetch customer orders.',
    })
  }
})

// Protected Kitchen orders API
app.get('/api/kitchen/orders', authMiddleware, async (req, res) => {
  try {
    const orders = await getCollection('orders')
      .find({})
      .sort({ createdAt: -1 })
      .toArray()

    res.json(orders)
  } catch (error) {
    console.error('Error fetching kitchen orders:', error.message)
    res.status(500).json({
      message: 'Could not fetch kitchen orders.',
    })
  }
})

app.get('/api/orders', async (req, res) => {
  try {
    const orders = await getCollection('orders')
      .find({})
      .sort({ createdAt: -1 })
      .toArray()

    res.json(orders)
  } catch (error) {
    console.error('Error fetching orders:', error.message)
    res.status(500).json({
      message: 'Could not fetch orders.',
    })
  }
})

// Place an order without MongoDB transactions.
// Stock is reserved atomically to prevent overselling.
app.post('/api/orders', async (req, res) => {
  console.log('NEW ORDER ROUTE HIT - UPDATED SERVER');
  let stockReserved = false
  let drinkId
  let quantity

  try {
    const {
  customerName,
  mobile,
  address,
  drinkId: requestedDrinkId,
  size,
  quantity: requestedQuantity,
} = req.body
    if (!/^\d{10}$/.test(String(mobile))) {
  return res.status(400).json({
    message: 'Mobile number must be exactly 10 digits.',
  })
}

    if (
      !customerName?.trim() ||
      !mobile ||
      !requestedDrinkId ||
      !size ||
      !address?.trim()
    ) {
      return res.status(400).json({
        message: 'Please provide all required order details.',
      })
    }

    quantity = Number(requestedQuantity)

    if (!Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({
        message: 'Quantity must be a positive whole number.',
      })
    }

    if (!['Small', 'Medium', 'Large'].includes(size)) {
      return res.status(400).json({
        message: 'Please select a valid drink size.',
      })
    }

    if (!mongoose.Types.ObjectId.isValid(requestedDrinkId)) {
      return res.status(400).json({
        message: 'Invalid drink selected.',
      })
    }

    drinkId = new mongoose.Types.ObjectId(requestedDrinkId)

    const drinks = getCollection('drinks')
    const customers = getCollection('customers')
    const orders = getCollection('orders')

    // Reserve stock only if enough is available.
    const stockResult = await drinks.updateOne(
      {
        _id: drinkId,
        stock: { $gte: quantity },
      },
      {
        $inc: { stock: -quantity },
      }
    )

    if (stockResult.modifiedCount !== 1) {
      const drink = await drinks.findOne({ _id: drinkId })

      if (!drink) {
        return res.status(404).json({
          message: 'The selected drink was not found.',
        })
      }

      return res.status(409).json({
        message:
          drink.stock <= 0
            ? 'Out of stock.'
            : `Only ${drink.stock} unit(s) are available.`,
      })
    }

    stockReserved = true

    const drink = await drinks.findOne({ _id: drinkId })

    if (!drink) {
      throw new Error('Could not retrieve the selected drink.')
    }

    // Find the customer by mobile number or create a new customer.
    await customers.updateOne(
      { mobile },
      {
        $set: {
          name: customerName.trim(),
          address: address.trim(),
        },
        $setOnInsert: {
          mobile,
          createdAt: new Date(),
        },
      },
      { upsert: true }
    )

    const customer = await customers.findOne({ mobile })

    if (!customer) {
      throw new Error('Could not save customer details.')
    }

    const total = drink.price * quantity
    const orderId =
      'JS' + Date.now().toString().slice(-8) +
      Math.floor(Math.random() * 10)

    const order = {
      orderId,
      customerId: customer._id,
      customerName: customerName.trim(),
      mobile,
      address: address.trim(),
      drinkId: drink._id,
      drink: drink.name,
      size,
      quantity,
      price: drink.price,
      total,
      status: 'Received',
      createdAt: new Date(),
    }

    const result = await orders.insertOne(order)

    stockReserved = false

    res.status(201).json({
      message: 'Order placed successfully!',
      order: {
        ...order,
        _id: result.insertedId,
      },
    })
  } catch (error) {
    console.error('Error placing order:', error)

    // Restore reserved stock if saving the order failed.
    if (stockReserved && drinkId && quantity) {
      try {
        await getCollection('drinks').updateOne(
          { _id: drinkId },
          { $inc: { stock: quantity } }
        )
      } catch (restoreError) {
        console.error(
          'IMPORTANT: Could not restore drink stock:',
          restoreError.message
        )
      }
    }

    res.status(500).json({
      message: 'Could not place your order. Please try again.',
    })
  }
})

 // Cancel an order and restore stock
app.delete('/api/orders/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params

    const orders = getCollection('orders')
    const drinks = getCollection('drinks')

    // Find the order
    const order = await orders.findOne({ orderId })

    if (!order) {
      return res.status(404).json({
        message: 'Order not found.',
      })
    }

    // Only Received orders can be cancelled
    if (order.status !== 'Received') {
      return res.status(400).json({
        message: 'Only Received orders can be cancelled.',
      })
    }

    // Delete only if the order is still Received
    const deleteResult = await orders.deleteOne({
      _id: order._id,
      status: 'Received',
    })

    if (deleteResult.deletedCount !== 1) {
      return res.status(409).json({
        message: 'Order status changed. Please refresh and try again.',
      })
    }

    // Restore the drink stock
    const stockResult = await drinks.updateOne(
      { _id: order.drinkId },
      { $inc: { stock: order.quantity } }
    )

    if (stockResult.modifiedCount !== 1) {
      console.error(
        'IMPORTANT: Order was deleted, but stock restoration failed.',
        order.orderId
      )

      return res.status(500).json({
        message: 'Order cancelled, but stock restoration failed. Please contact the administrator.',
      })
    }

    res.json({
      message: 'Order cancelled and stock restored successfully.',
      orderId: order.orderId,
      restoredQuantity: order.quantity,
    })
  } catch (error) {
    console.error('Error cancelling order:', error)

    res.status(500).json({
      message: 'Could not cancel the order.',
    })
  }
})

 
 // Update an order's status from the Kitchen/Admin page
app.patch('/api/orders/:orderId/status', authMiddleware, async (req, res) => {
  try {
    const { orderId } = req.params
    const { status } = req.body

    const nextStatus = {
      'Received': 'Being Prepared',
      'Being Prepared': 'Delivered',
    }

    if (!['Being Prepared', 'Delivered'].includes(status)) {
  return res.status(400).json({
    message: 'Invalid order status.',
  })
}

    const orders = getCollection('orders')

    const order = await orders.findOne({ orderId })

    if (!order) {
      return res.status(404).json({
        message: 'Order not found.',
      })
    }

    if (nextStatus[order.status] !== status) {
      return res.status(400).json({
        message: `Order cannot move from "${order.status}" to "${status}".`,
      })
    }

    const result = await orders.updateOne(
      {
        orderId,
        status: order.status,
      },
      {
        $set: {
          status,
          updatedAt: new Date(),
        },
      }
    )

    if (result.modifiedCount !== 1) {
      return res.status(409).json({
        message: 'Order status changed. Please refresh and try again.',
      })
    }

    const updatedOrder = await orders.findOne({ orderId })

    return res.json({
      message: 'Order status updated successfully.',
      order: updatedOrder,
    })
  } catch (error) {
    console.error('Error updating order status:', error.message)

    return res.status(500).json({
      message: 'Could not update order status.',
    })
  }
})


// Analytics API
app.get('/api/analytics', authMiddleware, async (req, res) => {
  try {
    const orders = getCollection('orders')

    const totalOrders = await orders.countDocuments()

    const salesResult = await orders.aggregate([
      {
        $group: {
          _id: null,
          totalSales: { $sum: '$total' },
        },
      },
    ]).toArray()

    const drinkStats = await orders.aggregate([
      {
        $group: {
          _id: '$drink',
          orders: { $sum: 1 },
        },
      },
    ]).toArray()

    res.json({
      totalOrders,
      totalSales: salesResult[0]?.totalSales || 0,
      ordersPerDrink: drinkStats,
    })
  } catch (error) {
    console.error('Analytics error:', error.message)
    res.status(500).json({
      message: 'Could not fetch analytics.',
    })
  }
})


// Common error-handling middleware
app.use((err, req, res, next) => {
  console.error('Server Error:', err.message)

  res.status(err.status || 500).json({
    message: err.status
      ? err.message
      : 'Internal server error.',
  })
})

async function startServer() {
  try {
    await mongoose.connect(MONGO_URI)

    console.log('Connected to MongoDB: coffeeDB')

    app.listen(PORT, () => {
      console.log(`JavaShipped server running on port ${PORT}`)
    })
  } catch (error) {
    console.error('MongoDB connection failed:', error.message)
    process.exit(1)
  }
}

startServer()
