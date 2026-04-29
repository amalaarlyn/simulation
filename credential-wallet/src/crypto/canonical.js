/**
 * Canonical-JSON helper.
 * Deterministic JSON encoding (sorted keys) so that signatures and hashes
 * stay stable across processes and platforms.
 */
function canonicalise(obj) {
  if (obj === null || typeof obj !== 'object') return JSON.stringify(obj);
  if (Array.isArray(obj)) return '[' + obj.map(canonicalise).join(',') + ']';
  const keys = Object.keys(obj).sort();
  return '{' + keys.map(k => JSON.stringify(k) + ':' + canonicalise(obj[k])).join(',') + '}';
}

module.exports = { canonicalise };
