const mongoose = require("mongoose");

const bidSchema = new mongoose.Schema(
  {
    auction: { type: mongoose.Schema.Types.ObjectId, ref: "Auction", required: true },
    bidder: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    amount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ["winning", "outbid"], default: "winning" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Bid", bidSchema);