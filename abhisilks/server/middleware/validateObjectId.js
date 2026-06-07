// server/middleware/validateObjectId.js — guard against invalid MongoDB ObjectId params
'use strict';
const mongoose = require('mongoose');

const validateObjectId = (req, res, next) => {
  const id = req.params.id;
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: 'Invalid ID format' });
  }
  next();
};

module.exports = { validateObjectId };
