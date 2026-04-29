/**
 * Passkey-protected encryption.
 *
 * In a real device this would use a platform passkey (WebAuthn /
 * Secure Enclave / TPM). Here we simulate it deterministically:
 *   1. The user's passkey "secret" + a stored random salt is fed to scrypt.
 *   2. The derived 32-byte key is used with AES-256-GCM to seal the wallet
 *      contents (credential JWT + device private key) at rest.
 *
 * Properties:
 *   - Wallet file is unintelligible without the passkey.
 *   - GCM auth-tag detects any tampering.
 *   - Key never leaves memory; passkey itself is never stored.
 */
const crypto = require('crypto');

const SCRYPT_PARAMS = { N: 1 << 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

function deriveKey(passkey, salt) {
  return crypto.scryptSync(passkey, salt, 32, SCRYPT_PARAMS);
}

function seal(plaintextBuf, passkey) {
  const salt = crypto.randomBytes(16);
  const iv   = crypto.randomBytes(12);
  const key  = deriveKey(passkey, salt);

  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([cipher.update(plaintextBuf), cipher.final()]);
  const tag = cipher.getAuthTag();

  return {
    v: 1,
    alg: 'AES-256-GCM',
    kdf: 'scrypt',
    salt: salt.toString('base64'),
    iv:   iv.toString('base64'),
    tag:  tag.toString('base64'),
    ct:   ct.toString('base64'),
  };
}

function open(envelope, passkey) {
  const salt = Buffer.from(envelope.salt, 'base64');
  const iv   = Buffer.from(envelope.iv,   'base64');
  const tag  = Buffer.from(envelope.tag,  'base64');
  const ct   = Buffer.from(envelope.ct,   'base64');

  const key = deriveKey(passkey, salt);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);

  try {
    return Buffer.concat([decipher.update(ct), decipher.final()]);
  } catch (e) {
    throw new Error('Wallet unlock failed: invalid passkey or tampered data.');
  }
}

module.exports = { seal, open };
