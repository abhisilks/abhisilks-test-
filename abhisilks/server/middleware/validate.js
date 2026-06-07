// server/middleware/validate.js — express-validator schemas for key endpoints
'use strict';
let ev;
try {
  ev = require('express-validator');
} catch {
  // express-validator not installed — provide no-op validators
  const noop = () => (req, res, next) => next();
  module.exports = {
    validateProduct: [noop()],
    validateOrder:   [noop()],
    validateReview:  [noop()],
    validateAddress: [noop()],
    validatePayment: [noop()],
    handleValidationErrors: (req, res, next) => next(),
  };
  return;
}

const { body, validationResult } = ev;
const mongoose = require('mongoose');

function isObjectId(value) {
  return mongoose.Types.ObjectId.isValid(value);
}

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
  }
  next();
};

const validateProduct = [
  body('name').trim().notEmpty().withMessage('name required').isLength({ max: 200 }).withMessage('name max 200 chars'),
  body('price').isFloat({ min: 1, max: 1000000 }).withMessage('price must be between 1 and 1000000'),
  body('category').custom(isObjectId).withMessage('category must be a valid ID'),
  body('stock').isInt({ min: 0 }).withMessage('stock must be a non-negative integer'),
  handleValidationErrors,
];

const validateOrder = [
  body('items').isArray({ min: 1 }).withMessage('items must be a non-empty array'),
  body('items.*.product').custom(isObjectId).withMessage('each item.product must be a valid ID'),
  body('items.*.quantity').isInt({ min: 1 }).withMessage('each item.quantity must be at least 1'),
  handleValidationErrors,
];

const validateReview = [
  body('productId').custom(isObjectId).withMessage('productId must be a valid ID'),
  body('orderId').custom(isObjectId).withMessage('orderId must be a valid ID'),
  body('rating').isInt({ min: 1, max: 5 }).withMessage('rating must be 1–5'),
  body('body').trim().isLength({ min: 10, max: 2000 }).withMessage('review body must be 10–2000 chars'),
  handleValidationErrors,
];

const validateAddress = [
  body('fullName').trim().notEmpty().withMessage('fullName required').isLength({ max: 100 }),
  body('phone').matches(/^[6-9]\d{9}$/).withMessage('phone must be a valid 10-digit Indian mobile number'),
  body('line1').trim().notEmpty().withMessage('line1 required').isLength({ max: 200 }),
  body('pincode').matches(/^\d{6}$/).withMessage('pincode must be a 6-digit number'),
  body('state').trim().notEmpty().withMessage('state required'),
  handleValidationErrors,
];

const validatePayment = [
  body('orderId').custom(isObjectId).withMessage('orderId must be a valid ID'),
  body('amount').isFloat({ min: 1 }).withMessage('amount must be at least 1'),
  handleValidationErrors,
];

module.exports = {
  validateProduct,
  validateOrder,
  validateReview,
  validateAddress,
  validatePayment,
  handleValidationErrors,
};
