/**
 * Verifier (Relying Party)
 * ------------------------
 * Validates a session presentation WITHOUT running KYC again.
 * Steps:
 *   1. Verify the issuer's signature on the embedded credential
 *      (ensures the credential really came from DigiLocker / the authority).
 *   2. Verify each disclosed claim against the credential's claimDigests
 *      (sha256(salt + canonical(value))) — selective-disclosure integrity.
 *   3. Verify the holder's signature on the whole presentation using the
 *      credential's bound holder public key — ensures the wallet (not a
 *      stolen credential copy) actually produced this proof.
 *   4. Check session bindings: audience matches, presentation not expired,
 *      and (optionally) the nonce matches what the verifier challenged with.
 */
const crypto = require('crypto');
const { canonicalise } = require('../crypto/canonical');
const { verify, fingerprint } = require('../crypto/keypair');

class Verifier {
  constructor({ trustedIssuers }) {
    this.trustedIssuers = trustedIssuers; // { issuerId: publicKeyPem }
  }

  verifyPresentation(presentation, { expectedAudience, expectedNonce } = {}) {
    const errors = [];

    /* ---- 1. credential signature ---- */
    const cred = presentation.credential;
    if (!cred || !cred.proof) errors.push('Missing credential or proof.');
    const issuerKey = this.trustedIssuers[cred?.issuer?.id];
    if (!issuerKey) errors.push(`Issuer ${cred?.issuer?.id} is not trusted.`);

    if (cred && issuerKey) {
      const { proof, ...body } = cred;
      const ok = verify(canonicalise(body), proof.jws, issuerKey);
      if (!ok) errors.push('Issuer signature on credential is INVALID.');
      const expected = fingerprint(issuerKey);
      if (proof.verificationMethod !== expected) errors.push('Issuer kid mismatch.');
      if (cred.expirationDate && new Date(cred.expirationDate) < new Date()) {
        errors.push('Credential is EXPIRED.');
      }
    }

    /* ---- 2. selective disclosure integrity ---- */
    if (cred && presentation.disclosedClaims) {
      const digests = cred.credentialSubject.claimDigests || {};
      for (const [name, { value, salt }] of Object.entries(presentation.disclosedClaims)) {
        const expected = digests[name]?.hash;
        if (!expected) { errors.push(`Disclosed claim "${name}" not in credential.`); continue; }
        const got = crypto.createHash('sha256')
          .update(salt + ':' + canonicalise(value))
          .digest('base64url');
        if (got !== expected) errors.push(`Claim "${name}" failed digest check.`);
      }
    }

    /* ---- 3. holder signature on presentation ---- */
    const holderKey = cred?.credentialSubject?.holderPublicKey;
    if (holderKey && presentation.proof) {
      const { proof, ...body } = presentation;
      const ok = verify(canonicalise(body), proof.jws, holderKey);
      if (!ok) errors.push('Holder signature on presentation is INVALID.');
      if (proof.verificationMethod !== fingerprint(holderKey)) {
        errors.push('Holder kid mismatch — presentation not bound to credential.');
      }
    }

    /* ---- 4. session bindings ---- */
    const s = presentation.session || {};
    if (expectedAudience && s.audience !== expectedAudience) errors.push('Audience mismatch.');
    if (expectedNonce    && s.nonce    !== expectedNonce)    errors.push('Nonce mismatch.');
    if (s.expiresAt && new Date(s.expiresAt) < new Date())   errors.push('Presentation expired.');

    return {
      valid: errors.length === 0,
      errors,
      subject:        cred?.credentialSubject?.id,
      credentialId:   cred?.credentialId,
      issuer:         cred?.issuer?.id,
      disclosedClaims: Object.fromEntries(
        Object.entries(presentation.disclosedClaims || {}).map(([k, v]) => [k, v.value])
      ),
    };
  }
}

module.exports = Verifier;
