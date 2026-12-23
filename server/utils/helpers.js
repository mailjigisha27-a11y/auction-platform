const mongoose = require('mongoose');

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

// Run fn(session) inside a MongoDB transaction (auto-retries on write conflicts)
async function tx(fn) {
  const session = await mongoose.startSession();
  try {
    let out;
    await session.withTransaction(async () => { out = await fn(session); });
    return out;
  } finally {
    session.endSession();
  }
}

// Wrap async route handlers so errors become JSON responses
const wrap = (fn) => async (req, res) => {
  try { await fn(req, res); }
  catch (e) { res.status(e.status || 500).json({ message: e.message }); }
};

module.exports = { HttpError, tx, wrap };
