import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../AuthContext";

const EMPTY = { line1: "", city: "", state: "", pincode: "", phone: "" };

export default function Addresses() {
  const { token, user } = useAuth();
  const [list, setList] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const data = await api("/addresses", { token });
      setList(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) load();
  }, [token, load]);

  const setField = (name) => (e) => setForm({ ...form, [name]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      await api("/addresses", { method: "POST", token, body: form });
      setForm(EMPTY);
      setMessage("Address saved");
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (id) => {
    setError("");
    setMessage("");
    try {
      await api(`/addresses/${id}`, { method: "DELETE", token });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (!user) {
    return (
      <p>
        Please <Link to="/login">login</Link> to manage your addresses.
      </p>
    );
  }

  return (
    <>
      <div className="page-head">
        <h2>My addresses</h2>
        <Link className="btn btn-outline" to="/orders">
          Back to orders
        </Link>
      </div>

      <form className="panel address-form" onSubmit={save}>
        <input
          className="wide"
          placeholder="Address (house number, street, area)"
          value={form.line1}
          onChange={setField("line1")}
          required
        />
        <input placeholder="City" value={form.city} onChange={setField("city")} required />
        <input placeholder="State" value={form.state} onChange={setField("state")} required />
        <input
          placeholder="Pincode"
          value={form.pincode}
          onChange={setField("pincode")}
          required
        />
        <input placeholder="Phone" value={form.phone} onChange={setField("phone")} required />
        <div className="wide">
          <button type="submit">Save address</button>
        </div>
      </form>

      {message && <p className="success">{message}</p>}
      {error && <p className="error">{error}</p>}

      {loading && <p>Loading...</p>}
      {!loading && list.length === 0 && (
        <p className="muted" style={{ marginTop: 16 }}>
          No saved addresses yet.
        </p>
      )}

      <div className="address-grid">
        {list.map((a) => (
          <div className="address-card" key={a._id}>
            <p>
              <strong>{a.line1}</strong>
            </p>
            <p>
              {a.city}, {a.state} {a.pincode}
            </p>
            <p className="muted">Phone: {a.phone}</p>
            <button className="btn-small btn-danger" onClick={() => remove(a._id)}>
              Delete
            </button>
          </div>
        ))}
      </div>
    </>
  );
}