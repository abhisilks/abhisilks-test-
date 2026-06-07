// server/services/emailService.js
const nodemailer        = require('nodemailer');
const logger            = require('../utils/logger');
const { EMAIL_CONFIGURED } = require('../config/env');

function createMailTransport() {
  return nodemailer.createTransport({
    service:            'gmail',
    auth:               { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
    connectionTimeout:  5000,
    greetingTimeout:    5000,
    socketTimeout:      10000,
  });
}

async function sendOtpEmail(email, name, otp) {
  if (!EMAIL_CONFIGURED) return { sent: false, reason: 'EMAIL_NOT_CONFIGURED' };

  const html = `
    <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:40px 32px;
                background:#FDFAF6;border-radius:20px;border:1px solid #F4E4CC">
      <h2 style="color:#E8272A;margin:0 0 4px">AbhiSilks™</h2>
      <p style="color:#555;margin:0 0 28px">Hello <strong>${name}</strong>, your verification code:</p>
      <div style="font-size:52px;font-weight:900;letter-spacing:14px;color:#1E2028;
                  text-align:center;background:#fff;border-radius:16px;padding:24px 0;
                  border:2px solid #F4E4CC;margin-bottom:28px">${otp}</div>
      <p style="color:#991B1B;font-size:13px">🔒 Never share this OTP. Expires in 10 minutes.</p>
    </div>`;

  try {
    const mailer = createMailTransport();
    await Promise.race([
      mailer.sendMail({
        from:    `"AbhiSilks™" <${process.env.EMAIL_USER}>`,
        to:      email,
        subject: `${otp} — Your AbhiSilks Verification Code`,
        html,
      }),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('SMTP_TIMEOUT')), 8000)
      ),
    ]);
    return { sent: true };
  } catch (err) {
    const reason =
      err.message === 'SMTP_TIMEOUT' ? 'SMTP_TIMEOUT' :
      err.code    === 'EAUTH'        ? 'AUTH_FAILED'  : 'UNKNOWN';
    logger.error(`📧 Email failed [${reason}]: ${err.message}`);
    return { sent: false, reason };
  }
}

// ── Shared send helper ────────────────────────────────────────────────────────
async function sendEmail({ to, subject, html, text }) {
  if (!EMAIL_CONFIGURED) {
    logger.warn(`[Email] Not configured — skipping email to ${to}: ${subject}`);
    return { success: false, reason: 'EMAIL_NOT_CONFIGURED' };
  }
  try {
    const mailer = createMailTransport();
    const info = await Promise.race([
      mailer.sendMail({
        from:    `"AbhiSilks™" <${process.env.EMAIL_USER}>`,
        to, subject, html, text,
      }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('SMTP_TIMEOUT')), 10000)),
    ]);
    logger.info(`[Email] Sent "${subject}" to ${to}`);
    return { success: true, messageId: info.messageId };
  } catch (err) {
    logger.error(`[Email] Failed "${subject}" to ${to}: ${err.message}`);
    return { success: false, reason: err.message };
  }
}

// ── Brand wrapper ─────────────────────────────────────────────────────────────
function wrap(inner) {
  return `<div style="font-family:sans-serif;max-width:560px;margin:auto;padding:32px;
    background:#FDFAF6;border-radius:16px;border:1px solid #F4E4CC">
    <h2 style="color:#E8272A;margin:0 0 20px">AbhiSilks™</h2>
    ${inner}
    <hr style="margin:28px 0;border:none;border-top:1px solid #F4E4CC"/>
    <p style="color:#999;font-size:12px">AbhiSilks — Traditional Indian Silk Sarees<br/>
    Need help? WhatsApp us or visit <a href="https://abhisilks.com" style="color:#E8272A">abhisilks.com</a></p>
  </div>`;
}

// ── Templates ─────────────────────────────────────────────────────────────────

