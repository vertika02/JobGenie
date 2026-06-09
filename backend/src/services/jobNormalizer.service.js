const Job = require('../models/job.model');

/**
 * Deduplicates and upserts an array of normalized job objects into MongoDB.
 * Deduplication key: externalId (if present), else sourceUrl.
 *
 * @param {object[]} jobs - Normalized job objects from any fetcher/scraper
 * @returns {Promise<{inserted: number, updated: number, skipped: number}>}
 */
async function normalizeAndUpsert(jobs) {
  let inserted = 0;
  let updated = 0;
  let skipped = 0;

  for (const job of jobs) {
    try {
      // Build the dedup filter
      const filter = job.externalId
        ? { externalId: job.externalId }
        : { sourceUrl: job.sourceUrl };

      if (!filter.externalId && (!job.sourceUrl || job.sourceUrl === '')) {
        skipped++;
        continue;
      }

      const result = await Job.findOneAndUpdate(
        filter,
        { $set: job },
        { upsert: true, new: true, rawResult: true }
      );

      if (result.lastErrorObject?.updatedExisting) {
        updated++;
      } else {
        inserted++;
      }
    } catch (err) {
      console.error('[Normalizer] Upsert error for job:', job.title, err.message);
      skipped++;
    }
  }

  return { inserted, updated, skipped };
}

module.exports = { normalizeAndUpsert };
