const express = require('express');
const router = express.Router();
const {
  aggregateSearch,
  getCacheStats,
  clearCache,
} = require('../controllers/aggregate.controller');

// Public — no auth required
router.post('/search', aggregateSearch);

// Dev utilities
router.get('/cache-stats', getCacheStats);
router.delete('/cache', clearCache);

module.exports = router;
