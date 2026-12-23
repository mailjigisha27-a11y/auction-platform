import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg, money } from '../api';
import { useAuth } from '../AuthContext';

function ReviewForm({ order, onDone }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [err, setErr] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    try { await api.post('/reviews', { orderId: order._id, rating, comment }); onDone(); }
    catch (e) { setErr(errMsg(e)); }
  };
  return (
    <form className="inline-form" onSubmit={submit}>
      <select value={rating} onChange={(e) => setRating(e.target.value)}>{[5, 4, 3, 2, 1].map((n) => <option key={n}>{n}</option>)}</select>
      <input placeholder="Comment" value={comment} onChange={(e) => setComment(e.target.value)} />
      <button className="btn small">Review seller</button>
      {err && <span className="error">{err}</span>}
    </form>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [listings, setListings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [addr, setAddr] = useState({ line1: '', city: '', state: '', pincode: '', phone: '' });
  const [err, setErr] = useState('');

  const load = () => {
    api.get('/auctions/mine/selling').then((r) => setListings(r.data));
    api.get('/orders/mine').then((r) => setOrders(r.data));
    api.get('/addresses').then((r) => setAddresses(r.data));
  };
  useEffect(() => { load(); }, []);

  const act = async (fn) => { setErr(''); try { await fn(); load(); } catch (e) { setErr(errMsg(e)); } };
  const addAddress = (e) => {
    e.preventDefault();
    act(async () => { await api.post('/addresses', addr); setAddr({ line1: '', city: '', state: '', pincode: '', phone: '' }); });
  };
  const nextStatus = { paid: 'shipped', shipped: 'delivered' };

  return (
    <>
      {err && <p className="error">{err}</p>}

      <h2>My listings</h2>
      {listings.length === 0 ? <p className="muted">You haven't listed anything.</p> : (
        <ul className="list">
          {listings.map((a) => (
            <li key={a._id}><Link to={`/auction/${a._id}`}>{a.title}</Link><b>{money(a.currentPrice)}</b><span className="muted">{a.status} · {a.bidCount} bids</span></li>
          ))}
        </ul>
      )}

      <h2>My orders</h2>
      {orders.length === 0 ? <p className="muted">No orders yet.</p> : (
        <ul className="list">
          {orders.map((o) => {
            const isBuyer = o.buyer._id === user.id;
            return (
              <li key={o._id} className="order">
                <div>
                  <b>{o.auction?.title}</b> — {money(o.amount)} <span className="tag">{o.status}</span>
                  <div className="muted">{isBuyer ? `Seller: ${o.seller.name}` : `Buyer: ${o.buyer.name}`}</div>
                  {o.address && <div className="muted">Ship to: {o.address.line1}, {o.address.city}, {o.address.state} {o.address.pincode} ({o.address.phone})</div>}
                </div>
                <div>
                  {isBuyer && !o.address && (
                    <select defaultValue="" onChange={(e) => e.target.value && act(() => api.patch(`/orders/${o._id}/address`, { addressId: e.target.value }))}>
                      <option value="">Choose delivery address</option>
                      {addresses.map((a) => <option key={a._id} value={a._id}>{a.line1}, {a.city}</option>)}
                    </select>
                  )}
                  {!isBuyer && nextStatus[o.status] && (
                    <button className="btn small" onClick={() => act(() => api.patch(`/orders/${o._id}/status`, { status: nextStatus[o.status] }))}>Mark {nextStatus[o.status]}</button>
                  )}
                  {isBuyer && o.status === 'delivered' && !o.reviewed && <ReviewForm order={o} onDone={load} />}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <h2>My addresses</h2>
      <ul className="list">
        {addresses.map((a) => <li key={a._id}>{a.line1}, {a.city}, {a.state} {a.pincode} · {a.phone}</li>)}
      </ul>
      <form className="panel" onSubmit={addAddress}>
        <input placeholder="Address line" value={addr.line1} onChange={(e) => setAddr({ ...addr, line1: e.target.value })} required />
        <input placeholder="City" value={addr.city} onChange={(e) => setAddr({ ...addr, city: e.target.value })} required />
        <input placeholder="State" value={addr.state} onChange={(e) => setAddr({ ...addr, state: e.target.value })} required />
        <input placeholder="Pincode" value={addr.pincode} onChange={(e) => setAddr({ ...addr, pincode: e.target.value })} required />
        <input placeholder="Phone" value={addr.phone} onChange={(e) => setAddr({ ...addr, phone: e.target.value })} required />
        <button className="btn">Add address</button>
      </form>
    </>
  );
}
