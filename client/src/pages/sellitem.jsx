import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../AuthContext";
import AuctionImage from "../components/AuctionImage";

export default function SellItem() {
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({
    title: "",
    description: "",
    imageUrl: "",
    startingPrice: "",
    category: "",
    endTime: "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api("/categories")
      .then((data) => {
        setCategories(data);
        if (data.length > 0) {
          setForm((f) => ({ ...f, category: data[0]._id }));
        }
      })
      .catch((err) => setError(err.message));
  }, []);

  const setField = (name) => (e) => setForm({ ...form, [name]: e.target.value });

  if (!user) {
    return (
      <p>
        Please <Link to="/login">login</Link> to sell an item.
      </p>
    );
  }

  if (user.role !== "seller" && user.role !== "admin") {
    return <p>Only sellers can list items. Register a seller account to continue.</p>;
  }

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const item = await api("/items", {
        method: "POST",
        token,
        body: {
          title: form.title,
          description: form.description,
          imageUrl: form.imageUrl.trim(),
          startingPrice: Number(form.startingPrice),
          category: form.category,
        },
      });

      const auction = await api("/auctions", {
        method: "POST",
        token,
        body: {
          itemId: item._id,
          endTime: new Date(form.endTime).toISOString(),
        },
      });

      navigate(`/auction/${auction._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <h2>Sell an item</h2>
      {categories.length === 0 && (
        <p className="error">No categories yet. An admin must create one first.</p>
      )}

      <div className="sell">
        <form className="panel form-stack" onSubmit={submit}>
          <label>
            Title
            <input value={form.title} onChange={setField("title")} required />
          </label>

          <label>
            Description
            <textarea
              rows={4}
              value={form.description}
              onChange={setField("description")}
              required
            />
          </label>

          <label>
            Picture link
            <input
              placeholder="https://images.unsplash.com/..."
              value={form.imageUrl}
              onChange={setField("imageUrl")}
            />
          </label>

          <label>
            Starting price
            <input
              type="number"
              min="0"
              value={form.startingPrice}
              onChange={setField("startingPrice")}
              required
            />
          </label>

          <label>
            Category
            <select value={form.category} onChange={setField("category")} required>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            Auction ends
            <input
              type="datetime-local"
              value={form.endTime}
              onChange={setField("endTime")}
              required
            />
          </label>

          <button type="submit" disabled={saving}>
            {saving ? "Starting auction..." : "Start auction"}
          </button>
          {error && <p className="error">{error}</p>}
        </form>

        <div>
          <p className="muted">Picture preview</p>
          <AuctionImage
            src={form.imageUrl}
            title={form.title || "?"}
            className="detail-img"
          />
        </div>
      </div>
    </>
  );
}