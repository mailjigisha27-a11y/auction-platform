import { useState } from "react";

export default function AuctionImage({ src, title, className = "" }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className={`img-fallback ${className}`}>
        <span>{(title || "?").charAt(0).toUpperCase()}</span>
      </div>
    );
  }

  return (
    <img
      className={className}
      src={src}
      alt={title}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}