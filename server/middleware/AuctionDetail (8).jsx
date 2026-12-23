/* Styles for orders, notifications and the end-auction button */

button,
.btn {
  white-space: nowrap;
}

.nav-badge {
  display: inline-block;
  min-width: 20px;
  margin-left: 6px;
  padding: 1px 6px;
  border-radius: 999px;
  background: #c79a3b;
  color: #10281f;
  font-size: 12px;
  font-weight: 700;
  text-align: center;
}

.page-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.page-head h2 {
  margin: 0;
}

.order-list,
.note-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.order-row {
  display: grid;
  grid-template-columns: 120px 1fr auto;
  gap: 18px;
  align-items: center;
  background: #fff;
  border: 1px solid #dfe3dc;
  border-radius: 14px;
  padding: 14px;
}

.order-img {
  width: 120px;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  border-radius: 10px;
  display: block;
}

.order-row .img-fallback.order-img {
  font-size: 40px;
  border-radius: 10px;
}

.order-info h3 {
  margin: 0 0 4px;
  font-size: 20px;
}

.order-info p {
  margin: 2px 0;
}

.order-side {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
}

.badge.paid {
  background: #fdf0cc;
  color: #7a5a0b;
}

.badge.shipped {
  background: #dbe8fb;
  color: #1e3a8a;
}

.badge.delivered {
  background: #d6f0e0;
  color: #14532d;
}

.note-row {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  background: #fff;
  border: 1px solid #dfe3dc;
  border-radius: 12px;
  padding: 14px 16px;
}

.note-row.unread {
  border-left: 5px solid #c79a3b;
}

.note-row p {
  margin: 0;
}

.note-time {
  color: #5b6b63;
  font-size: 13px;
  white-space: nowrap;
}

.btn-danger {
  background: #9b2c2c;
  color: #fff;
}

.btn-danger:hover {
  background: #7f2020;
  color: #fff;
}

.winner-line {
  font-weight: 600;
  color: #1f6b45;
}

@media (max-width: 700px) {
  .order-row {
    grid-template-columns: 1fr;
  }

  .order-side {
    align-items: flex-start;
  }
}
