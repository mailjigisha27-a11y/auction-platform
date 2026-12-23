const express = require("express");
const Wallet = require("../models/Wallet");
const WalletTransaction = require("../models/WalletTransaction");
const { protect } = require("../middleware/auth");

const router = express.Router();

async function getOrCreateWallet(userId) {
  let wallet = await Wallet.findOne({ user: userId });
  if (!wallet) {
    wallet = await Wallet.create({ user: userId });
  }
  return wallet;
}

// See my wallet and my last 20 wallet transactions
router.get("/me", protect, async (req, res) => {
  try {
    const wallet = await getOrCreateWallet(req.user._id);
    const history = await WalletTransaction.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(20);
    res.json({ wallet, history });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Add fake money (testing only)
router.post("/deposit", protect, async (req, res) => {
  try {
    const amount = Number(req.body.amount);

    if (!Number.isFinite(amount) || amount <= 0 || amount > 100000) {
      return res
        .status(400)
        .json({ message: "Amount must be a number between 1 and 100000" });
    }

    await getOrCreateWallet(req.user._id);

    const wallet = await Wallet.findOneAndUpdate(
      { user: req.user._id },
      { $inc: { balance: amount } },
      { new: true }
    );

    await WalletTransaction.create({
      user: req.user._id,
      type: "deposit",
      amount,
      note: "Test deposit",
    });

    res.json({ message: "Deposit successful", wallet });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;