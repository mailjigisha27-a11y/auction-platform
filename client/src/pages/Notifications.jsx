import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../AuthContext";

export default function Notifications() {
  const { token, user } = useAuth();
  const [list, setList] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const data = await api("/notifications", { token });
      setList(data);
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

  const markAllRead = async () => {
    try {
      await api("/notifications/read-all", { method: "PATCH", token });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (!user) {
    return (
      <p>
        Please <Link to="/login">login</Link> to see your notifications.
      </p>
    );
  }

  if (loading) return <p>Loading notifications...</p>;

  const hasUnread = list.some((n) => !n.read);

  return (
    <>
      <div className="page-head">
        <h2>Notifications</h2>
        {hasUnread && <button onClick={markAllRead}>Mark all as read</button>}
      </div>

      {error && <p className="error">{error}</p>}
      {list.length === 0 && !error && (
        <p className="muted">Nothing yet. You will see messages here when you are outbid or win an auction.</p>
      )}

      <div className="note-list">
        {list.map((n) => (
          <div className={`note-row ${n.read ? "" : "unread"}`} key={n._id}>
            <p>
              {n.auction ? (
                <Link to={`/auction/${n.auction}`}>{n.message}</Link>
              ) : (
                n.message
              )}
            </p>
            <span className="note-time">{new Date(n.createdAt).toLocaleString()}</span>
          </div>
        ))}
      </div>
    </>
  );
}