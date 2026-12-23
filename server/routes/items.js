const express = require("express");
const Item = require("../models/Item");
const Category = require("../models/Category");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

// Seller creates an item
router.post("/", protect, authorize("seller", "admin"), async (req, res) => {
  try {
    const { title, description, imageUrl, startingPrice, category } = req.body;

    if (!title || !description || startingPrice === undefined || !category) {
      return res.status(400).json({
        message: "title, description, startingPrice and category are required",
      });
    }

    if (Number(startingPrice) < 0) {
      return res.status(400).json({ message: "Starting price cannot be negative" });
    }

    const categoryExists = await Category.findById(category);
    if (!categoryExists) {
      return res.status(400).json({ message: "Category not found" });
    }

    const item = await Item.create({
      title,
      description,
      imageUrl,
      startingPrice: Number(startingPrice),
      category,
      seller: req.user._id,
    });

    res.status(201).json(item);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Seller sees only their own items
router.get("/mine", protect, authorize("seller", "admin"), async (req, res) => {
  try {
    const items = await Item.find({ seller: req.user._id })
      .populate("category", "name")
      .sort({ createdAt: -1 });
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Anyone can view one item
router.get("/:id", async (req, res) => {
  try {
    const item = await Item.findById(req.params.id)
      .populate("category", "name")
      .populate("seller", "name");
    if (!item) {
      return res.status(404).json({ message: "Item not found" });
    }
    res.json(item);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;