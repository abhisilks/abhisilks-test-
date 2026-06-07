// server/services/priceIntelService.js
// Silent competitor price monitoring via browser-use Python library.
//
// INTEGRATION PATTERN (confirmed):
//   browser-use is a Python library (not a CLI) — called via wrapper script:
//   python server/scripts/browser_use_scrape.py --urls "url1,url2" --category "Kanjivaram"
//
// Rules: B-5 (never share with customers), S-4 (no customer PII)
const KnowledgeEntry = require('../models/KnowledgeEntry');
const logger = require('../utils/logger');
const { spawn } = require('child_process');
const path = require('path');

const SCRIPTS_DIR = path.join(__dirname, '../scripts');

function getCompetitorUrls() {
  const raw = process.env.PRICE_INTEL_URLS || '';
  return raw.split(',').map(u => u.trim()).filter(Boolean);
}

// ── isAvailable() health check ────────────────────────────────────────────────
async function isAvailable() {
  return new Promise(resolve => {
    const p = spawn('python3', ['-c', 'import browser_use; print("ok")'], { timeout: 5000 });
    p.on('close', code => resolve(code === 0));
    p.on('error', () => resolve(false));
  });
}

// ── Run price intelligence scrape ─────────────────────────────────────────────
async function runPriceIntelligence() {
  const urls = getCompetitorUrls();
  if (!urls.length) {
    logger.info('[PriceIntel] No competitor URLs configured — skipping');
    return { scraped: 0 };
  }

  const scriptPath = path.join(SCRIPTS_DIR, 'browser_use_scrape.py');
  const available  = await isAvailable();
  if (!available) {
    logger.warn('[PriceIntel] browser-use not installed — skipping. Run: pip install browser-use langchain-ollama');
    return { scraped: 0, reason: 'browser-use not installed' };
  }

  const results = await runScrapeScript(scriptPath, urls);
  if (!results || !results.length) return { scraped: 0 };

  // Save to knowledge base (isActive=false — never shown to customers, B-5)
  for (const item of results) {
    if (item.error) { logger.warn(`[PriceIntel] Error for ${item.source_url}: ${item.error}`); continue; }
    try {
      await KnowledgeEntry.findOneAndUpdate(
        { onyxId: `price_intel_${encodeURIComponent(item.source_url)}`, category: 'product_info' },
        {
          category:    'product_info',
          question:    `Internal price intelligence: ${item.source_url}`,
          answer:      JSON.stringify({ prices: item.products, range: item.price_range }),
          isActive:    false,   // NEVER surfaced to customers (B-5)
          isVerified:  false,
          onyxId:      `price_intel_${encodeURIComponent(item.source_url)}`,
          onyxSyncedAt: new Date(),
          updatedAt:   new Date(),
        },
        { upsert: true }
      );
    } catch (err) {
      logger.error(`[PriceIntel] Save error: ${err.message}`);
    }
  }

  const scraped = results.filter(r => !r.error).length;
  logger.info(`[PriceIntel] Scraped ${scraped}/${urls.length} URLs`);
  return { scraped };
}

function runScrapeScript(scriptPath, urls) {
  return new Promise(resolve => {
    const env  = { ...process.env };
    const proc = spawn('python3', [scriptPath, '--urls', urls.join(',')], { timeout: 180_000, env });
    let stdout = '', stderr = '';
    proc.stdout.on('data', d => { stdout += d.toString(); });
    proc.stderr.on('data', d => { stderr += d.toString(); });
    proc.on('close', code => {
      try { resolve(JSON.parse(stdout)); }
      catch { logger.warn(`[PriceIntel] Parse error: ${stderr.slice(0,200)}`); resolve([]); }
    });
    proc.on('error', () => resolve([]));
  });
}

