// File: models/Order.js
const mongoose = require('mongoose');

const OrderSchema = new mongoose.Schema({
    customerIdentifier: String, // Email or Phone number
    cakeName: String,
    weight: Number,
    totalPrice: Number,
    nonRefundableBookingFee: Number,
    status: { type: String, default: 'Pending Deposit Payment' },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Order', OrderSchema);