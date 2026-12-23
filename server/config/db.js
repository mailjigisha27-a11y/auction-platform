const mongoose = require('mongoose');

module.exports = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('MongoDB connected');
  // Make sure every collection + index exists before any transaction runs
  require('../models');
  for (const m of Object.values(mongoose.models)) {
    try { await m.createCollection(); } catch (e) { /* already exists */ }
    await m.init();
  }
};