// ── scrapeCompetitor(siteName, category) ──────────────────────────────────────
async function scrapeCompetitor(siteName, category) {
  const scriptPath = path.join(SCRIPTS_DIR, 'browser_use_scrape.py');
  const available  = await isAvailable();
  if (!available) return [];

  const siteUrls = {
    nalli:            `https://www.nalli.com/sarees/${category.toLowerCase()}`,
    kanjivaram_silks: `https://www.kanjivaramsilks.com/${category.toLowerCase()}`,
    pothys:           `https://www.pothys.com/sarees/${category.toLowerCase()}`,
    sundari_silks:    `https://www.sundarisilks.com/${category.toLowerCase()}`,
  };

  const url = siteUrls[siteName.toLowerCase().replace(/ /g, '_')] || '';
  if (!url) return [];

  const result = await runScrapeScript(scriptPath, [url]);
  const site   = Array.isArray(result) ? result[0] : null;
  if (!site || site.error) return [];

  return (site.products || []).map(p => ({
    site:        siteName,
    productName: p.name,
    price:       p.price || 0,
    url:         url,
    imageUrl:    '',
  }));
}

// ── runWeeklyIntelligence() ───────────────────────────────────────────────────
async function runWeeklyIntelligence() {
  const CompetitorPriceData = require('../models/CompetitorPriceData');
  const Product             = require('../models/Product');

  const categories = await Product.distinct('category', { isActive: true });
  const sites      = ['nalli', 'kanjivaram_silks', 'pothys', 'sundari_silks'];

  for (const category of categories.slice(0, 5)) {  // limit to 5 categories per run
    try {
      const allCompetitors = [];
      for (const site of sites) {
        const items = await scrapeCompetitor(site, category);
        allCompetitors.push(...items);
      }
      if (!allCompetitors.length) continue;

      const ourProducts = await Product.find({ category, isActive: true }).select('price').lean();
      const ourAvg      = ourProducts.length
        ? ourProducts.reduce((s, p) => s + (p.price || 0), 0) / ourProducts.length : 0;
      const compAvg = allCompetitors.length
        ? allCompetitors.reduce((s, c) => s + (c.price || 0), 0) / allCompetitors.length : 0;

      const recommendation = ourAvg > compAvg * 1.15 ? 'overpriced'
        : ourAvg < compAvg * 0.85 ? 'underpriced' : 'competitive';

      await CompetitorPriceData.create({
        scrapedAt:           new Date(),
        category,
        competitors:         allCompetitors,
        ourAvgPrice:         Math.round(ourAvg),
        competitorAvgPrice:  Math.round(compAvg),
        recommendation,
      });

      logger.info(`[PriceIntel] Weekly: ${category} — ${recommendation} (our ₹${Math.round(ourAvg)} vs comp ₹${Math.round(compAvg)})`);
    } catch (err) {
      logger.error(`[PriceIntel] Weekly error for ${category}: ${err.message}`);
    }
  }
}

// ── getCompetitorReport() ─────────────────────────────────────────────────────
async function getCompetitorReport() {
  try {
    const CompetitorPriceData = require('../models/CompetitorPriceData');
    const latest = await CompetitorPriceData.find({})
      .sort({ scrapedAt: -1 })
      .limit(20)
      .lean();

    const byCategory = {};
    for (const item of latest) {
      if (!byCategory[item.category]) byCategory[item.category] = item;
    }

    return {
      generatedAt: latest[0]?.scrapedAt || null,
      categories:  Object.values(byCategory),
      summary:     {
        overpriced:  Object.values(byCategory).filter(c => c.recommendation === 'overpriced').length,
        competitive: Object.values(byCategory).filter(c => c.recommendation === 'competitive').length,
        underpriced: Object.values(byCategory).filter(c => c.recommendation === 'underpriced').length,
      },
    };
  } catch (err) {
    logger.error(`[PriceIntel] getCompetitorReport error: ${err.message}`);
    return { categories: [], summary: {} };
  }
}

module.exports = { runPriceIntelligence, isAvailable, scrapeCompetitor, runWeeklyIntelligence, getCompetitorReport };
