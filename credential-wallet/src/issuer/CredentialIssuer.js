/**
 * CredentialIssuer (DigiLocker / KYC authority side)
 * ---------------------------------------------------
 * Issues a long-lived, strongly-signed digital credential ONCE per user
 * after their DigiLocker docs + KYC checks have completed successfully.
 *
 * The credential:
 *   - Has a 256-bit random `credentialId`  (the "strong long string").
 *   - Hash-commits to the user's KYC claims (so the holder can later prove
 *     specific claims selectively without re-running KYC).
 *   - Binds to the user's wallet public key (`holderPublicKey`) so that ONLY
 *     that wallet can produce valid presentation proofs.
 *   - Is signed with the issuer's Ed25519 private key (JWS-style).
 *
 * Issuance is single-shot: an internal ledger refuses to re-issue for the
 * same userId.
 */
const crypto = require('crypto');
const { canonicalise } = require('../crypto/canonical');
const { sign, fingerprint } = require('../crypto/keypair');

class CredentialIssuer {
  constructor({ issuerId, issuerPrivateKeyPem, issuerPublicKeyPem }) {
    this.issuerId            = issuerId;
    this.issuerPrivateKeyPem = issuerPrivateKeyPem;
    this.issuerPublicKeyPem  = issuerPublicKeyPem;
    this.issuerKid           = fingerprint(issuerPublicKeyPem);
    this.issued              = new Map(); // userId -> credentialId (single-shot ledger)
  }

  _hashClaims(claims) {
    const out = {};
    for (const [k, v] of Object.entries(claims)) {
      const salt = crypto.randomBytes(16).toString('base64url');
      const digest = crypto
        .createHash('sha256')
        .update(salt + ':' + canonicalise(v))
        .digest('base64url');
      out[k] = { hash: digest, salt };
    }
    return out;
  }

  issue({ userId, holderPublicKeyPem, kycClaims, ttlDays = 365 * 5 }) {
    if (this.issued.has(userId)) {
      throw new Error(`Credential already issued for ${userId} (${this.issued.get(userId)}). Single-shot.`);
    }

    const credentialId = 'urn:cred:' + crypto.randomBytes(32).toString('hex'); // 256-bit
    const now = new Date();
    const exp = new Date(now.getTime() + ttlDays * 24 * 3600 * 1000);

    const claimDigests   = this._hashClaims(kycClaims);
    const holderKid      = fingerprint(holderPublicKeyPem);

    const credentialBody = {
      '@context':      ['https://www.w3.org/2018/credentials/v1'],
      type:            ['VerifiableCredential', 'KYCVerifiedCredential'],
      credentialId,
      issuer: {
        id:  this.issuerId,
        kid: this.issuerKid,
      },
      issuanceDate:   now.toISOString(),
      expirationDate: exp.toISOString(),
      credentialSubject: {
        id:                userId,
        holderPublicKey:   holderPublicKeyPem,
        holderKid,
        kycLevel:          'FULL',
        sourcedFrom:       ['DigiLocker', 'VideoKYC'],
        // hashed claims — the actual values + their salts go to the wallet
        // and are revealed selectively in presentations.
        claimDigests,
      },
    };

    const signature = sign(canonicalise(credentialBody), this.issuerPrivateKeyPem);
    const signedCredential = { ...credentialBody, proof: {
      type:               'Ed25519Signature2020',
      created:            now.toISOString(),
      verificationMethod: this.issuerKid,
      proofPurpose:       'assertionMethod',
      jws:                signature,
    }};

    this.issued.set(userId, credentialId);

    return {
      credential:    signedCredential,
      // The wallet stores claim plaintexts + salts privately so it can
      // disclose any subset on demand. They never leave the wallet.
      claimSecrets:  Object.fromEntries(
        Object.entries(kycClaims).map(([k, v]) => [k, {
          value: v,
          salt:  claimDigests[k].salt,
        }])
      ),
    };
  }
}

module.exports = CredentialIssuer;
