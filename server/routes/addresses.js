const express = require("express");
const mongoose = require("mongoose");
const Address = require("../models/Address");
const Order = require("../models/Order");
const { protect } = require("../middleware/auth");

const router = express.Router();
router.use(protect);

const clean = (value) => String(value ?? "").trim();

// My saved addresses
router.get("/", async (req, res) => {
  try {
    const list = await Address.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Save a new address
router.post("/", async (req, res) => {
  try {
    const line1 = clean(req.body.line1);
    const city = clean(req.body.city);
    const state = clean(req.body.state);
    const pincode = clean(req.body.pincode);
    const phone = clean(req.body.phone);

    if (!line1 || !city || !state || !pincode || !phone) {
      return res.status(400).json({ message: "All address fields are required" });
    }
    if (!/^[0-9A-Za-z -]{3,10}$/.test(pincode)) {
      return res.status(400).json({ message: "Enter a valid pincode" });
    }
    if (!/^[0-9+ -]{7,15}$/.test(phone)) {
      return res.status(400).json({ message: "Enter a valid phone number" });
    }

    const address = await Address.create({
      user: req.user._id,
      line1,
      city,
      state,
      pincode,
      phone,
    });
    res.status(201).json(address);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Delete one of my addresses (not allowed if an order uses it)
router.delete("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid address id" });
    }

    const address = await Address.findOne({ _id: req.params.id, user: req.user._id });
    if (!address) {
      return res.status(404).json({ message: "Address not found" });
    }

    const used = await Order.exists({ address: address._id });
    if (used) {
      return res
        .status(400)
        .json({ message: "This address is used in an order, so it cannot be deleted" });
    }

    await address.deleteOne();
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;