
const mongoose = require('mongoose')

const staffSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
  },
  password: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    enum: ['staff', 'admin'],
    default: 'staff',
  },
})

module.exports = mongoose.model('Staff', staffSchema)
