// File: server.js
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const path = require('path');
const Order = require('./models/Order');

const app = express();
const PORT = 3000;

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.set('view engine', 'ejs');
app.use(express.static(path.join(__dirname, 'public')));

// ⚠️ REPLACE THIS STRING WITH YOUR DATABASE STRING:
const mongoURI = "mongodb+srv://cakeuser:CakePassword123@cakesdatabase.f8xe8iq.mongodb.net/cakeShop?appName=CakesDatabase";

mongoose.connect(mongoURI)
    .then(() => console.log("✨ MongoDB Connected Successfully"))
    .catch(err => console.error("❌ MongoDB Connection Error:", err));

app.use(session({
    secret: 'cake-live-secret-2026',
    resave: false,
    saveUninitialized: true
}));

// Cloud dataset variables (Unique, dynamic dessert categories)
const products = [
    { id: 1, name: "Matcha Strawberry Blush", category: "Fruits", price: 50, image: "https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=500" },
    { id: 2, name: "Spiced Rum & Pineapple Flambé", category: "Alcoholic", price: 65, image: "https://images.unsplash.com/photo-1535141192574-5d4897c13636?w=500" },
    { id: 3, name: "Korean Buttercream Floral Sensation", category: "Creaming", price: 60, image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=500" },
    { id: 4, name: "Pistachio Miso Caramel Crunch", category: "DryFruits", price: 70, image: "https://images.unsplash.com/photo-1588195538326-c5b1e9f8011b?w=500" }
];

// Calculation Matrix Endpoint
app.post('/api/calculate', (req, res) => {
    const { weight, basePrice } = req.body;
    const w = parseFloat(weight);
    const price = parseFloat(basePrice);
    
    let rate = 0.10; // Default 1kg -> 10%
    if (w === 2 || w === 2.5) rate = 0.15; // 2kg/2.5kg -> 15%
    if (w === 5) rate = 0.20; // 5kg -> 20%

    const totalCost = price * w;
    const bookingFee = totalCost * rate;

    res.json({
        totalCost: totalCost.toFixed(2),
        bookingFee: bookingFee.toFixed(2),
        ratePercent: (rate * 100)
    });
});

// Simulated Local Account OTP Engine
app.post('/auth/otp-trigger', (req, res) => {
    req.session.tempIdentifier = req.body.identifier;
    console.log(`\n🔑 [MOCK CODE DISPATCH] Dev Bypass Key for ${req.body.identifier}: 123456\n`);
    res.json({ success: true });
});

app.post('/auth/otp-verify', (req, res) => {
    if (req.body.otp === "123456") {
        req.session.user = req.session.tempIdentifier;
        res.json({ success: true });
    } else {
        res.json({ success: false });
    }
});

// View Page Routes
app.get('/', (req, res) => {
    res.render('index', { products, user: req.session.user || null });
});

app.get('/checkout', (req, res) => {
    if (!req.session.user) return res.redirect('/');
    res.render('checkout', { query: req.query, user: req.session.user });
});

app.post('/checkout/confirm', async (req, res) => {
    if (!req.session.user) return res.status(403).send("Unauthorized");
    try {
        const newOrder = new Order({
            customerIdentifier: req.session.user,
            cakeName: req.body.cakeName,
            weight: parseFloat(req.body.weight),
            totalPrice: parseFloat(req.body.totalPrice),
            nonRefundableBookingFee: parseFloat(req.body.bookingFee)
        });
        
        await newOrder.save(); // Write entry to MongoDB Atlas cloud live
        
        // Renders our elegant, genuine success template while passing the order object data natively
        res.render('success', { order: newOrder });
    } catch (err) {
        res.status(500).send("Database Entry Failed: " + err);
    }
});

app.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/');
});

app.listen(PORT, () => console.log(`🚀 Store client online at http://localhost:${PORT}`));