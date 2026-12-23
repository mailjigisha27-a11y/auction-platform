const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    auction: { type: mongoose.Schema.Types.ObjectId, ref: "Auction", required: true },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    price: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ["paid", "shipped", "delivered"],
      default: "paid",
    },
    address: { type: mongoose.Schema.Types.ObjectId, ref: "Address", default: null },
    reviewed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Order", orderSchema);
