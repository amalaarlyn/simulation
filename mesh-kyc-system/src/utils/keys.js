/**
 * Key management utility.
 * Generates an RSA key pair (if missing) used by MeshNetworkService to digitally
 * sign every broadcast and by peer banks to verify incoming webhooks.
 *
 * In a real deployment, the private key would live in a secure KMS / HSM and
 * each peer bank would only hold the publisher's public key.
 */
const fs   = require('fs');
const path = require('path');
const crypto = require('crypto');

const KEY_DIR     = path.join(__dirname, '..', '..', 'keys');
const PRIVATE_KEY = path.join(KEY_DIR, 'private.pem');
const PUBLIC_KEY  = path.join(KEY_DIR, 'public.pem');

function ensureKeys() {
  if (!fs.existsSync(KEY_DIR)) fs.mkdirSync(KEY_DIR, { recursive: true });

  if (fs.existsSync(PRIVATE_KEY) && fs.existsSync(PUBLIC_KEY)) {
    return {
      privateKey: fs.readFileSync(PRIVATE_KEY, 'utf8'),
      publicKey:  fs.readFileSync(PUBLIC_KEY, 'utf8'),
    };
  }

  console.log('[keys] Generating new RSA-2048 key pair...');
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding:  { type: 'spki',  format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });

  fs.writeFileSync(PRIVATE_KEY, privateKey);
  fs.writeFileSync(PUBLIC_KEY,  publicKey);
  return { publicKey, privateKey };
}

module.exports = { ensureKeys, PRIVATE_KEY, PUBLIC_KEY };

if (require.main === module) {
  ensureKeys();
  console.log('[keys] Keys ready in', KEY_DIR);
}
