/**
 * Simple in-memory TTL cache.
 * Keys expire automatically after `ttlSeconds`.
 * No external dependencies — just a Map + timestamps.
 */

const DEFAULT_TTL = parseInt(process.env.JOB_CACHE_TTL_SECONDS || '300', 10);

const store = new Map(); // key → { value, expiresAt }

function get(key) {
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return null;
  }
  return entry.value;
}

function set(key, value, ttlSeconds = DEFAULT_TTL) {
  store.set(key, {
    value,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

function invalidate(key) {
  store.delete(key);
}

function clear() {
  store.clear();
}

function stats() {
  return {
    size: store.size,
    keys: [...store.keys()],
    defaultTtlSeconds: DEFAULT_TTL,
  };
}

module.exports = { get, set, invalidate, clear, stats };
