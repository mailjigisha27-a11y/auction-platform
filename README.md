# BidHub - Online Auction Platform

A full-stack online auction website built with the MERN stack
(MongoDB, Express, React, Node.js).

## Features

- Register and login with roles: buyer, seller, admin (JWT authentication)
- Sellers list items with a picture, category, starting price and end time
- Live auctions with a countdown and automatic closing every 30 seconds
- Bidding with wallet money held for the highest bid
- Outbid notifications and automatic refund of the previous bidder
- Wallet with test money deposit and transaction history
- Watchlist, seller reviews and ratings
- Orders that move from paid to shipped to delivered
- Delivery addresses
- Search and category filters

## Database

MongoDB database: `auction-platform`, with about 12 collections:
users, items, categories, auctions, bids, wallets, wallettransactions,
notifications, orders, addresses, reviews, watchlists.

## Transactions

MongoDB transactions are used so that money never goes missing:

1. Placing a bid: release the previous bidder, hold the new bidder's money,
   update the auction, and save the bid.
2. Ending an auction: take the winner's money, pay the seller, save the
   wallet history, create the order, and send notifications.

If any step fails, nothing is changed.

## How to run

**Optional: load demo auctions**

```
cd server
npm run seed
```

This adds sample categories and 8 live auctions with pictures.

You need Node.js and a MongoDB Atlas connection string.

**Server**

```
cd server
npm install
```

Create `server/.env` (see `.env.example`), then:

```
npm run dev
```

The server runs on http://localhost:5000

**Client** (in a second terminal)

```
cd client
npm install
npm run dev
```

The website runs on http://localhost:5173

## Test accounts

| Role   | Email                 | Password |
|--------|-----------------------|----------|
| Admin  | (your admin email)    | (password) |
| Seller | (your seller email)   | (password) |
| Buyer  | (your buyer email)    | (password) |

Deposit test money in the Wallet page before bidding.

## Tech stack

- Frontend: React, Vite, React Router
- Backend: Node.js, Express
- Database: MongoDB with Mongoose
- Authentication: JSON Web Tokens, bcrypt
