const mongoose = require("mongoose");

const auctionSchema = new mongoose.Schema(
  {
    item: { type: mongoose.Schema.Types.ObjectId, ref: "Item", required: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    startingPrice: { type: Number, required: true },
    currentPrice: { type: Number, required: true },
    highestBidder: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    status: {
      type: String,
      enum: ["upcoming", "active", "ended", "cancelled"],
      default: "upcoming",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Auction", auctionSchema);