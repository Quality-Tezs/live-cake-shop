// File: models/Order.js
const mongoose = require('mongoose');

const OrderSchema = new mongoose.Schema({
    customerIdentifier: String,
    orderType: { type: String, enum: ['Standard', 'Custom Request'], default: 'Standard' },
    items: [{
        cakeName: String,
        weight: Number,
        price: Number,
        bookingFee: Number
    }],
    customDetails: {
        flavor: String,
        theme: String,
        deliveryDate: String
    },
    totalAmount: Number,
    totalDepositDue: Number,
    status: { type: String, enum: ['Pending Review', 'Confirmed Deposit', 'Baking', 'Out for Delivery', 'Completed'], default: 'Pending Review' },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Order', OrderSchema);