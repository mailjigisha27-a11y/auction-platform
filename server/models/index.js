// Loads every model so mongoose.models is fully populated
['User','Category','Address','Auction','Bid','Watchlist','Wallet','WalletTransaction','Order','Notification','Review']
  .forEach((m) => require('./' + m));
