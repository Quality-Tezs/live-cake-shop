// File: server.js
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const path = require('path');
const Order = require('./models/Order');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.set('view engine', 'ejs');
app.use(express.static(path.join(__dirname, 'public')));

// ⚠️ MAKE SURE YOUR REPLACED STRING REMAINS CONFIGURABLE HERE:
const mongoURI = process.env.MONGO_URI || "mongodb+srv://cakeuser:CakePassword123@cakesdatabase.f8xe8iq.mongodb.net/cakeShop?appName=CakesDatabase";
mongoose.connect(mongoURI).then(() => console.log("✨ MongoDB Connected Successfully"));

app.use(session({
    secret: 'fresh-beginnings-secret-2026', // Re-branded session sign
    resave: false,
    saveUninitialized: true
}));

// Global Master Products Array
let products = [
    { 
        id: 1, 
        name: "Matcha Strawberry Blush", 
        category: "Fruit", 
        price: 50, 
        instock: true, 
        image: "https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=600&q=80" 
    },
    { 
        id: 2, 
        name: "Spiced Rum & Pineapple Flambé", 
        category: "Alcoholic", 
        price: 65, 
        instock: true, 
        image: "https://images.unsplash.com/photo-1535141192574-5d4897c13636?auto=format&fit=crop&w=600&q=80" 
    },
    { 
        id: 3, 
        name: "Korean Buttercream Floral Sensation", 
        category: "Creaming", 
        price: 60, 
        instock: true, 
        image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=600&q=80" 
    },
    { 
        id: 4, 
        name: "Pistachio Miso Caramel Crunch", 
        category: "DryFruits", 
        price: 70, 
        instock: true, 
        image: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=600&q=80" 
    },
    { 
        id: 5, 
        name: "Belgian Chocolate Truffle Cascade", 
        category: "Chocolate", 
        price: 55, 
        instock: true, 
        image: "https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?auto=format&fit=crop&w=600&q=80" 
    },
    { 
        id: 6, 
        name: "Vanilla Bean Velvet Eggless", 
        category: "Eggless", 
        price: 45, 
        instock: true, 
        image: "https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?auto=format&fit=crop&w=600&q=80" 
    }
];

function getFeeDetails(weight, price) {
    let rate = 0.10;
    if (weight === 2 || weight === 2.5) rate = 0.15;
    if (weight === 5) rate = 0.20;
    const total = price * weight;
    return { total, fee: total * rate };
}

app.use((req, res, next) => {
    if (!req.session.cart) req.session.cart = [];
    res.locals.cartCount = req.session.cart.length;
    next();
});

app.get('/', (req, res) => {
    res.render('index', { products, user: req.session.user || null });
});

app.post('/cart/add', (req, res) => {
    const { productId, weight } = req.body;
    const item = products.find(p => p.id === parseInt(productId));
    if (item && item.instock) {
        const calcs = getFeeDetails(parseFloat(weight), item.price);
        req.session.cart.push({
            cakeName: item.name,
            weight: parseFloat(weight),
            price: calcs.total,
            bookingFee: calcs.fee
        });
    }
    res.redirect('/');
});

app.get('/cart', (req, res) => {
    let totalVal = 0, totalDeposit = 0;
    req.session.cart.forEach(i => { totalVal += i.price; totalDeposit += i.bookingFee; });
    res.render('cart', { cart: req.session.cart, totalVal, totalDeposit, user: req.session.user || null });
});

app.post('/cart/checkout', async (req, res) => {
    if (!req.session.user) return res.status(403).send("Please login to complete checking out.");
    if (req.session.cart.length === 0) return res.redirect('/');
    
    let totalVal = 0, totalDeposit = 0;
    req.session.cart.forEach(i => { totalVal += i.price; totalDeposit += i.bookingFee; });

    const order = new Order({
        customerIdentifier: req.session.user,
        orderType: 'Standard',
        items: req.session.cart,
        totalAmount: totalVal,
        totalDepositDue: totalDeposit
    });
    await order.save();
    req.session.cart = [];
    res.render('success', { order });
});

app.post('/order/custom', async (req, res) => {
    if (!req.session.user) return res.status(403).send("Authentication required.");
    const baseEstimation = 100;
    const order = new Order({
        customerIdentifier: req.session.user,
        orderType: 'Custom Request',
        items: [{ cakeName: `Custom Theme: ${req.body.theme}`, weight: 2, price: baseEstimation, bookingFee: baseEstimation * 0.15 }],
        customDetails: { flavor: req.body.flavor, theme: req.body.theme, deliveryDate: req.body.date },
        totalAmount: baseEstimation,
        totalDepositDue: baseEstimation * 0.15
    });
    await order.save();
    res.render('success', { order });
});

app.get('/admin', async (req, res) => {
    const orders = await Order.find().sort({ createdAt: -1 });
    let totalRevenueCollected = 0;
    orders.forEach(o => totalRevenueCollected += o.totalDepositDue);
    res.render('admin', { orders, products, totalRevenueCollected, user: req.session.user || null });
});

app.post('/admin/inventory/toggle', (req, res) => {
    const p = products.find(prod => prod.id === parseInt(req.body.id));
    if (p) p.instock = !p.instock;
    res.redirect('/admin');
});

app.post('/admin/cms/update', (req, res) => {
    const p = products.find(prod => prod.id === parseInt(req.body.id));
    if (p) { p.name = req.body.name; p.price = parseFloat(req.body.price); }
    res.redirect('/admin');
});

app.post('/auth/otp-trigger', (req, res) => {
    req.session.tempIdentifier = req.body.identifier;
    res.json({ success: true });
});
app.post('/auth/otp-verify', (req, res) => {
    if (req.body.otp === "123456") { req.session.user = req.session.tempIdentifier; res.json({ success: true }); }
    else res.json({ success: false });
});
app.get('/logout', (req, res) => { req.session.destroy(); res.redirect('/'); });

app.listen(PORT, () => console.log(`🚀 Fresh Beginnings Server Online.`));