const express = require("express");
const Auction = require("../models/Auction");
const Item = require("../models/Item");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

// Keeps the status of every auction correct, based on the current time
async function refreshStatuses() {
  const now = new Date();
  await Auction.updateMany(
    { status: "upcoming", startTime: { $lte: now } },
    { status: "active" }
  );
  await Auction.updateMany(
    { status: { $in: ["upcoming", "active"] }, endTime: { $lte: now } },
    { status: "ended" }
  );
}

// Seller starts an auction for one of their items
router.post("/", protect, authorize("seller", "admin"), async (req, res) => {
  try {
    const { itemId, startTime, endTime } = req.body;

    if (!itemId || !endTime) {
      return res.status(400).json({ message: "itemId and endTime are required" });
    }

    const item = await Item.findById(itemId);
    if (!item) {
      return res.status(404).json({ message: "Item not found" });
    }

    if (item.seller.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "You can only auction your own items" });
    }

    const start = startTime ? new Date(startTime) : new Date();
    const end = new Date(endTime);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({ message: "Invalid date format" });
    }

    if (end <= start) {
      return res.status(400).json({ message: "End time must be after start time" });
    }

    if (end <= new Date()) {
      return res.status(400).json({ message: "End time must be in the future" });
    }

    const running = await Auction.findOne({
      item: itemId,
      status: { $in: ["upcoming", "active"] },
    });
    if (running) {
      return res.status(400).json({ message: "This item already has a running auction" });
    }

    const auction = await Auction.create({
      item: itemId,
      seller: req.user._id,
      startingPrice: item.startingPrice,
      currentPrice: item.startingPrice,
      startTime: start,
      endTime: end,
      status: start <= new Date() ? "active" : "upcoming",
    });

    res.status(201).json(auction);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Anyone can list auctions (optional: ?status=active)
router.get("/", async (req, res) => {
  try {
    await refreshStatuses();

    const filter = {};
    if (req.query.status) {
      filter.status = req.query.status;
    }

    const auctions = await Auction.find(filter)
      .populate({
        path: "item",
        select: "title imageUrl category",
        populate: { path: "category", select: "name" },
      })
      .populate("seller", "name")
      .populate("highestBidder", "name")
      .sort({ endTime: 1 });

    res.json(auctions);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Anyone can view one auction
router.get("/:id", async (req, res) => {
  try {
    await refreshStatuses();

    const auction = await Auction.findById(req.params.id)
      .populate("item")
      .populate("seller", "name")
      .populate("highestBidder", "name");

    if (!auction) {
      return res.status(404).json({ message: "Auction not found" });
    }

    res.json(auction);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;