/**
 * Cryptographic helpers for signing & verifying mesh broadcasts.
 *
 * Wire format (each broadcast envelope):
 * {
 *   payload:    { ...event data... },
 *   signature:  base64( RSA-SHA256( canonical_json(payload) ) ),
 *   publisher:  "MeshNetworkService:<bankId>",
 *   algorithm:  "RSA-SHA256",
 *   timestamp:  ISO-8601
 * }
 *
 * Receivers MUST:
 *   1. Re-canonicalise the payload (sorted keys).
 *   2. Verify the signature with the publisher's public key.
 *   3. Reject messages older than X seconds (replay protection).
 */
const crypto = require('crypto');

function canonicalise(obj) {
  if (obj === null || typeof obj !== 'object') return JSON.stringify(obj);
  if (Array.isArray(obj)) {
    return '[' + obj.map(canonicalise).join(',') + ']';
  }
  const keys = Object.keys(obj).sort();
  return '{' + keys.map(k => JSON.stringify(k) + ':' + canonicalise(obj[k])).join(',') + '}';
}

function sign(payload, privateKey) {
  const data = canonicalise(payload);
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(data);
  signer.end();
  return signer.sign(privateKey, 'base64');
}

function verify(payload, signature, publicKey) {
  const data = canonicalise(payload);
  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(data);
  verifier.end();
  try {
    return verifier.verify(publicKey, signature, 'base64');
  } catch {
    return false;
  }
}

module.exports = { sign, verify, canonicalise };
