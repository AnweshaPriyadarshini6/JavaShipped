
const mongoose = require('mongoose')

const customerSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  mobile: {
    type: String,
    required: true,
    unique: true,
    match: /^[0-9]{10}$/,
  },
  address: {
    type: String,
    required: true,
  },
})

module.exports = mongoose.model('Customer', customerSchema)
