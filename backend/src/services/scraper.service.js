const axios = require('axios');
const cheerio = require('cheerio');

// ─── Target companies ────────────────────────────────────────────────────────
// Add/remove company slugs here. These are the actual URL slugs used by
// Greenhouse (boards.greenhouse.io/<slug>) and Lever (jobs.lever.co/<slug>).

const GREENHOUSE_COMPANIES = [
  'stripe',
  'notion',
  'linear',
  'figma',
  'airbnb',
];

const LEVER_COMPANIES = [
  'vercel',
  'netlify',
  'supabase',
  'planetscale',
];

const REQUEST_TIMEOUT = 12000; // 12s per request
const USER_AGENT =
  'Mozilla/5.0 (compatible; JobGenie-Bot/1.0; +https://github.com/jobgenie)';

// ─── Greenhouse scraper ──────────────────────────────────────────────────────

/**
 * Scrape all jobs from a Greenhouse company board.
 * @param {string} companySlug
 * @returns {Promise<object[]>} Normalized job objects
 */
async function scrapeGreenhouse(companySlug) {
  const url = `https://boards.greenhouse.io/${companySlug}/jobs`;
  try {
    const { data } = await axios.get(url, {
      timeout: REQUEST_TIMEOUT,
      headers: { 'User-Agent': USER_AGENT },
    });

    const $ = cheerio.load(data);
    const jobs = [];

    // Greenhouse renders jobs as <section class="level-0"> > <div class="opening">
    $('div.opening').each((_, el) => {
      const $el = $(el);
      const title = $el.find('a').first().text().trim();
      const href = $el.find('a').first().attr('href') || '';
      const location = $el.find('.location').text().trim() || 'Remote';

      if (!title) return;

      const fullUrl = href.startsWith('http')
        ? href
        : `https://boards.greenhouse.io${href}`;

      jobs.push(buildJob({ title, company: companySlug, location, sourceUrl: fullUrl, source: 'Greenhouse' }));
    });

    console.log(`[Scraper] Greenhouse ${companySlug}: ${jobs.length} jobs found`);
    return jobs;
  } catch (err) {
    console.error(`[Scraper] Greenhouse ${companySlug} failed:`, err.message);
    return [];
  }
}

// ─── Lever scraper ───────────────────────────────────────────────────────────

/**
 * Scrape all jobs from a Lever company jobs page.
 * @param {string} companySlug
 * @returns {Promise<object[]>} Normalized job objects
 */
async function scrapeLever(companySlug) {
  const url = `https://jobs.lever.co/${companySlug}`;
  try {
    const { data } = await axios.get(url, {
      timeout: REQUEST_TIMEOUT,
      headers: { 'User-Agent': USER_AGENT },
    });

    const $ = cheerio.load(data);
    const jobs = [];

    // Lever renders each posting as <div class="posting">
    $('div.posting').each((_, el) => {
      const $el = $(el);
      const title = $el.find('h5').text().trim()
        || $el.find('.posting-name').text().trim();
      const href = $el.find('a.posting-btn-submit').attr('href')
        || $el.find('a').first().attr('href')
        || '';
      const location = $el.find('.sort-by-location').text().trim()
        || $el.find('.posting-categories .location').text().trim()
        || 'Remote';
      const department = $el.find('.sort-by-team').text().trim() || '';

      if (!title) return;

      const fullUrl = href.startsWith('http')
        ? href
        : `https://jobs.lever.co${href}`;

      jobs.push(buildJob({
        title,
        company: companySlug,
        location,
        sourceUrl: fullUrl,
        source: 'Lever',
        description: department ? `Department: ${department}` : '',
      }));
    });

    console.log(`[Scraper] Lever ${companySlug}: ${jobs.length} jobs found`);
    return jobs;
  } catch (err) {
    console.error(`[Scraper] Lever ${companySlug} failed:`, err.message);
    return [];
  }
}

// ─── Run all scrapers in parallel ────────────────────────────────────────────

/**
 * Scrape all configured Greenhouse and Lever companies in parallel.
 * @returns {Promise<{greenhouse: object[], lever: object[]}>}
 */
async function scrapeAllCompanies() {
  const [ghResults, lvResults] = await Promise.all([
    Promise.all(GREENHOUSE_COMPANIES.map(slug => scrapeGreenhouse(slug))),
    Promise.all(LEVER_COMPANIES.map(slug => scrapeLever(slug))),
  ]);

  return {
    greenhouse: ghResults.flat(),
    lever: lvResults.flat(),
  };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function buildJob({ title, company, location, sourceUrl, source, description = '' }) {
  // Use the sourceUrl as the externalId for scraped jobs (unique per listing)
  return {
    externalId: sourceUrl,
    title,
    company: formatCompanyName(company),
    location,
    description: description || `${title} at ${formatCompanyName(company)}`,
    requirements: [],
    type: 'Full Time',
    experience: { min: 0, max: 0 },
    salary: { min: 0, max: 0, currency: 'INR' },
    skills: [],
    status: 'active',
    sourceUrl,
    source,
    isAggregated: true,
  };
}

function formatCompanyName(slug) {
  return slug
    .split(/[-_]/)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

module.exports = {
  scrapeGreenhouse,
  scrapeLever,
  scrapeAllCompanies,
  GREENHOUSE_COMPANIES,
  LEVER_COMPANIES,
};
