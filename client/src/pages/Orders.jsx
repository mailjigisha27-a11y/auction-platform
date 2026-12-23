import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../AuthContext";
import AuctionImage from "../components/AuctionImage";

const NEXT_LABEL = { paid: "Mark as shipped", shipped: "Mark as delivered" };

const formatAddress = (a) => `${a.line1}, ${a.city}, ${a.state} ${a.pincode}. Phone: ${a.phone}`;

// Buyer picks where the item should be delivered
function AddressPicker({ order, addresses, token, onDone }) {
  const [addressId, setAddressId] = useState("");
  const [error, setError] = useState("");

  if (addresses.length === 0) {
    return (
      <p className="muted">
        Add a delivery address first: <Link to="/addresses">My addresses</Link>
      </p>
    );
  }

  const choose = async () => {
    setError("");
    try {
      await api(`/orders/${order._id}/address`, {
        method: "PATCH",
        token,
        body: { addressId },
      });
      onDone();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <div className="inline-form">
        <select value={addressId} onChange={(e) => setAddressId(e.target.value)}>
          <option value="">Choose a delivery address</option>
          {addresses.map((a) => (
            <option key={a._id} value={a._id}>
              {formatAddress(a)}
            </option>
          ))}
        </select>
        <button className="btn-small" disabled={!addressId} onClick={choose}>
          Use this address
        </button>
      </div>
      {error && <p className="error">{error}</p>}
    </>
  );
}

// Buyer rates the seller after delivery
function ReviewBox({ order, token, onDone }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api("/reviews", {
        method: "POST",
        token,
        body: { orderId: order._id, rating: Number(rating), comment },
      });
      onDone();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form className="review-box" onSubmit={submit}>
      <p className="muted">Rate the seller</p>
      <div className="inline-form">
        <select value={rating} onChange={(e) => setRating(e.target.value)} style={{ width: 150 }}>
          <option value={5}>5 stars</option>
          <option value={4}>4 stars</option>
          <option value={3}>3 stars</option>
          <option value={2}>2 stars</option>
          <option value={1}>1 star</option>
        </select>
        <input
          placeholder="Write a short comment (optional)"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={500}
        />
        <button className="btn-small" type="submit">
          Send review
        </button>
      </div>
      {error && <p className="error">{error}</p>}
    </form>
  );
}

export default function Orders() {
  const { token, user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [orderData, addressData] = await Promise.all([
        api("/orders/mine", { token }),
        api("/addresses", { token }),
      ]);
      setOrders(orderData);
      setAddresses(addressData);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) load();
  }, [token, load]);

  const advance = async (order) => {
    setError("");
    try {
      const next = order.status === "paid" ? "shipped" : "delivered";
      await api(`/orders/${order._id}/status`, {
        method: "PATCH",
        token,
        body: { status: next },
      });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (!user) {
    return (
      <p>
        Please <Link to="/login">login</Link> to see your orders.
      </p>
    );
  }

  if (loading) return <p>Loading orders...</p>;

  return (
    <>
      <div className="page-head">
        <h2>My orders</h2>
        <Link className="btn btn-outline" to="/addresses">
          My addresses
        </Link>
      </div>

      {error && <p className="error">{error}</p>}
      {orders.length === 0 && !error && (
        <p className="muted">
          No orders yet. When you win an auction, or sell an item, it appears here.
        </p>
      )}

      <div className="order-list">
        {orders.map((order) => {
          const isSeller = order.seller?._id === user.id;
          const item = order.auction?.item;
          const needsAddress = order.status === "paid" && !order.address;

          return (
            <div className="order-row" key={order._id}>
              <AuctionImage
                src={item?.imageUrl}
                title={item?.title}
                className="order-img"
              />

              <div className="order-info">
                <h3>{item?.title || "Item"}</h3>
                <p className="price">{order.price.toLocaleString()}</p>
                <p className="muted">
                  {isSeller
                    ? `Sold to ${order.buyer?.name}`
                    : `Bought from ${order.seller?.name}`}
                </p>
                <p className="muted">
                  Ordered {new Date(order.createdAt).toLocaleString()}
                </p>

                <div className="order-block">
                  {order.address ? (
                    <p>
                      <strong>Deliver to:</strong> {formatAddress(order.address)}
                    </p>
                  ) : isSeller ? (
                    <p className="muted">Waiting for the buyer to choose a delivery address.</p>
                  ) : order.status !== "delivered" ? (
                    <AddressPicker
                      order={order}
                      addresses={addresses}
                      token={token}
                      onDone={load}
                    />
                  ) : null}

                  {!isSeller && order.status === "delivered" && !order.reviewed && (
                    <ReviewBox order={order} token={token} onDone={load} />
                  )}
                  {!isSeller && order.reviewed && (
                    <p className="success">You reviewed this seller. Thank you!</p>
                  )}
                </div>
              </div>

              <div className="order-side">
                <span className={`badge ${order.status}`}>{order.status}</span>
                {isSeller && NEXT_LABEL[order.status] && (
                  <button
                    onClick={() => advance(order)}
                    disabled={needsAddress}
                    title={needsAddress ? "The buyer must add a delivery address first" : ""}
                  >
                    {NEXT_LABEL[order.status]}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}