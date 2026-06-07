// server/controllers/adminController.js
const Product = require('../models/Product');
const Order   = require('../models/Order');
const User    = require('../models/User');
const Return  = require('../models/Return');

// GET /api/admin/stats
const getStats = async (req, res, next) => {
  try {
    const [totalProducts, totalOrders, totalUsers, orders, pendingReturns] = await Promise.all([
      Product.countDocuments(),
      Order.countDocuments(),
      User.countDocuments({ role: 'customer' }),
      Order.find({}, 'totalAmount status createdAt').lean(),
      Return.countDocuments({ returnStatus: 'pending' }),
    ]);

    const totalRevenue = orders
      .filter(o => o.status !== 'cancelled')
      .reduce((s, o) => s + o.totalAmount, 0);

    const statusCounts = orders.reduce((acc, o) => {
      acc[o.status] = (acc[o.status] || 0) + 1;
      return acc;
    }, {});

    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const s = new Date(d.setHours(0, 0, 0, 0));
      const e = new Date(d.setHours(23, 59, 59, 999));
      const dayOrders = orders.filter(o => o.createdAt >= s && o.createdAt <= e);
      last7Days.push({
        date:    s.toLocaleDateString('en-IN', { weekday: 'short' }),
        orders:  dayOrders.length,
        revenue: dayOrders.reduce((a, o) => a + o.totalAmount, 0),
      });
    }

    return res.json({
      totalProducts,
      totalOrders,
      totalUsers,
      totalRevenue,
      statusCounts,
      last7Days,
      pendingReturns,
    });
  } catch (err) { next(err); }
};

module.exports = { getStats };
