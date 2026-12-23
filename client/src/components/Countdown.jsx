import { useEffect, useState } from "react";

const pad = (n) => String(n).padStart(2, "0");

export default function Countdown({ endTime, big = false }) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const left = new Date(endTime).getTime() - now;

  if (left <= 0) {
    return <span className="countdown ended">Auction ended</span>;
  }

  const total = Math.floor(left / 1000);
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;

  return (
    <span className={`countdown ${big ? "big" : ""}`}>
      {d > 0 ? `${d}d ` : ""}
      {pad(h)}h {pad(m)}m {pad(s)}s
    </span>
  );
}