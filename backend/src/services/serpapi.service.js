const axios = require('axios');

const SERPAPI_BASE = 'https://serpapi.com/search.json';

/**
 * Fetch jobs from Google Jobs via SerpApi.
 * Falls back to an empty array if no key is configured (dev mode).
 *
 * @param {string} query    - Job title / keywords
 * @param {string} location - City or region
 * @returns {Promise<object[]>} Normalized job objects ready for upsert
 */
async function fetchGoogleJobs(query, location = '') {
  const apiKey = process.env.SERPAPI_KEY;

  if (!apiKey || apiKey === 'your_serpapi_key_here') {
    console.warn('[SerpApi] No API key configured — returning mock stub');
    return getMockJobs(query, location);
  }

  try {
    const { data } = await axios.get(SERPAPI_BASE, {
      params: {
        engine: 'google_jobs',
        q: location ? `${query} ${location}` : query,
        hl: 'en',
        api_key: apiKey,
      },
      timeout: 15000,
    });

    const results = data.jobs_results || [];
    return results.map(normalizeSerpapiJob);
  } catch (err) {
    console.error('[SerpApi] Fetch error:', err.message);
    return [];
  }
}

/**
 * Map a SerpApi job result to our Job schema shape.
 */
function normalizeSerpapiJob(raw) {
  const salary = parseSalary(raw.salary || raw.detected_extensions?.salary_info || '');

  return {
    externalId: raw.job_id || null,
    title: raw.title || 'Untitled',
    company: raw.company_name || 'Unknown',
    location: raw.location || 'Remote',
    description: raw.description || '',
    requirements: [],
    type: mapJobType(raw.detected_extensions?.schedule_type),
    experience: { min: 0, max: 0 },
    salary,
    skills: extractSkills(raw.description || ''),
    status: 'active',
    sourceUrl: raw.share_link || raw.related_links?.[0]?.link || '',
    source: 'Google Jobs',
    isAggregated: true,
  };
}

function mapJobType(scheduleType) {
  if (!scheduleType) return 'Full Time';
  const s = scheduleType.toLowerCase();
  if (s.includes('part')) return 'Part Time';
  if (s.includes('contract')) return 'Contract';
  if (s.includes('intern')) return 'Internship';
  return 'Full Time';
}

function parseSalary(raw) {
  if (!raw || typeof raw !== 'string') return { min: 0, max: 0, currency: 'INR' };
  const nums = raw.match(/[\d,]+/g);
  if (!nums || nums.length === 0) return { min: 0, max: 0, currency: 'INR' };
  const values = nums.map(n => parseInt(n.replace(/,/g, ''), 10));
  return {
    min: values[0] || 0,
    max: values[1] || values[0] || 0,
    currency: raw.includes('$') ? 'USD' : raw.includes('£') ? 'GBP' : 'INR',
  };
}

const SKILL_KEYWORDS = [
  'JavaScript', 'TypeScript', 'Python', 'Java', 'Go', 'Rust', 'C++', 'C#',
  'React', 'Vue', 'Angular', 'Node.js', 'Express', 'Next.js',
  'MongoDB', 'PostgreSQL', 'MySQL', 'Redis',
  'AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes',
  'Git', 'Linux', 'REST', 'GraphQL',
];

function extractSkills(description) {
  return SKILL_KEYWORDS.filter(skill =>
    description.toLowerCase().includes(skill.toLowerCase())
  );
}

// ─── Mock stub for dev without a real SerpApi key ────────────────────────────
function getMockJobs(query, location) {
  return [
    {
      externalId: `mock-${Date.now()}-1`,
      title: `${query} Engineer`,
      company: 'Acme Corp',
      location: location || 'Mumbai, India',
      description: `We are looking for a talented ${query} Engineer to join our team.`,
      requirements: ['3+ years experience', 'Strong communication skills'],
      type: 'Full Time',
      experience: { min: 3, max: 6 },
      salary: { min: 1200000, max: 2000000, currency: 'INR' },
      skills: ['JavaScript', 'React', 'Node.js'],
      status: 'active',
      sourceUrl: 'https://example.com/jobs/1',
      source: 'Google Jobs (Mock)',
      isAggregated: true,
    },
    {
      externalId: `mock-${Date.now()}-2`,
      title: `Senior ${query} Developer`,
      company: 'TechStart India',
      location: location || 'Bangalore, India',
      description: `Senior ${query} Developer role with competitive pay.`,
      requirements: ['5+ years experience', 'Team leadership'],
      type: 'Full Time',
      experience: { min: 5, max: 10 },
      salary: { min: 2000000, max: 3500000, currency: 'INR' },
      skills: ['TypeScript', 'React', 'AWS'],
      status: 'active',
      sourceUrl: 'https://example.com/jobs/2',
      source: 'Google Jobs (Mock)',
      isAggregated: true,
    },
  ];
}

module.exports = { fetchGoogleJobs };
