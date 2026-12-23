// Adds sample categories, items (with pictures) and live auctions.
// Safe to run more than once: it skips anything that already exists.
require("dotenv").config({ override: true });
const mongoose = require("mongoose");
const User = require("./models/User");
const Category = require("./models/Category");
const Item = require("./models/Item");
const Auction = require("./models/Auction");

const HOUR = 60 * 60 * 1000;

const SAMPLE = [
  {
    title: "Vintage Camera",
    category: "Electronics",
    price: 500,
    hours: 30,
    image: "/images/camera.svg",
    description: "Working film camera from 1975 with its original leather case.",
  },
  {
    title: "Classic Automatic Watch",
    category: "Watches",
    price: 1200,
    hours: 52,
    image: "/images/watch.svg",
    description: "Gold-tone automatic watch with a cream dial and leather strap.",
  },
  {
    title: "Studio Headphones",
    category: "Electronics",
    price: 300,
    hours: 8,
    image: "/images/headphones.svg",
    description: "Over-ear studio headphones with soft cushions and a brass finish.",
  },
  {
    title: "Ultrabook Laptop",
    category: "Electronics",
    price: 2500,
    hours: 80,
    image: "/images/laptop.svg",
    description: "Slim laptop in excellent condition, ideal for study and work.",
  },
  {
    title: "Antique Blue Vase",
    category: "Art and Decor",
    price: 800,
    hours: 120,
    image: "/images/vase.svg",
    description: "Hand-painted blue vase with gold bands, a lovely centrepiece.",
  },
  {
    title: "Framed Landscape Painting",
    category: "Art and Decor",
    price: 1500,
    hours: 200,
    image: "/images/painting.svg",
    description: "Sunset mountain landscape in a gold frame, ready to hang.",
  },
  {
    title: "City Bicycle",
    category: "Vehicles",
    price: 700,
    hours: 60,
    image: "/images/bicycle.svg",
    description: "Lightweight teal city bicycle, serviced and ready to ride.",
  },
  {
    title: "Vinyl Turntable",
    category: "Music",
    price: 900,
    hours: 100,
    image: "/images/turntable.svg",
    description: "Wooden turntable with a silver tonearm, plays 33 and 45 rpm records.",
  },
];

async function run() {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing. Run this from the server folder.");
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to database:", mongoose.connection.name);

  const seller =
    (await User.findOne({ role: "admin" })) || (await User.findOne({ role: "seller" }));

  if (!seller) {
    throw new Error("No admin or seller user found. Register one first.");
  }
  console.log("Using seller:", seller.email);

  let created = 0;
  let updated = 0;

  for (const s of SAMPLE) {
    let category = await Category.findOne({ name: s.category });
    if (!category) {
      category = await Category.create({
        name: s.category,
        description: `${s.category} items`,
      });
    }

    let item = await Item.findOne({ title: s.title, seller: seller._id });
    if (!item) {
      item = await Item.create({
        title: s.title,
        description: s.description,
        imageUrl: s.image,
        startingPrice: s.price,
        seller: seller._id,
        category: category._id,
      });
      created++;
    } else if (item.imageUrl !== s.image) {      item.imageUrl = s.image;
      await item.save();
      updated++;
    }

    const running = await Auction.findOne({
      item: item._id,
      status: { $in: ["upcoming", "active"] },
    });

    if (!running) {
      await Auction.create({
        item: item._id,
        seller: seller._id,
        startingPrice: item.startingPrice,
        currentPrice: item.startingPrice,
        startTime: new Date(),
        endTime: new Date(Date.now() + s.hours * HOUR),
        status: "active",
      });
    }
  }

  console.log(`Done. New items: ${created}. Pictures added to existing items: ${updated}.`);
}

run()
  .catch((err) => console.error("Seed failed:", err.message))
  .finally(() => mongoose.disconnect());