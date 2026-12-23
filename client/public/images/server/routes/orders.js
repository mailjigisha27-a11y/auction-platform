const express = require("express");
const mongoose = require("mongoose");
const Order = require("../models/Order");
const Auction = require("../models/Auction");
const Notification = require("../models/Notification");
const { protect } = require("../middleware/auth");
const { closeAuction } = require("../services/auctionService");

const router = express.Router();
router.use(protect);

// My orders (as buyer or as seller)
router.get("/mine", async (req, res) => {
  try {
    const orders = await Order.find({
      $or: [{ buyer: req.user._id }, { seller: req.user._id }],
    })
      .sort({ createdAt: -1 })
      .populate({
        path: "auction",
        select: "item",
        populate: { path: "item", select: "title imageUrl" },
      })
      .populate("buyer", "name")
      .populate("seller", "name");

    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Seller moves the order: paid -> shipped -> delivered
router.patch("/:id/status", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid order id" });
    }

    const order = await Order.findById(req.params.id).populate({
      path: "auction",
      select: "item",
      populate: { path: "item", select: "title" },
    });

    if (!order || !order.seller.equals(req.user._id)) {
      return res.status(403).json({ message: "Not allowed" });
    }

    const next = { paid: "shipped", shipped: "delivered" }[order.status];
    if (!next) {
      return res.status(400).json({ message: "This order is already delivered" });
    }

    order.status = next;
    await order.save();

    const title = order.auction?.item?.title || "your item";
    await Notification.create({
      user: order.buyer,
      auction: order.auction?._id || null,
      message: `Your order "${title}" is now ${next}.`,
    });

    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Seller (or admin) ends an auction early. The winner pays right away.
router.post("/close/:auctionId", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.auctionId)) {
      return res.status(400).json({ message: "Invalid auction id" });
    }

    const auction = await Auction.findById(req.params.auctionId);
    if (!auction) {
      return res.status(404).json({ message: "Auction not found" });
    }

    const isOwner = auction.seller.equals(req.user._id);
    if (!isOwner && req.user.role !== "admin") {
      return res.status(403).json({ message: "Only the seller can end this auction" });
    }

    const result = await closeAuction(auction._id, { force: true });

    let message = "This auction was already closed.";
    if (result.order) {
      message = "Auction ended. The winner has paid and an order was created.";
    } else if (result.closed) {
      message = "Auction ended with no bids.";
    }

    res.json({ message, order: result.order });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
