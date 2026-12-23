const mongoose = require("mongoose");
const Auction = require("../models/Auction");
const Item = require("../models/Item");
const Order = require("../models/Order");
const Wallet = require("../models/Wallet");
const WalletTransaction = require("../models/WalletTransaction");
const Notification = require("../models/Notification");

// Ends ONE auction.
// If it has a winner, all of this happens in a single transaction:
//   1. the winner's held money is taken
//   2. the seller's wallet receives it
//   3. two wallet history rows are saved
//   4. an Order is created
//   5. the auction is marked ended
//   6. the winner and the seller get a notification
// If any step fails, NOTHING is changed.
async function closeAuction(auctionId, { force = false } = {}) {
  const session = await mongoose.startSession();
  let result = { closed: false, order: null };

  try {
    await session.withTransaction(async () => {
      result = { closed: false, order: null };

      const auction = await Auction.findById(auctionId).session(session);
      if (!auction) {
        throw new Error("Auction not found");
      }
      if (auction.status === "cancelled") {
        return;
      }

      const now = new Date();
      if (!force && auction.endTime > now) {
        return;
      }

      // Already settled? Then do nothing (this makes it safe to run twice)
      const existing = await Order.findOne({ auction: auction._id }).session(session);
      if (existing) {
        return;
      }

      const item = await Item.findById(auction.item).session(session);
      const title = item ? item.title : "your item";

      if (force && auction.endTime > now) {
        auction.endTime = now;
      }
      auction.status = "ended";
      await auction.save({ session });

      // No bids: the auction simply ends
      if (!auction.highestBidder) {
        result = { closed: true, order: null };
        return;
      }

      const price = auction.currentPrice;

      // 1. Take the winner's held money (fails if it is not there)
      const buyerWallet = await Wallet.findOneAndUpdate(
        { user: auction.highestBidder, heldBalance: { $gte: price } },
        { $inc: { heldBalance: -price } },
        { new: true, session }
      );
      if (!buyerWallet) {
        throw new Error("The winner's held balance is too low. Nothing was changed.");
      }

      // 2. Pay the seller (the wallet is created if the seller has none yet)
      await Wallet.findOneAndUpdate(
        { user: auction.seller },
        { $inc: { balance: price } },
        { upsert: true, new: true, setDefaultsOnInsert: true, session }
      );

      // 3. Wallet history
      await WalletTransaction.create(
        [
          {
            user: auction.highestBidder,
            type: "payment",
            amount: price,
            auction: auction._id,
            note: `Paid for "${title}"`,
          },
          {
            user: auction.seller,
            type: "sale",
            amount: price,
            auction: auction._id,
            note: `Sold "${title}"`,
          },
        ],
        { session, ordered: true }
      );

      // 4. Order
      const created = await Order.create(
        [
          {
            auction: auction._id,
            buyer: auction.highestBidder,
            seller: auction.seller,
            price,
            status: "paid",
          },
        ],
        { session }
      );

      // 5. Notifications
      await Notification.create(
        [
          {
            user: auction.highestBidder,
            auction: auction._id,
            message: `You won "${title}" for ${price}. Your order is paid.`,
          },
          {
            user: auction.seller,
            auction: auction._id,
            message: `"${title}" sold for ${price}. Please ship it to the buyer.`,
          },
        ],
        { session, ordered: true }
      );

      result = { closed: true, order: created[0] };
    });
  } finally {
    await session.endSession();
  }

  return result;
}

// Finds every auction that has finished with a winner but has no order yet,
// and settles it. The server runs this every 30 seconds.
async function closeEndedAuctions() {
  try {
    const settled = await Order.distinct("auction");
    const due = await Auction.find({
      endTime: { $lte: new Date() },
      highestBidder: { $ne: null },
      status: { $ne: "cancelled" },
      _id: { $nin: settled },
    }).select("_id");

    for (const a of due) {
      try {
        const result = await closeAuction(a._id);
        if (result.order) {
          console.log("Auction settled, order created:", result.order._id.toString());
        }
      } catch (err) {
        console.error("Could not settle auction", a._id.toString(), "-", err.message);
      }
    }
  } catch (err) {
    console.error("Auction closer error:", err.message);
  }
}

module.exports = { closeAuction, closeEndedAuctions };
