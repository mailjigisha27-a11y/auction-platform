import { useEffect, useState } from "react";
import { Routes, Route, Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { api } from "./api";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import AuctionDetail from "./pages/AuctionDetail";
import Wallet from "./pages/Wallet";
import SellItem from "./pages/SellItem";
import Orders from "./pages/Orders";
import Notifications from "./pages/Notifications";
import Addresses from "./pages/Addresses";
import Watchlist from "./pages/Watchlist";
import "./extras.css";
import "./more.css";

export default function App() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [unread, setUnread] = useState(0);
  const canSell = user && (user.role === "seller" || user.role === "admin");

  // Count unread notifications for the badge in the navbar
  useEffect(() => {
    if (!token) {
      setUnread(0);
      return undefined;
    }

    const loadCount = () => {
      api("/notifications", { token })
        .then((list) => setUnread(list.filter((n) => !n.read).length))
        .catch(() => {});
    };

    loadCount();
    const timer = setInterval(loadCount, 30000);
    return () => clearInterval(timer);
  }, [token, location.pathname]);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <>
      <nav className="navbar">
        <Link to="/" className="brand">
          BidHub
        </Link>
        <div className="nav-links">
          <Link to="/">Auctions</Link>
          {canSell && <Link to="/sell">Sell an item</Link>}
          {user ? (
            <>
              <Link to="/watchlist">Watchlist</Link>
              <Link to="/orders">Orders</Link>
              <Link to="/notifications">
                Notifications
                {unread > 0 && <span className="nav-badge">{unread}</span>}
              </Link>
              <Link to="/wallet">Wallet</Link>
              <span className="user-name">
                {user.name} ({user.role})
              </span>
              <button onClick={handleLogout}>Logout</button>
            </>
          ) : (
            <>
              <Link to="/login">Login</Link>
              <Link to="/register">Register</Link>
            </>
          )}
        </div>
      </nav>

      <main className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/auction/:id" element={<AuctionDetail />} />
          <Route path="/wallet" element={<Wallet />} />
          <Route path="/sell" element={<SellItem />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/addresses" element={<Addresses />} />
          <Route path="/watchlist" element={<Watchlist />} />
        </Routes>
      </main>
    </>
  );
}
