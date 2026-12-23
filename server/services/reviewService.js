const mongoose = require("mongoose");
const Order = require("../models/Order");
const Review = require("../models/Review");
const Notification = require("../models/Notification");

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// The buyer reviews the seller after delivery.
// ONE transaction: the review is saved, the order is marked as reviewed,
// and the seller gets a notification. If one step fails, none of them happen.
async function createReview({ orderId, userId, rating, comment }) {
  const stars = Number(rating);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    throw new HttpError(400, "Rating must be a whole number from 1 to 5");
  }

  const session = await mongoose.startSession();
  let review = null;

  try {
    await session.withTransaction(async () => {
      const order = await Order.findById(orderId).session(session);

      if (!order || !order.buyer.equals(userId)) {
        throw new HttpError(403, "Not allowed");
      }
      if (order.status !== "delivered") {
        throw new HttpError(400, "You can review only after delivery");
      }
      if (order.reviewed) {
        throw new HttpError(400, "You already reviewed this order");
      }

      const created = await Review.create(
        [
          {
            order: order._id,
            reviewer: userId,
            seller: order.seller,
            rating: stars,
            comment: String(comment || "").trim().slice(0, 500),
          },
        ],
        { session }
      );

      order.reviewed = true;
      await order.save({ session });

      await Notification.create(
        [
          {
            user: order.seller,
            auction: order.auction,
            message: `You received a ${stars}-star review.`,
          },
        ],
        { session }
      );

      review = created[0];
    });
  } finally {
    await session.endSession();
  }

  return review;
}

module.exports = { createReview, HttpError };