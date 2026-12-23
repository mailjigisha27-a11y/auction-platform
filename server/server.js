require("dotenv").config({ override: true });
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const { closeEndedAuctions } = require("./services/auctionService");

const app = express();
app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("Auction API is running");
});

app.use("/api/auth", require("./routes/auth"));
app.use("/api/categories", require("./routes/categories"));
app.use("/api/items", require("./routes/items"));
app.use("/api/auctions", require("./routes/auctions"));
app.use("/api/wallet", require("./routes/wallet"));
app.use("/api/bids", require("./routes/bids"));
app.use("/api/orders", require("./routes/orders"));
app.use("/api/notifications", require("./routes/notifications"));
app.use("/api/addresses", require("./routes/addresses"));
app.use("/api/reviews", require("./routes/reviews"));
app.use("/api/watchlist", require("./routes/watchlist"));

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing. Check your .env file location and name.");
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected, database:", mongoose.connection.name);

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });

    // Settle finished auctions now, and then every 30 seconds
    closeEndedAuctions();
    setInterval(closeEndedAuctions, 30 * 1000);
  } catch (err) {
    console.error("Startup failed:", err.message);
    process.exit(1);
  }
}

startServer();