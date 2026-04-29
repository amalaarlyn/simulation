/**
 * Ed25519 key pair helpers.
 * - The Issuer (DigiLocker / KYC authority) signs the long-lived credential.
 * - Each user's wallet generates its OWN device key pair, used to sign
 *   per-session presentation proofs.
 */
const crypto = require('crypto');

function generateEd25519() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  return {
    publicKeyPem:  publicKey.export({ type: 'spki',  format: 'pem' }),
    privateKeyPem: privateKey.export({ type: 'pkcs8', format: 'pem' }),
    publicJwk:     publicKey.export({ format: 'jwk' }),
  };
}

function sign(data, privateKeyPem) {
  return crypto.sign(null, Buffer.from(data), privateKeyPem).toString('base64url');
}

function verify(data, signatureB64Url, publicKeyPem) {
  try {
    return crypto.verify(
      null,
      Buffer.from(data),
      publicKeyPem,
      Buffer.from(signatureB64Url, 'base64url')
    );
  } catch { return false; }
}

function fingerprint(publicKeyPem) {
  return crypto.createHash('sha256').update(publicKeyPem).digest('hex').slice(0, 32);
}

module.exports = { generateEd25519, sign, verify, fingerprint };