function sendOrderConfirmation(order, customer) {
  const subject = `Order #${order.orderNumber || order._id} confirmed — AbhiSilks`;
  const html = wrap(`
    <p>Hello <strong>${customer.name || 'valued customer'}</strong>,</p>
    <p>Your order has been confirmed! We're preparing your sarees with love.</p>
    <table style="width:100%;border-collapse:collapse;margin:16px 0">
      <tr><td style="color:#888;padding:4px 0">Order Number</td><td><strong>#${order.orderNumber || order._id}</strong></td></tr>
      <tr><td style="color:#888;padding:4px 0">Amount</td><td><strong>₹${order.totalAmount || ''}</strong></td></tr>
      <tr><td style="color:#888;padding:4px 0">Payment</td><td>${order.paymentMethod || 'Razorpay'}</td></tr>
    </table>
    <a href="https://abhisilks.com/tracking/${order._id}" style="display:inline-block;padding:12px 28px;
      background:#E8272A;color:#fff;border-radius:8px;text-decoration:none;font-weight:bold">
      Track Order
    </a>`);
  return sendEmail({ to: customer.email, subject, html });
}

function sendOrderShipped(order, customer, trackingInfo = {}) {
  const subject = `Your saree is on its way! — AbhiSilks #${order.orderNumber || order._id}`;
  const html = wrap(`
    <p>Hello <strong>${customer.name || 'valued customer'}</strong>,</p>
    <p>Great news — your order has been shipped! 🚚</p>
    <table style="width:100%;border-collapse:collapse;margin:16px 0">
      <tr><td style="color:#888;padding:4px 0">Order</td><td>#${order.orderNumber || order._id}</td></tr>
      ${trackingInfo.trackingNumber ? `<tr><td style="color:#888;padding:4px 0">Tracking No.</td><td>${trackingInfo.trackingNumber}</td></tr>` : ''}
      ${trackingInfo.courier ? `<tr><td style="color:#888;padding:4px 0">Courier</td><td>${trackingInfo.courier}</td></tr>` : ''}
      ${trackingInfo.expectedDate ? `<tr><td style="color:#888;padding:4px 0">Expected</td><td>${trackingInfo.expectedDate}</td></tr>` : ''}
    </table>
    <a href="https://abhisilks.com/tracking/${order._id}" style="display:inline-block;padding:12px 28px;
      background:#E8272A;color:#fff;border-radius:8px;text-decoration:none;font-weight:bold">
      Track Package
    </a>`);
  return sendEmail({ to: customer.email, subject, html });
}

function sendOrderDelivered(order, customer) {
  const subject = `Your order has been delivered — AbhiSilks`;
  const html = wrap(`
    <p>Hello <strong>${customer.name || 'valued customer'}</strong>,</p>
    <p>Your order #${order.orderNumber || order._id} has been delivered. We hope you love your sarees!</p>
    <p style="color:#666;font-size:13px">📹 <em>Tip: Record your unboxing video now — it's required for returns within 48 hours.</em></p>
    <a href="https://abhisilks.com/return/${order._id}" style="display:inline-block;margin-top:16px;padding:12px 28px;
      background:#E8272A;color:#fff;border-radius:8px;text-decoration:none;font-weight:bold">
      Leave a Review
    </a>`);
  return sendEmail({ to: customer.email, subject, html });
}

function sendReturnApproved(order, customer, returnType) {
  const subject = `Return approved — AbhiSilks #${order.orderNumber || order._id}`;
  const html = wrap(`
    <p>Hello <strong>${customer.name || 'valued customer'}</strong>,</p>
    <p>Your return request for order #${order.orderNumber || order._id} has been <strong>approved</strong>.</p>
    <p>Return type: <strong>${returnType || 'refund'}</strong></p>
    <p>Our team will contact you within 24 hours with pickup instructions.</p>
    <p style="color:#666;font-size:13px">Refunds are processed within 5–7 business days after we receive the item.</p>`);
  return sendEmail({ to: customer.email, subject, html });
}

function sendReturnRejected(order, customer, reason) {
  const subject = `Return request update — AbhiSilks #${order.orderNumber || order._id}`;
  const html = wrap(`
    <p>Hello <strong>${customer.name || 'valued customer'}</strong>,</p>
    <p>We reviewed your return request for order #${order.orderNumber || order._id}.</p>
    <p>Unfortunately, we're unable to process this return: <strong>${reason || 'does not meet return policy criteria'}</strong></p>
    <p>If you believe this is an error, please contact our support team on WhatsApp.</p>`);
  return sendEmail({ to: customer.email, subject, html });
}

