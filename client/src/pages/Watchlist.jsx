import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../AuthContext";
import AuctionImage from "../components/AuctionImage";
import Countdown from "../components/Countdown";

export default function Watchlist() {
  const { token, user } = useAuth();
  const [list, setList] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const data = await api("/watchlist", { token });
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

  const remove = async (auctionId) => {
    try {
      await api(`/watchlist/${auctionId}`, { method: "DELETE", token });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (!user) {
    return (
      <p>
        Please <Link to="/login">login</Link> to see your watchlist.
      </p>
    );
  }

  if (loading) return <p>Loading watchlist...</p>;

  return (
    <>
      <div className="page-head">
        <h2>My watchlist</h2>
      </div>

      {error && <p className="error">{error}</p>}
      {list.length === 0 && !error && (
        <p className="muted">
          You are not watching any auctions yet. Open an auction and click Watch.
        </p>
      )}

      <div className="grid">
        {list.map((w) => {
          const a = w.auction;
          return (
            <div className="card-auction watch-grid-card" key={w._id}>
              <Link to={`/auction/${a._id}`} style={{ textDecoration: "none" }}>
                <AuctionImage
                  src={a.item?.imageUrl}
                  title={a.item?.title}
                  className="card-img"
                />
                <div className="card-body">
                  <h3>{a.item?.title}</h3>
                  <div className="price-row">
                    <span className="muted">Current bid</span>
                    <span className="price">{a.currentPrice.toLocaleString()}</span>
                  </div>
                  <div className="card-foot">
                    <span className={`badge ${a.status}`}>{a.status}</span>
                    {a.status === "active" && <Countdown endTime={a.endTime} />}
                  </div>
                </div>
              </Link>
              <button
                className="btn-small btn-outline remove-watch"
                onClick={() => remove(a._id)}
              >
                Stop watching
              </button>
            </div>
          );
        })}
      </div>
    </>
  );
}