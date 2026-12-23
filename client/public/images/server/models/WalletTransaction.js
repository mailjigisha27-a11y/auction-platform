const mongoose = require("mongoose");

const walletTransactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: {
      type: String,
      enum: ["deposit", "bid_hold", "bid_release", "payment", "sale"],
      required: true,
    },
    amount: { type: Number, required: true },
    auction: { type: mongoose.Schema.Types.ObjectId, ref: "Auction", default: null },
    note: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("WalletTransaction", walletTransactionSchema);
