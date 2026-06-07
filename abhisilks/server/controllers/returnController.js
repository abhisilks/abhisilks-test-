// server/controllers/returnController.js
const Order  = require('../models/Order');
const Return = require('../models/Return');
const { notifyAdmin, notifyUser } = require('../sockets');

// POST /api/returns
const createReturn = async (req, res, next) => {
  try {
    const { orderId, reason, agreedToTerms } = req.body;
    if (!orderId || !reason)
      return res.status(400).json({ message: 'Order ID and reason are required' });
    if (!agreedToTerms || agreedToTerms === 'false')
      return res.status(400).json({ message: 'You must agree to return terms & conditions' });

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.user?.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Access denied' });
    if (order.status !== 'delivered')
      return res.status(400).json({ message: 'Only delivered orders can be returned' });
    if (!order.isUnboxed) {
      return res.status(400).json({
        message: 'You must submit your unboxing video before requesting a return.',
        code:    'UNBOXING_REQUIRED',
      });
    }

    const existingReturn = await Return.findOne({ order: orderId });
    if (existingReturn)
      return res.status(400).json({ message: 'Return already exists for this order' });

    const conditionPath = req.files?.conditionVideo?.[0]?.filename
      ? `/uploads/videos/returns/${req.files.conditionVideo[0].filename}`
      : '';

    if (!conditionPath)
      return res.status(400).json({
        message: 'Return condition video is required. Please record it in-app.',
      });

    const ret = new Return({
      returnId:       'RET-' + Date.now(),
      order:          orderId,
      user:           req.user._id,
      orderNumber:    order.orderNumber,
      customerInfo:   order.customerInfo,
      items:          order.items,
      totalAmount:    order.totalAmount,
      reason,
      unboxingVideo:  order.unboxingVideo,
      conditionVideo: conditionPath,
      agreedToTerms:  true,
      refundAmount:   order.totalAmount,
    });
    await ret.save();

    notifyAdmin('return:new', {
      returnId:    ret._id,
      orderNumber: ret.orderNumber,
      customer:    ret.customerInfo?.name,
      reason,
    });

    return res.status(201).json(ret);
  } catch (err) { next(err); }
};

// GET /api/returns  (admin)
const getReturns = async (req, res, next) => {
  try {
    return res.json(await Return.find().sort({ createdAt: -1 }).lean());
  } catch (err) { next(err); }
};

// GET /api/returns/my-returns
const getMyReturns = async (req, res, next) => {
  try {
    return res.json(await Return.find({ user: req.user._id }).sort({ createdAt: -1 }).lean());
  } catch (err) { next(err); }
};

// PUT /api/returns/:id  (admin)
const updateReturn = async (req, res, next) => {
  try {
    const { adminAction, adminNotes, returnStatus, courierName, trackingNumber, refundAmount } = req.body;
    const update = { updatedAt: new Date() };

    if (returnStatus)              update.returnStatus   = returnStatus;
    if (adminNotes !== undefined)  update.adminNotes     = adminNotes;
    if (courierName)               update.courierName    = courierName;
    if (trackingNumber)            update.trackingNumber = trackingNumber;
    if (refundAmount !== undefined) update.refundAmount  = refundAmount;

    if (adminAction === 'accepted') { update.adminAction = 'accepted'; update.returnStatus = 'approved'; }
    if (adminAction === 'rejected') { update.adminAction = 'rejected'; update.returnStatus = 'rejected'; }

    const ret = await Return.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!ret) return res.status(404).json({ message: 'Return not found' });

    if (ret.user && (adminAction === 'accepted' || adminAction === 'rejected')) {
      notifyUser(ret.user.toString(), 'return:update', {
        returnId:    ret._id,
        orderNumber: ret.orderNumber,
        status:      ret.returnStatus,
        action:      ret.adminAction,
        adminNotes:  ret.adminNotes,
        message:     adminAction === 'accepted'
          ? `✅ Return for order ${ret.orderNumber} ACCEPTED. Refund in 5–7 business days.`
          : `❌ Return for order ${ret.orderNumber} REJECTED. ${ret.adminNotes ? 'Reason: ' + ret.adminNotes : ''}`,
      });
    }

    return res.json(ret);
  } catch (err) { next(err); }
};

module.exports = { createReturn, getReturns, getMyReturns, updateReturn };
