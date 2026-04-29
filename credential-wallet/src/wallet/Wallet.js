/**
 * Wallet
 * ------
 * A passkey-protected on-disk wallet that stores:
 *   - The single long-lived KYC credential issued by DigiLocker/Issuer.
 *   - The user's device key pair (used to sign session presentations).
 *   - The plaintext claim values + per-claim salts (for selective disclosure).
 *
 * The whole blob is sealed with AES-256-GCM, where the key is derived from
 * the user's passkey via scrypt. The passkey itself is never persisted.
 *
 * Per-session presentation proofs:
 *   For every relying party / session the wallet builds a fresh, signed
 *   "VerifiablePresentation" containing:
 *     - The original credential (so the verifier sees the issuer's signature).
 *     - A nonce + audience + sessionId  (binds the proof to the session).
 *     - Selectively-disclosed claims (the holder picks which fields to share).
 *     - A signature over all of the above made with the wallet's device key.
 *   Once generated, the presentation is cached for the same sessionId so
 *   that the SAME proof is reused for the rest of that session — no extra
 *   KYC, no extra signatures.
 */
const fs     = require('fs');
const path   = require('path');
const crypto = require('crypto');

const { seal, open }              = require('../crypto/passkey');
const { canonicalise }            = require('../crypto/canonical');
const { generateEd25519, sign, fingerprint } = require('../crypto/keypair');

class Wallet {
  /**
   * @param {string} walletPath       File path of the encrypted wallet blob.
   * @param {Object} memory           In-memory unlocked state (do not persist).
   */
  constructor(walletPath) {
    this.walletPath = walletPath;
    this.memory = null;          // { credential, claimSecrets, deviceKey }
    this.sessionCache = new Map(); // sessionId -> presentation
  }

  exists() { return fs.existsSync(this.walletPath); }

  /* ---------------- creation / unlock ---------------- */

  /**
   * Create a brand-new wallet protected by `passkey`. Generates the device
   * key pair. Returns the wallet's public key so the issuer can bind a
   * credential to it.
   */
  create(passkey) {
    if (this.exists()) throw new Error('Wallet already exists at ' + this.walletPath);

    const device = generateEd25519();
    this.memory = {
      version:    1,
      createdAt:  new Date().toISOString(),
      deviceKey:  device,
      credential: null,
      claimSecrets: null,
    };
    this._persist(passkey);
    return { devicePublicKeyPem: device.publicKeyPem, deviceKid: fingerprint(device.publicKeyPem) };
  }

  unlock(passkey) {
    if (!this.exists()) throw new Error('No wallet at ' + this.walletPath);
    const envelope = JSON.parse(fs.readFileSync(this.walletPath, 'utf8'));
    const plaintext = open(envelope, passkey);
    this.memory = JSON.parse(plaintext.toString('utf8'));
    return true;
  }

  lock() {
    this.memory = null;
    this.sessionCache.clear();
  }

  _persist(passkey) {
    const buf = Buffer.from(JSON.stringify(this.memory), 'utf8');
    const envelope = seal(buf, passkey);
    fs.mkdirSync(path.dirname(this.walletPath), { recursive: true });
    fs.writeFileSync(this.walletPath, JSON.stringify(envelope, null, 2));
  }

  /* ---------------- credential storage ---------------- */

  /**
   * Stores the (one and only) credential issued by the authority.
   * Refuses to overwrite if one is already present.
   */
  storeCredential({ credential, claimSecrets }, passkey) {
    this._assertUnlocked();
    if (this.memory.credential) {
      throw new Error('Wallet already holds a credential. Single-shot issuance.');
    }
    this.memory.credential   = credential;
    this.memory.claimSecrets = claimSecrets;
    this._persist(passkey);
  }

  hasCredential() {
    this._assertUnlocked();
    return Boolean(this.memory.credential);
  }

  getCredentialId() {
    this._assertUnlocked();
    return this.memory.credential?.credentialId || null;
  }

  /* ---------------- session presentations ---------------- */

  /**
   * Build (or reuse) a per-session presentation proof.
   * The proof is generated ONCE per `sessionId` and cached: any subsequent
   * call within the same session returns the same proof — no re-KYC.
   *
   * @param {Object} opts
   * @param {string} opts.sessionId      Session identifier (rp+nonce or similar)
   * @param {string} opts.audience       Relying party identifier
   * @param {string[]} [opts.disclose]   Names of claims to selectively disclose
   * @param {number} [opts.ttlSeconds]   Validity window (default 30 min)
   */
  presentForSession({ sessionId, audience, disclose = [], ttlSeconds = 1800 }) {
    this._assertUnlocked();
    if (!this.memory.credential) throw new Error('Wallet holds no credential.');

    if (this.sessionCache.has(sessionId)) {
      return this.sessionCache.get(sessionId);
    }

    const now = new Date();
    const exp = new Date(now.getTime() + ttlSeconds * 1000);
    const nonce = crypto.randomBytes(16).toString('base64url');

    const disclosed = {};
    for (const name of disclose) {
      const sec = this.memory.claimSecrets?.[name];
      if (!sec) throw new Error(`Claim "${name}" not in wallet.`);
      disclosed[name] = { value: sec.value, salt: sec.salt };
    }

    const presentationBody = {
      '@context': ['https://www.w3.org/2018/credentials/v1'],
      type:       ['VerifiablePresentation', 'KYCSessionPresentation'],
      credential: this.memory.credential,
      session: {
        sessionId,
        audience,
        nonce,
        issuedAt:  now.toISOString(),
        expiresAt: exp.toISOString(),
      },
      disclosedClaims: disclosed,
      holder: {
        kid:           fingerprint(this.memory.deviceKey.publicKeyPem),
        publicKeyPem:  this.memory.deviceKey.publicKeyPem,
      },
    };

    const signature = sign(canonicalise(presentationBody), this.memory.deviceKey.privateKeyPem);
    const presentation = {
      ...presentationBody,
      proof: {
        type:               'Ed25519Signature2020',
        created:            now.toISOString(),
        verificationMethod: presentationBody.holder.kid,
        proofPurpose:       'authentication',
        challenge:          nonce,
        domain:             audience,
        jws:                signature,
      },
    };

    this.sessionCache.set(sessionId, presentation);
    return presentation;
  }

  _assertUnlocked() {
    if (!this.memory) throw new Error('Wallet is locked. Call unlock(passkey) first.');
  }
}

module.exports = Wallet;
