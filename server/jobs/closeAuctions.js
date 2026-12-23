// Runs every few seconds. Settles every auction whose time is up.
// Each auction is settled in its OWN transaction so one failure can't affect others.
const Auction = require('../models/Auction');
const Wallet = require('../models/Wallet');
const WalletTransaction = require('../models/WalletTransaction');
const Order = require('../models/Order');
const Notification = require('../models/Notification');
const { tx } = require('../utils/helpers');

async function settle(id) {
  await tx(async (s) => {
    const a = await Auction.findById(id).session(s);
    if (!a || a.status !== 'active' || a.endTime > new Date()) return;

    // 1) No bids
    if (!a.highestBidder) {
      a.status = 'unsold';
      await a.save({ session: s });
      await Notification.create([{ user: a.seller, auction: a._id, message: `"${a.title}" ended with no bids` }], { session: s });
      return;
    }

    // 2) Reserve not met -> release winner's held money
    if (a.currentPrice < a.reservePrice) {
      await Wallet.updateOne({ user: a.highestBidder }, { $inc: { held: -a.currentPrice } }, { session: s });
      await WalletTransaction.create([{ user: a.highestBidder, type: 'bid_release', amount: a.currentPrice, auction: a._id, note: `Reserve not met on "${a.title}"` }], { session: s });
      a.status = 'unsold';
      await a.save({ session: s });
      await Notification.create([
        { user: a.seller, auction: a._id, message: `"${a.title}" ended but the reserve price was not met` },
        { user: a.highestBidder, auction: a._id, message: `"${a.title}" ended, reserve not met. Your money was released.` },
      ], { session: s });
      return;
    }

    // 3) SOLD: buyer pays (held -> spent), seller receives, order created
    const price = a.currentPrice;
    await Wallet.updateOne({ user: a.highestBidder }, { $inc: { balance: -price, held: -price } }, { session: s });
    await Wallet.updateOne({ user: a.seller }, { $inc: { balance: price } }, { session: s });
    await WalletTransaction.create([
      { user: a.highestBidder, type: 'payment', amount: price, auction: a._id, note: `Paid for "${a.title}"` },
      { user: a.seller, type: 'sale_proceeds', amount: price, auction: a._id, note: `Sold "${a.title}"` },
    ], { session: s });
    await Order.create([{ auction: a._id, buyer: a.highestBidder, seller: a.seller, amount: price }], { session: s });
    a.status = 'sold';
    await a.save({ session: s });
    await Notification.create([
      { user: a.highestBidder, auction: a._id, message: `🎉 You won "${a.title}" for ₹${price}! Add a delivery address in Dashboard.` },
      { user: a.seller, auction: a._id, message: `"${a.title}" sold for ₹${price}. Please ship it.` },
    ], { session: s });
  });
}

async function closeExpired() {
  const due = await Auction.find({ status: 'active', endTime: { $lte: new Date() } }).select('_id');
  for (const { _id } of due) {
    try { await settle(_id); } catch (e) { console.error('Settle failed for', String(_id), e.message); }
  }
}

module.exports = () => setInterval(() => closeExpired().catch(console.error), 10 * 1000);
