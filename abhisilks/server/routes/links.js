// server/routes/links.js — Section A6: Android App Links verification
'use strict';
const router = require('express').Router();

// GET /.well-known/assetlinks.json
// Replace sha256_cert_fingerprints with your actual APK signing certificate fingerprint
router.get('/assetlinks.json', (req, res) => {
  res.json([{
    relation: ['delegate_permission/common.handle_all_urls'],
    target: {
      namespace:               'android_app',
      package_name:            'com.abhisilks.app',
      sha256_cert_fingerprints: [
        process.env.ANDROID_CERT_FINGERPRINT || 'AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99',
      ],
    },
  }]);
});

module.exports = router;
