const express = require("express");
const mongoose = require("mongoose");
const Watchlist = require("../models/Watchlist");
const Auction = require("../models/Auction");
const { protect } = require("../middleware/auth");

const router = express.Router();
router.use(protect);

// My watched auctions
router.get("/", async (req, res) => {
  try {
    const list = await Watchlist.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .populate({
        path: "auction",
        populate: [
          { path: "item", select: "title imageUrl" },
          { path: "seller", select: "name" },
        ],
      });

    // Skip rows whose auction no longer exists
    res.json(list.filter((w) => w.auction));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Start watching an auction
router.post("/:auctionId", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.auctionId)) {
      return res.status(400).json({ message: "Invalid auction id" });
    }

    const auction = await Auction.findById(req.params.auctionId);
    if (!auction) {
      return res.status(404).json({ message: "Auction not found" });
    }

    const existing = await Watchlist.findOne({
      user: req.user._id,
      auction: auction._id,
    });

    if (!existing) {
      await Watchlist.create({ user: req.user._id, auction: auction._id });
    }

    res.status(201).json({ watching: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Stop watching an auction
router.delete("/:auctionId", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.auctionId)) {
      return res.status(400).json({ message: "Invalid auction id" });
    }

    await Watchlist.deleteMany({ user: req.user._id, auction: req.params.auctionId });
    res.json({ watching: false });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
