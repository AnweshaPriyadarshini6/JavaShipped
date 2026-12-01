
const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const Staff = require('../models/Staff')

const router = express.Router()

// Staff Registration
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body

    if (!name || !email || !password) {
      return res.status(400).json({
        message: 'All fields are required.',
      })
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: 'Password must be at least 6 characters.',
      })
    }

    const existingStaff = await Staff.findOne({
      email: email.toLowerCase(),
    })

    if (existingStaff) {
      return res.status(409).json({
        message: 'Email already registered.',
      })
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    const staff = await Staff.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role: 'staff',
    })

    res.status(201).json({
      message: 'Staff registered successfully.',
      staff: {
        id: staff._id,
        name: staff.name,
        email: staff.email,
        role: staff.role,
      },
    })
  } catch (error) {
    res.status(500).json({
      message: 'Registration failed.',
    })
  }
})

// Staff Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body

    const staff = await Staff.findOne({
      email: email?.toLowerCase(),
    })

    if (!staff || !(await bcrypt.compare(password || '', staff.password))) {
      return res.status(401).json({
        message: 'Invalid credentials.',
      })
    }

    const token = jwt.sign(
      {
        id: staff._id,
        role: staff.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    )

    res.json({
      message: 'Login successful.',
      token,
      staff: {
        id: staff._id,
        name: staff.name,
        email: staff.email,
        role: staff.role,
      },
    })
  } catch (error) {
    res.status(500).json({
      message: 'Login failed.',
    })
  }
})

module.exports = router
