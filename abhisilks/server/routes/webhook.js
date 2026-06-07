// server/routes/webhook.js
// Meta webhook endpoints — WhatsApp + Instagram inbound messages.
// Raw body required for signature verification (handled by server.js middleware).
const router = require('express').Router();
const ctrl   = require('../controllers/webhookController');

// Meta webhook verification challenge (GET)
router.get( '/whatsapp',  ctrl.verifyWebhook);
router.get( '/instagram', ctrl.verifyWebhook);

// Inbound message events (POST)
router.post('/whatsapp',  ctrl.handleWhatsApp);
router.post('/instagram', ctrl.handleInstagram);

module.exports = router;
