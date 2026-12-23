import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../AuthContext";

export default function Wallet() {
  const { token, user } = useAuth();
  const [wallet, setWallet] = useState(null);
  const [history, setHistory] = useState([]);
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await api("/wallet/me", { token });
      setWallet(data.wallet);
      setHistory(data.history);
    } catch (err) {
      setError(err.message);
    }
  }, [token]);

  useEffect(() => {
    if (token) load();
  }, [token, load]);

  const deposit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");
    try {
      await api("/wallet/deposit", {
        method: "POST",
        token,
        body: { amount: Number(amount) },
      });
      setMessage("Deposit successful");
      setAmount("");
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (!user) {
    return (
      <p>
        Please <Link to="/login">login</Link> to see your wallet.
      </p>
    );
  }

  return (
    <>
      <h2>My Wallet</h2>
      {wallet && (
        <div className="card">
          <p className="price">Available balance: {wallet.balance}</p>
          <p>Held for bids: {wallet.heldBalance}</p>
        </div>
      )}

      <div className="card" style={{ marginTop: 16 }}>
        <h3>Add test money</h3>
        <form onSubmit={deposit} className="inline-form">
          <input
            type="number"
            placeholder="Amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
          <button type="submit">Deposit</button>
        </form>
        {message && <p className="success">{message}</p>}
        {error && <p className="error">{error}</p>}
      </div>

      <h3>Recent wallet activity</h3>
      {history.length === 0 && <p>No activity yet.</p>}
      <table>
        <thead>
          <tr>
            <th>Type</th>
            <th>Amount</th>
            <th>Note</th>
            <th>Time</th>
          </tr>
        </thead>
        <tbody>
          {history.map((h) => (
            <tr key={h._id}>
              <td>{h.type}</td>
              <td>{h.amount}</td>
              <td>{h.note}</td>
              <td>{new Date(h.createdAt).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}