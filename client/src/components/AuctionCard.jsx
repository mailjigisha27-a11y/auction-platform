import { Link } from 'react-router-dom';
import Countdown from './Countdown';
import { money } from '../api';

export default function AuctionCard({ a }) {
  return (
    <Link to={`/auction/${a._id}`} className="card">
      <img src={a.imageUrl || 'https://placehold.co/400x260?text=No+Image'} alt={a.title} />
      <div className="card-body">
        <h3>{a.title}</h3>
        <p className="price">{money(a.currentPrice)}</p>
        <p className="muted">{a.bidCount} bids · <Countdown end={a.endTime} /></p>
      </div>
    </Link>
  );
}
