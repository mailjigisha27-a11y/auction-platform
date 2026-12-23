import { useCallback, useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../AuthContext";
import Countdown from "../components/Countdown";
import AuctionImage from "../components/AuctionImage";

export default function AuctionDetail() {
  const { id } = useParams();
  const { token, user } = useAuth();
  const [auction, setAuction] = useState(null);
  const [bids, setBids] = useState([]);
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [watched, setWatched] = useState(false);
  const [sellerRating, setSellerRating] = useState(null);

  const sellerId = auction?.seller?._id;

  const load = useCallback(async () => {
    try {
      const a = await api(`/auctions/${id}`);
      const b = await api(`/bids/auction/${id}`);
      setAuction(a);
      setBids(b);
      setLoadError("");
    } catch (err) {
      setLoadError(err.message);
    }
  }, [id]);

  useEffect(() => {
    load();
    // Refresh every 10 seconds so new bids from other people appear
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, [load]);

  // Is this auction in my watchlist?
  useEffect(() => {
    if (!token) {
      setWatched(false);
      return;
    }
    api("/watchlist", { token })
      .then((list) => setWatched(list.some((w) => w.auction?._id === id)))
      .catch(() => {});
  }, [token, id]);

  // The seller's average rating
  useEffect(() => {
    if (!sellerId) return;
    api(`/reviews/seller/${sellerId}`)
      .then(setSellerRating)
      .catch(() => {});
  }, [sellerId]);

  const toggleWatch = async () => {
    setError("");
    try {
      if (watched) {
        await api(`/watchlist/${id}`, { method: "DELETE", token });
        setWatched(false);
      } else {
        await api(`/watchlist/${id}`, { method: "POST", token });
        setWatched(true);
      }
    } catch (err) {
      setError(err.message);
    }
  };
      const placeBid = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");
    try {
      const data = await api(`/bids/${id}`, {
        method: "POST",
        token,
        // body: { amount: Number(amount) },
        body: JSON.stringify({ amount: Number(amount) }),
      });
      setMessage(data.message || "Bid placed successfully");
      setAmount("");
      load(); // reload the price and the bid history
    } catch (err) {
      setError(err.message);
    }
  };

  const endNow = async () => {
    if (!window.confirm("End this auction now? The highest bidder will win and pay.")) {
      return;
    }
    setMessage("");
    setError("");
    try {
      const data = await api(`/orders/close/${id}`, { method: "POST", token });
      setMessage(data.message);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (!auction) {
    return loadError ? <p className="error">{loadError}</p> : <p>Loading...</p>;
  }

  const minBid = auction.highestBidder
    ? auction.currentPrice + 1
    : auction.startingPrice;

  const isOpen = auction.status === "active" && new Date(auction.endTime) > new Date();
  const isSeller = user && auction.seller?._id === user.id;
  const isOwner = user && (user.role === "admin" || isSeller);

  return (
    <>
      <Link to="/" className="back-link">
        &larr; All auctions
      </Link>

      <div className="detail">
        <AuctionImage
          src={auction.item?.imageUrl}
          title={auction.item?.title}
          className="detail-img"
        />

        <div className="panel">
          <span className={`badge ${auction.status}`}>{auction.status}</span>
          <h2 style={{ marginTop: 10 }}>{auction.item?.title}</h2>

          <p className="muted">
            {auction.status === "ended" ? "Final price" : "Current bid"}
          </p>
          <p className="bid-price">{auction.currentPrice.toLocaleString()}</p>

          {isOpen && (
            <p>
              Closes in <Countdown endTime={auction.endTime} />
            </p>
          )}

          {auction.status === "ended" ? (
            auction.highestBidder ? (
              <p className="winner-line">Won by {auction.highestBidder.name}</p>
            ) : (
              <p className="muted">This auction ended with no bids.</p>
            )
          ) : (
            <p>Highest bidder: {auction.highestBidder?.name || "No bids yet"}</p>
          )}

          <div className="rating-line muted">
            <span>Seller: {auction.seller?.name}</span>
            {sellerRating && sellerRating.count > 0 ? (
              <span>
                <span className="stars">&#9733; {sellerRating.average}</span> (
                {sellerRating.count} {sellerRating.count === 1 ? "review" : "reviews"})
              </span>
            ) : (
              <span>No reviews yet</span>
            )}
          </div>

          {user && (
            <p className="watch-row">
              <button className="btn-small btn-outline" onClick={toggleWatch}>
                {watched ? "Stop watching" : "Watch this auction"}
              </button>
            </p>
          )}

          <hr className="divider" />

          {!user && (
            <p>
              <Link to="/login">Login</Link> to place a bid.
            </p>
          )}

          {isSeller && isOpen && (
            <p className="muted">This is your auction, so you cannot bid on it.</p>
          )}

          {user && isOpen && !isSeller && (
            <form onSubmit={placeBid} className="inline-form">
              <input
                type="number"
                placeholder={`Minimum ${minBid}`}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
              <button type="submit">Place bid</button>
            </form>
          )}

          {user && !isOpen && (
            <p className="muted">
              This auction is closed.{" "}
              <Link to="/orders">See your orders</Link>
            </p>
          )}

          {isOwner && isOpen && (
            <p style={{ marginTop: 14 }}>
              <button className="btn-danger" onClick={endNow}>
                End auction now
              </button>
            </p>
          )}

          {message && <p className="success">{message}</p>}
          {error && <p className="error">{error}</p>}
          {loadError && (
            <p className="muted">Could not refresh just now. Trying again...</p>
          )}
        </div>
      </div>

      <div className="panel" style={{ marginTop: 20 }}>
        <h3>About this item</h3>
        <p>{auction.item?.description}</p>
      </div>

      {sellerRating && sellerRating.reviews.length > 0 && (
        <>
          <h3 style={{ marginTop: 28 }}>Seller reviews</h3>
          <div className="review-list">
            {sellerRating.reviews.map((r) => (
              <div className="review-item" key={r._id}>
                <p>
                  <span className="stars">{"\u2605".repeat(r.rating)}</span>{" "}
                  <span className="muted">by {r.reviewer?.name}</span>
                </p>
                {r.comment && <p>{r.comment}</p>}
              </div>
            ))}
          </div>
        </>
      )}

      <h3 style={{ marginTop: 28 }}>Bid history</h3>
      {bids.length === 0 && <p className="muted">No bids yet. Be the first.</p>}
      {bids.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Bidder</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Time</th>
            </tr>
          </thead>
          <tbody>
            {bids.map((b) => (
              <tr key={b._id}>
                <td>{b.bidder?.name}</td>
                <td>{b.amount.toLocaleString()}</td>
                <td>{b.status}</td>
                <td>{new Date(b.createdAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}