const express = require("express");
const mongoose = require("mongoose");
const Review = require("../models/Review");
const { protect } = require("../middleware/auth");
const { createReview } = require("../services/reviewService");

const router = express.Router();

// Buyer reviews the seller after delivery
router.post("/", protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.body.orderId)) {
      return res.status(400).json({ message: "Invalid order id" });
    }

    const review = await createReview({
      orderId: req.body.orderId,
      userId: req.user._id,
      rating: req.body.rating,
      comment: req.body.comment,
    });

    res.status(201).json(review);
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
});

// Anyone can see a seller's average rating and latest reviews
router.get("/seller/:sellerId", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.sellerId)) {
      return res.status(400).json({ message: "Invalid seller id" });
    }

    const sellerId = new mongoose.Types.ObjectId(req.params.sellerId);

    const reviews = await Review.find({ seller: sellerId })
      .sort({ createdAt: -1 })
      .limit(20)
      .populate("reviewer", "name");

    const stats = await Review.aggregate([
      { $match: { seller: sellerId } },
      { $group: { _id: null, average: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]);

    res.json({
      average: stats[0] ? Math.round(stats[0].average * 10) / 10 : 0,
      count: stats[0] ? stats[0].count : 0,
      reviews,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;