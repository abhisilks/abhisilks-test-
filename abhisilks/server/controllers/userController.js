// server/controllers/userController.js
const bcrypt = require('bcryptjs');
const User   = require('../models/User');
const { userPayload } = require('../utils/jwt');

// PUT /api/users/profile
const updateProfile = async (req, res, next) => {
  try {
    const allowed = ['name', 'phone', 'address', 'city', 'state', 'pincode', 'avatar'];
    const update  = {};
    allowed.forEach(k => { if (req.body[k] !== undefined) update[k] = req.body[k]; });

    const user = await User.findByIdAndUpdate(req.user._id, update, { new: true }).select('-password');
    return res.json({ user: userPayload(user) });
  } catch (err) { next(err); }
};

// PUT /api/users/password
const updatePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!newPassword || newPassword.length < 6)
      return res.status(400).json({ message: 'Password must be at least 6 characters' });

    const user = await User.findById(req.user._id);
    if (user.password) {
      const ok = await bcrypt.compare(currentPassword, user.password);
      if (!ok) return res.status(400).json({ message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();
    return res.json({ message: 'Password updated' });
  } catch (err) { next(err); }
};

module.exports = { updateProfile, updatePassword };
