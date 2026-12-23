// Small routers: categories, addresses, notifications, reviews
const express = require('express');
const auth = require('../middleware/auth');
const Category = require('../models/Category');
const Address = require('../models/Address');
const Notification = require('../models/Notification');
const Review = require('../models/Review');
const Order = require('../models/Order');
const { HttpError, tx, wrap } = require('../utils/helpers');

const categories = express.Router();
categories.get('/', wrap(async (req, res) => res.json(await Category.find().sort('name'))));

const addresses = express.Router();
addresses.use(auth);
addresses.get('/', wrap(async (req, res) => res.json(await Address.find({ user: req.user.id }))));
addresses.post('/', wrap(async (req, res) => {
  const { line1, city, state, pincode, phone } = req.body;
  if (!line1 || !city || !state || !pincode || !phone) throw new HttpError(400, 'All address fields are required');
  res.json(await Address.create({ user: req.user.id, line1, city, state, pincode, phone }));
}));

const notifications = express.Router();
notifications.use(auth);
notifications.get('/', wrap(async (req, res) => {
  res.json(await Notification.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(50));
}));
notifications.patch('/read-all', wrap(async (req, res) => {
  await Notification.updateMany({ user: req.user.id, read: false }, { read: true });
  res.json({ ok: true });
}));

const reviews = express.Router();
reviews.use(auth);
// Buyer reviews seller after delivery (review row + order flag in one transaction)
reviews.post('/', wrap(async (req, res) => {
  const { orderId, rating, comment } = req.body;
  const r = await tx(async (s) => {
    const order = await Order.findById(orderId).session(s);
    if (!order || String(order.buyer) !== req.user.id) throw new HttpError(403, 'Not allowed');
    if (order.status !== 'delivered') throw new HttpError(400, 'You can review only after delivery');
    if (order.reviewed) throw new HttpError(400, 'Already reviewed');
    const [rev] = await Review.create([{ order: order._id, reviewer: req.user.id, seller: order.seller, rating: Number(rating), comment }], { session: s });
    order.reviewed = true;
    await order.save({ session: s });
    return rev;
  });
  res.json(r);
}));

module.exports = { categories, addresses, notifications, reviews };
