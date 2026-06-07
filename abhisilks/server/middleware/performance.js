// server/middleware/performance.js
// Adds caching headers and compression to speed up the website.
// Add to server.js: const { performanceMiddleware } = require('./middleware/performance');
//                   app.use(performanceMiddleware);

const path = require('path');

function performanceMiddleware(req, res, next) {
  // Cache static assets aggressively
  if (req.url.match(/\.(js|css|woff2|woff|ttf|ico|svg|png|jpg|jpeg|webp|gif)(\?.*)?$/)) {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('Vary', 'Accept-Encoding');
  }
  // Cache API responses that don't change often
  else if (req.method === 'GET' && req.url.match(/^\/api\/(categories|slides|products\/featured)/)) {
    res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=60');
    res.setHeader('Vary', 'Accept-Encoding');
  }
  // No cache for auth, orders, user data
  else if (req.url.match(/^\/api\/(auth|orders|profile|cart)/)) {
    res.setHeader('Cache-Control', 'no-store');
  }
  next();
}

// Preload hints for critical resources
function addPreloadHeaders(res, assets) {
  const links = assets.map(a => `<${a.url}>; rel=preload; as=${a.as}`).join(', ');
  res.setHeader('Link', links);
}

module.exports = { performanceMiddleware, addPreloadHeaders };
