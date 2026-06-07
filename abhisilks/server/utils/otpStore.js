// server/utils/otpStore.js

const store = new Map();

// Auto-purge expired entries every 15 minutes
setInterval(() => {
  const now = Date.now();
  for (const [email, entry] of store.entries()) {
    if (now > entry.expires) store.delete(email);
  }
}, 15 * 60 * 1000);

const set = (email, data) => store.set(email.toLowerCase().trim(), data);
const get = (email)       => store.get(email.toLowerCase().trim());
const del = (email)       => store.delete(email.toLowerCase().trim());

module.exports = { set, get, del };
