// server/config/db.js
// Override DNS to bypass broken local resolver (127.0.0.1 ghost entry on Windows)
require('dns').setServers(['8.8.8.8', '8.8.4.4']);
const mongoose = require('mongoose');
const logger   = require('../utils/logger');

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      maxPoolSize:       10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS:  45000,
    });
    logger.info('✅ MongoDB connected');
  } catch (err) {
    logger.error(`❌ MongoDB connection FAILED: ${err.message}`);
    logger.error('   Check MONGODB_URI in environment variables.');
    process.exit(1);
  }
};

module.exports = connectDB;
