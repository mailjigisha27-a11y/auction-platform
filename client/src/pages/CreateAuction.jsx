import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { errMsg } from '../api';

export default function CreateAuction() {
  const nav = useNavigate();
  const [categories, setCategories] = useState([]);
  const [err, setErr] = useState('');
  const [f, setF] = useState({ title: '', description: '', imageUrl: '', category: '', startingPrice: '', reservePrice: '', minIncrement: 10, endTime: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  useEffect(() => { api.get('/categories').then((r) => setCategories(r.data)); }, []);

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      const { data } = await api.post('/auctions', { ...f, endTime: new Date(f.endTime).toISOString() });
      nav(`/auction/${data._id}`);
    } catch (e) { setErr(errMsg(e)); }
  };

  return (
    <form className="panel narrow" onSubmit={submit}>
      <h2>Create auction</h2>
      {err && <p className="error">{err}</p>}
      <input placeholder="Title" value={f.title} onChange={set('title')} required />
      <textarea placeholder="Description" rows="4" value={f.description} onChange={set('description')} />
      <input placeholder="Image URL (optional)" value={f.imageUrl} onChange={set('imageUrl')} />
      <select value={f.category} onChange={set('category')} required>
        <option value="">Select category</option>
        {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
      </select>
      <input type="number" min="1" placeholder="Starting price (₹)" value={f.startingPrice} onChange={set('startingPrice')} required />
      <input type="number" min="0" placeholder="Reserve price (₹, optional)" value={f.reservePrice} onChange={set('reservePrice')} />
      <input type="number" min="1" placeholder="Minimum bid increment (₹)" value={f.minIncrement} onChange={set('minIncrement')} />
      <label className="muted">Auction ends at</label>
      <input type="datetime-local" value={f.endTime} onChange={set('endTime')} required />
      <button className="btn">Publish auction</button>
    </form>
  );
}
