// server/services/deliveryService.js
// Estimates delivery days based on pincode zone and courier.
// Uses India Post zone logic. Replace with courier API when you upgrade.

const INDIAN_FESTIVAL_BLACKOUTS = [
  // Format: 'MM-DD'  (repeating annual holidays)
  '01-26', // Republic Day
  '08-15', // Independence Day
  '10-02', // Gandhi Jayanti
  // Add more: Diwali dates change yearly — handle dynamically below
];

// India Post approximate days by zone
const ZONE_DAYS = {
  same_city:   2,
  same_state:  4,
  adjacent:    6,
  rest_india:  8,
  remote:      12, // NE states, J&K, Andaman etc.
};

const REMOTE_PREFIXES = ['79','78','77','74','73','72','71','19','18','17','16','74','19'];
const NE_PREFIXES = ['78','79','83','97','96','95','92','97'];

function getPincodePrefix(pincode) {
  return pincode?.slice(0, 2) || '';
}

function getZone(fromPincode, toPincode) {
  if (!fromPincode || !toPincode) return 'rest_india';
  const from = fromPincode.slice(0, 2);
  const to   = toPincode.slice(0, 2);
  // Same pincode prefix = same city/district
  if (from === to) return 'same_city';
  // Same state (rough: same first digit = broad region)
  if (from[0] === to[0]) return 'same_state';
  // Remote/NE
  if (NE_PREFIXES.includes(to)) return 'remote';
  // Adjacent states (rough heuristic)
  const diff = Math.abs(parseInt(from) - parseInt(to));
  if (diff <= 5) return 'adjacent';
  return 'rest_india';
}

function isHoliday(date) {
  const mmdd = `${String(date.getMonth() + 1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
  return INDIAN_FESTIVAL_BLACKOUTS.includes(mmdd);
}

function addBusinessDays(startDate, days) {
  const date = new Date(startDate);
  let added = 0;
  while (added < days) {
    date.setDate(date.getDate() + 1);
    const dow = date.getDay();
    if (dow !== 0 && !isHoliday(date)) added++; // skip Sundays + holidays
  }
  return date;
}

/**
 * Estimate delivery for a customer.
 * @param {string} customerPincode
 * @param {boolean} inStock - is product with owner (true) or weaver (false)?
 * @param {number} weaverDispatchDays - how many days weaver needs to dispatch (0 if in stock)
 * @param {string} ownerPincode - defaults to Hyderabad
 * @param {string} weaverPincode - required if inStock=false
 */
function estimateDelivery({
  customerPincode,
  inStock = true,
  weaverDispatchDays = 0,
  ownerPincode = '500001',
  weaverPincode = '',
}) {
  const today = new Date();

  // Step 1: dispatch readiness
  let dispatchDate = new Date(today);
  if (!inStock && weaverDispatchDays > 0) {
    dispatchDate = addBusinessDays(today, weaverDispatchDays);
  } else {
    // In stock: same day dispatch if ordered before 2 PM, else next day
    const hour = today.getHours();
    if (hour >= 14) dispatchDate = addBusinessDays(today, 1);
  }

  // Step 2: transit days
  const shipFrom = inStock ? ownerPincode : weaverPincode || ownerPincode;
  const zone = getZone(shipFrom, customerPincode);
  const transitDays = ZONE_DAYS[zone] || ZONE_DAYS.rest_india;

  // Step 3: estimated delivery date
  const estimatedDate = addBusinessDays(dispatchDate, transitDays);
  const totalDays = Math.round((estimatedDate - today) / (1000 * 60 * 60 * 24));

  return {
    estimatedDate,
    estimatedDays: totalDays,
    transitDays,
    dispatchDate,
    zone,
    inStock,
    courierUsed: 'India Post',
    label: formatDeliveryLabel(estimatedDate, totalDays),
  };
}

function formatDeliveryLabel(estimatedDate, days) {
  const now = new Date();
  const diffDays = Math.round((estimatedDate - now) / (1000 * 60 * 60 * 24));
  const opts = { day: 'numeric', month: 'short' };
  const dateStr = estimatedDate.toLocaleDateString('en-IN', opts);
  if (diffDays <= 2) return `⚡ Express — by ${dateStr}`;
  if (diffDays <= 5) return `🚚 Standard — by ${dateStr}`;
  return `📦 Delivery by ${dateStr}`;
}

// ── GROUP 9: skyvern courier tracking scraper ─────────────────────────────────
// Uses skyvern browser automation when courier API is unavailable.
const SKYVERN_URL = process.env.SKYVERN_URL || 'http://localhost:8000';

async function isSkyvernAvailable() {
  try {
    const res = await fetch(`${SKYVERN_URL}/api/v1/health`, { signal: AbortSignal.timeout(3000) });
    return res.ok;
  } catch { return false; }
}

async function trackDelivery(courierName, trackingNumber) {
  // Try courier API first (placeholder — add real courier APIs as needed)
  const courierUrls = {
    'india_post': `https://www.indiapost.gov.in/_layouts/15/DOP.Portal.Tracking/TrackConsignment.aspx?ConsignmentNo=${trackingNumber}`,
    'delhivery':  `https://www.delhivery.com/track/package/${trackingNumber}`,
    'bluedart':   `https://www.bluedart.com/tracking`,
    'dtdc':       `https://www.dtdc.in/tracking.asp`,
    'ecom_express': `https://ecomexpress.in/tracking`,
  };

  const logger = require('../utils/logger');
  const trackUrl = courierUrls[courierName?.toLowerCase().replace(/\s+/, '_')] || null;

  if (!trackUrl) {
    return { available: false, reason: 'courier_not_supported', courierName, trackingNumber };
  }

  // Try skyvern scraping
  const skyvernUp = await isSkyvernAvailable();
  if (!skyvernUp) {
    return { available: false, reason: 'skyvern_offline', courierName, trackingNumber };
  }

  try {
    const res = await fetch(`${SKYVERN_URL}/api/v1/tasks`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({
        url:    trackUrl,
        goal:   `Find the current delivery status and location for tracking number ${trackingNumber}`,
        data_extraction_goal: 'Extract: current status, current location, estimated delivery date',
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) return { available: false, reason: 'skyvern_api_error' };
    const data = await res.json().catch(() => ({}));
    return {
      available:    true,
      taskId:       data.task_id,
      status:       'pending',
      courierName,
      trackingNumber,
      message:      'Tracking initiated — check back in 30 seconds',
    };
  } catch (err) {
    logger.warn(`[Delivery] Skyvern tracking error: ${err.message}`);
    return { available: false, reason: err.message };
  }
}

module.exports = { estimateDelivery, formatDeliveryLabel, trackDelivery, isSkyvernAvailable };
