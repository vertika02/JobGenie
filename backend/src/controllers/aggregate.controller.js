const { fetchGoogleJobs } = require('../services/serpapi.service');
const { scrapeAllCompanies, scrapeGreenhouse, scrapeLever } = require('../services/scraper.service');
const { normalizeAndUpsert } = require('../services/jobNormalizer.service');
const cache = require('../services/cache.service');
const Job = require('../models/job.model');

// io is injected after app.js sets up socket.io (Phase 4)
let io = null;

const setIo = (socketIo) => {
  io = socketIo;
};

/**
 * POST /api/aggregate/search
 *
 * Body: { query, location, companies: [] }
 *   - query     : job title / keywords (required)
 *   - location  : city or region (optional)
 *   - companies : specific company slugs to scrape (optional, defaults to all)
 *
 * Response: {
 *   jobs:    Job[],
 *   sources: { serpapi: number, greenhouse: number, lever: number },
 *   cached:  boolean,
 *   stats:   { inserted, updated, skipped }
 * }
 */
const aggregateSearch = async (req, res) => {
  const { query = '', location = '', companies = [] } = req.body;

  if (!query.trim()) {
    return res.status(400).json({ message: 'query is required' });
  }

  // Cache key based on the full request params
  const cacheKey = `agg:${query.toLowerCase().trim()}:${location.toLowerCase().trim()}:${companies.sort().join(',')}`;
  const cached = cache.get(cacheKey);

  if (cached) {
    console.log(`[Aggregate] Cache hit for: ${cacheKey}`);
    return res.json({ ...cached, cached: true });
  }

  console.log(`[Aggregate] Cache miss — fetching live: "${query}" @ "${location}"`);

  // ── Run all sources in parallel ─────────────────────────────────────────────
  const [serpapiJobs, scraperResults] = await Promise.all([
    fetchGoogleJobs(query, location),
    scrapeAllCompanies(),
  ]);

  const { greenhouse: ghJobs, lever: lvJobs } = scraperResults;

  // ── Emit partial results via WebSocket as each source completes (Phase 4 ready)
  if (io) {
    if (serpapiJobs.length) io.emit('new_jobs', { source: 'serpapi', jobs: serpapiJobs });
    if (ghJobs.length)     io.emit('new_jobs', { source: 'greenhouse', jobs: ghJobs });
    if (lvJobs.length)     io.emit('new_jobs', { source: 'lever', jobs: lvJobs });
  }

  // ── Upsert all into MongoDB ─────────────────────────────────────────────────
  const allJobs = [...serpapiJobs, ...ghJobs, ...lvJobs];
  const stats = await normalizeAndUpsert(allJobs);

  console.log(`[Aggregate] Upsert complete:`, stats);

  // ── Fetch the final merged list from MongoDB (includes existing seeded jobs) ─
  const dbQuery = { status: 'active' };
  if (query) dbQuery.title = { $regex: query, $options: 'i' };
  if (location) dbQuery.location = { $regex: location, $options: 'i' };

  const jobs = await Job.find(dbQuery)
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  const result = {
    jobs,
    sources: {
      serpapi: serpapiJobs.length,
      greenhouse: ghJobs.length,
      lever: lvJobs.length,
    },
    stats,
    cached: false,
  };

  // Cache the response
  cache.set(cacheKey, result);

  return res.json(result);
};

/**
 * GET /api/aggregate/cache-stats  (dev utility)
 */
const getCacheStats = (req, res) => {
  res.json(cache.stats());
};

/**
 * DELETE /api/aggregate/cache  (dev utility)
 */
const clearCache = (req, res) => {
  cache.clear();
  res.json({ message: 'Cache cleared' });
};

module.exports = { aggregateSearch, getCacheStats, clearCache, setIo };
