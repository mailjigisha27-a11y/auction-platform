const express = require("express");
const mongoose = require("mongoose");
const Auction = require("../models/Auction");
const Item = require("../models/Item");
const Bid = require("../models/Bid");
const Wallet = require("../models/Wallet");
const WalletTransaction = require("../models/WalletTransaction");
const Notification = require("../models/Notification");
const { protect } = require("../middleware/auth");

const router = express.Router();

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Place a bid on an auction
router.post("/:auctionId", protect, async (req, res) => {
  const amount = Number(req.body.amount);

  if (!mongoose.isValidObjectId(req.params.auctionId)) {
    return res.status(400).json({ message: "Invalid auction id" });
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ message: "Bid amount must be a positive number" });
  }

  const session = await mongoose.startSession();

  try {
    let placedBid;
    let updatedAuction;

    await session.withTransaction(async () => {
      const auction = await Auction.findById(req.params.auctionId).session(session);
      if (!auction) {
        throw new HttpError(404, "Auction not found");
      }

      const now = new Date();
      if (
        auction.status === "cancelled" ||
        auction.status === "ended" ||
        now < auction.startTime ||
        now >= auction.endTime
      ) {
        throw new HttpError(400, "This auction is not open for bidding");
      }

      if (auction.seller.equals(req.user._id)) {
        throw new HttpError(403, "You cannot bid on your own auction");
      }

      if (auction.highestBidder && auction.highestBidder.equals(req.user._id)) {
        throw new HttpError(400, "You are already the highest bidder");
      }

      const hasBids = !!auction.highestBidder;

      if (hasBids && amount <= auction.currentPrice) {
        throw new HttpError(
          400,
          `Bid must be higher than the current price (${auction.currentPrice})`
        );
      }

      if (!hasBids && amount < auction.startingPrice) {
        throw new HttpError(
          400,
          `First bid must be at least the starting price (${auction.startingPrice})`
        );
      }

      const item = await Item.findById(auction.item).session(session);
      const title = item ? item.title : "an item";

      // 1. Give the money back to the previous highest bidder and tell them
      if (hasBids) {
        await Wallet.updateOne(
          { user: auction.highestBidder },
          { $inc: { balance: auction.currentPrice, heldBalance: -auction.currentPrice } },
          { session }
        );

        await WalletTransaction.create(
          [
            {
              user: auction.highestBidder,
              type: "bid_release",
              amount: auction.currentPrice,
              auction: auction._id,
              note: "You were outbid. Money released.",
            },
          ],
          { session }
        );

        await Notification.create(
          [
            {
              user: auction.highestBidder,
              auction: auction._id,
              message: `You were outbid on "${title}". The new bid is ${amount}.`,
            },
          ],
          { session }
        );

        await Bid.updateMany(
          { auction: auction._id, status: "winning" },
          { status: "outbid" },
          { session }
        );
      }

      // 2. Hold the money of the new bidder (fails if balance is too low)
      const wallet = await Wallet.findOneAndUpdate(
        { user: req.user._id, balance: { $gte: amount } },
        { $inc: { balance: -amount, heldBalance: amount } },
        { new: true, session }
      );

      if (!wallet) {
        throw new HttpError(
          400,
          "Not enough wallet balance. Add money to your wallet first."
        );
      }

      await WalletTransaction.create(
        [
          {
            user: req.user._id,
            type: "bid_hold",
            amount,
            auction: auction._id,
            note: "Money held for your bid",
          },
        ],
        { session }
      );

      // 3. Update the auction
      auction.currentPrice = amount;
      auction.highestBidder = req.user._id;
      auction.status = "active";
      await auction.save({ session });

      // 4. Save the bid
      const created = await Bid.create(
        [{ auction: auction._id, bidder: req.user._id, amount, status: "winning" }],
        { session }
      );

      placedBid = created[0];
      updatedAuction = auction;
    });

    res.status(201).json({
      message: "Bid placed successfully",
      bid: placedBid,
      currentPrice: updatedAuction.currentPrice,
    });
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  } finally {
    await session.endSession();
  }
});

// All bids of one auction (highest first)
router.get("/auction/:auctionId", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.auctionId)) {
      return res.status(400).json({ message: "Invalid auction id" });
    }

    const bids = await Bid.find({ auction: req.params.auctionId })
      .populate("bidder", "name")
      .sort({ amount: -1 });

    res.json(bids);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// My bids
router.get("/mine", protect, async (req, res) => {
  try {
    const bids = await Bid.find({ bidder: req.user._id })
      .populate({
        path: "auction",
        select: "currentPrice endTime status item",
        populate: { path: "item", select: "title" },
      })
      .sort({ createdAt: -1 });

    res.json(bids);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
