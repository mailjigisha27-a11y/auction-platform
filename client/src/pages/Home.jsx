import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import Countdown from "../components/Countdown";
import AuctionImage from "../components/AuctionImage";

const ORDER = { active: 0, upcoming: 1, ended: 2, cancelled: 3 };

export default function Home() {
  const [auctions, setAuctions] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");

  useEffect(() => {
    api("/auctions")
      .then((data) => setAuctions(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  // The list comes sorted by end time, so the first active one ends soonest
  const featured = useMemo(
    () => auctions.find((a) => a.status === "active"),
    [auctions]
  );

  const categories = useMemo(() => {
    const names = auctions.map((a) => a.item?.category?.name).filter(Boolean);
    return ["All", ...new Set(names)];
  }, [auctions]);

  const visible = auctions
    .filter((a) => {
      const inCategory = category === "All" || a.item?.category?.name === category;
      const inSearch = (a.item?.title || "")
        .toLowerCase()
        .includes(search.toLowerCase());
      return inCategory && inSearch;
    })
    .sort(
      (x, y) =>
        ORDER[x.status] - ORDER[y.status] ||
        new Date(x.endTime) - new Date(y.endTime)
    );

  if (loading) return <p>Loading auctions...</p>;
  if (error) return <p className="error">{error}</p>;

  return (
    <>
      {featured ? (
        <section className="hero">
          <div className="hero-text">
            <p className="hero-cat">{featured.item?.category?.name}</p>
            <h1>{featured.item?.title}</h1>
            <div>
              <p className="hero-label">Closes in</p>
              <Countdown endTime={featured.endTime} big />
            </div>
            <p className="hero-bid">
              Current bid <strong>{featured.currentPrice.toLocaleString()}</strong>
            </p>
            <div>
              <Link className="btn" to={`/auction/${featured._id}`}>
                Place a bid
              </Link>
            </div>
          </div>
          <div className="hero-media">
            <AuctionImage
              src={featured.item?.imageUrl}
              title={featured.item?.title}
              className="hero-img"
            />
          </div>
        </section>
      ) : (
        <section className="hero hero-empty">
          <div className="hero-text">
            <h1>No live auctions right now</h1>
            <p className="hero-cat">Check back soon, or list something yourself.</p>
            <div>
              <Link className="btn" to="/sell">
                Sell an item
              </Link>
            </div>
          </div>
        </section>
      )}

      <div className="toolbar">
        <div className="chips">
          {categories.map((name) => (
            <button
              key={name}
              className={`chip ${category === name ? "active" : ""}`}
              onClick={() => setCategory(name)}
            >
              {name}
            </button>
          ))}
        </div>
        <input
          className="search"
          placeholder="Search auctions"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {visible.length === 0 && <p className="muted">No auctions match your search.</p>}

      <div className="grid">
        {visible.map((a) => (
          <Link className="card-auction" key={a._id} to={`/auction/${a._id}`}>
            <AuctionImage
              src={a.item?.imageUrl}
              title={a.item?.title}
              className="card-img"
            />
            <div className="card-body">
              <h3>{a.item?.title}</h3>
              <p className="muted">{a.item?.category?.name}</p>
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
        ))}
      </div>
    </>
  );
}