function sendRefundProcessed(order, customer, amount) {
  const subject = `Refund of ₹${amount} processed — AbhiSilks`;
  const html = wrap(`
    <p>Hello <strong>${customer.name || 'valued customer'}</strong>,</p>
    <p>Your refund of <strong>₹${amount}</strong> for order #${order.orderNumber || order._id} has been processed.</p>
    <p style="color:#666">Funds will appear in your account within 5–7 business days depending on your bank.</p>
    <p>Thank you for shopping with AbhiSilks. We hope to serve you again!</p>`);
  return sendEmail({ to: customer.email, subject, html });
}

function sendWelcome(customer) {
  const subject = `Welcome to AbhiSilks — Traditional Silk Sarees`;
  const html = wrap(`
    <p>Hello <strong>${customer.name || 'there'}</strong>,</p>
    <p>Welcome to AbhiSilks! We're so happy to have you here.</p>
    <p>Explore our collection of handcrafted silk sarees — from Banarasi to Kanjivaram.</p>
    <a href="https://abhisilks.com" style="display:inline-block;margin-top:16px;padding:12px 28px;
      background:#E8272A;color:#fff;border-radius:8px;text-decoration:none;font-weight:bold">
      Browse Collection
    </a>
    <p style="color:#888;font-size:13px;margin-top:24px">Questions? WhatsApp us anytime.</p>`);
  return sendEmail({ to: customer.email, subject, html });
}

function sendPasswordReset(customer, resetToken) {
  const resetUrl = `https://abhisilks.com/reset-password?token=${resetToken}`;
  const subject = `Reset your AbhiSilks password`;
  const html = wrap(`
    <p>Hello <strong>${customer.name || 'there'}</strong>,</p>
    <p>We received a request to reset your AbhiSilks password.</p>
    <a href="${resetUrl}" style="display:inline-block;margin-top:16px;padding:12px 28px;
      background:#E8272A;color:#fff;border-radius:8px;text-decoration:none;font-weight:bold">
      Reset Password
    </a>
    <p style="color:#E8272A;font-size:13px;margin-top:16px">⏱ This link expires in 1 hour.</p>
    <p style="color:#888;font-size:13px">If you didn't request this, you can safely ignore this email.</p>`);
  return sendEmail({ to: customer.email, subject, html });
}

function sendLowStockAlert(products) {
  const ownerEmail = process.env.OWNER_EMAIL_ALERTS || process.env.OWNER_EMAIL;
  if (!ownerEmail) return Promise.resolve({ success: false, reason: 'no_owner_email' });
  const subject = `Low stock alert — ${products.length} product(s) — AbhiSilks`;
  const rows = products.map(p =>
    `<tr><td style="padding:6px 8px;border-bottom:1px solid #F4E4CC">${p.name}</td>
     <td style="padding:6px 8px;border-bottom:1px solid #F4E4CC;color:#E8272A">${p.stock} left</td></tr>`
  ).join('');
  const html = wrap(`
    <p>The following products are running low on stock:</p>
    <table style="width:100%;border-collapse:collapse;margin:16px 0">
      <thead><tr>
        <th style="text-align:left;padding:8px;background:#F4E4CC">Product</th>
        <th style="text-align:left;padding:8px;background:#F4E4CC">Stock</th>
      </tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <a href="https://abhisilks.com/admin/products" style="display:inline-block;padding:12px 28px;
      background:#E8272A;color:#fff;border-radius:8px;text-decoration:none;font-weight:bold">
      Manage Inventory
    </a>`);
  return sendEmail({ to: ownerEmail, subject, html });
}

module.exports = {
  sendOtpEmail,
  sendEmail,
  sendOrderConfirmation,
  sendOrderShipped,
  sendOrderDelivered,
  sendReturnApproved,
  sendReturnRejected,
  sendRefundProcessed,
  sendWelcome,
  sendPasswordReset,
  sendLowStockAlert,
};
