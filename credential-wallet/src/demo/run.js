/**
 * End-to-end demo:
 *
 *   1. User completes DigiLocker + KYC (out of scope here).
 *   2. Wallet is created and protected by a passkey.
 *   3. Issuer issues ONE long-lived credential bound to the wallet.
 *   4. Wallet stores it (encrypted at rest under the passkey).
 *   5. For each new session with a relying party:
 *         - Wallet builds a fresh presentation (signed with device key).
 *         - The same presentation is reused if the same session is re-shown.
 *   6. Verifier validates without re-running KYC.
 */
const path = require('path');
const fs   = require('fs');

const { generateEd25519 } = require('../crypto/keypair');
const CredentialIssuer    = require('../issuer/CredentialIssuer');
const Wallet              = require('../wallet/Wallet');
const Verifier            = require('../verifier/Verifier');

const WALLET_PATH = path.join(__dirname, '..', '..', 'data', 'user-wallet.json');
if (fs.existsSync(WALLET_PATH)) fs.unlinkSync(WALLET_PATH);

(async () => {
  console.log('--- 1. Issuer (DigiLocker authority) bootstraps its keys ---');
  const issuerKeys = generateEd25519();
  const issuer = new CredentialIssuer({
    issuerId: 'did:gov:in:digilocker',
    issuerPrivateKeyPem: issuerKeys.privateKeyPem,
    issuerPublicKeyPem:  issuerKeys.publicKeyPem,
  });

  console.log('\n--- 2. User creates a wallet protected by a passkey ---');
  const PASSKEY = 'user-passkey-secret-from-platform-authenticator';
  const wallet = new Wallet(WALLET_PATH);
  const { devicePublicKeyPem, deviceKid } = wallet.create(PASSKEY);
  console.log('Wallet created. Device kid:', deviceKid);

  console.log('\n--- 3. Issuer issues ONE strong, signed credential ---');
  const kycClaims = {
    fullName: 'Aarav Sharma',
    dob:      '1992-08-14',
    aadhaarLast4: '9012',
    pan:      'ABCDE1234F',
    address:  '221B, MG Road, Bengaluru, KA, 560001',
    over18:   true,
  };
  const issued = issuer.issue({
    userId: 'user:aarav.sharma',
    holderPublicKeyPem: devicePublicKeyPem,
    kycClaims,
  });
  console.log('credentialId =', issued.credential.credentialId);
  console.log('Single-shot ledger entry stored.');

  // Try issuing again -> must fail
  try {
    issuer.issue({ userId: 'user:aarav.sharma', holderPublicKeyPem: devicePublicKeyPem, kycClaims });
  } catch (e) {
    console.log('Re-issuance correctly rejected:', e.message);
  }

  console.log('\n--- 4. Wallet stores the credential encrypted under passkey ---');
  wallet.storeCredential(issued, PASSKEY);
  console.log('Stored. Wallet file is now an encrypted blob.');

  console.log('\n--- 5. Lock & unlock with wrong passkey ---');
  wallet.lock();
  try {
    wallet.unlock('wrong-passkey');
  } catch (e) {
    console.log('Wrong passkey rejected:', e.message);
  }
  wallet.unlock(PASSKEY);
  console.log('Unlocked OK. credentialId =', wallet.getCredentialId());

  console.log('\n--- 6. Relying party A (a bank) starts a session ---');
  const verifier = new Verifier({
    trustedIssuers: { 'did:gov:in:digilocker': issuerKeys.publicKeyPem },
  });

  const sessionA = { id: 'sess-A-' + Date.now(), audience: 'rp:bank-of-india' };

  const presA1 = wallet.presentForSession({
    sessionId: sessionA.id,
    audience:  sessionA.audience,
    disclose:  ['fullName', 'over18', 'aadhaarLast4'],
  });
  console.log('Presentation built. nonce =', presA1.session.nonce);

  const presA2 = wallet.presentForSession({
    sessionId: sessionA.id,
    audience:  sessionA.audience,
    disclose:  ['fullName', 'over18', 'aadhaarLast4'],
  });
  console.log('Same session re-share is identical?', presA1 === presA2);

  const resultA = verifier.verifyPresentation(presA1, {
    expectedAudience: sessionA.audience,
    expectedNonce:    presA1.session.nonce,
  });
  console.log('Verifier @ bank ->', resultA);

  console.log('\n--- 7. Different session at a different RP -> NEW presentation ---');
  const sessionB = { id: 'sess-B-' + Date.now(), audience: 'rp:telecom-jio' };
  const presB = wallet.presentForSession({
    sessionId: sessionB.id,
    audience:  sessionB.audience,
    disclose:  ['fullName', 'over18'],
  });
  const resultB = verifier.verifyPresentation(presB, {
    expectedAudience: sessionB.audience,
    expectedNonce:    presB.session.nonce,
  });
  console.log('Verifier @ telecom ->', resultB);

  console.log('\n--- 8. Tamper test ---');
  const tampered = JSON.parse(JSON.stringify(presB));
  tampered.disclosedClaims.fullName.value = 'Mallory';
  const tamperedResult = verifier.verifyPresentation(tampered, {
    expectedAudience: sessionB.audience,
    expectedNonce:    tampered.session.nonce,
  });
  console.log('Tampered verification valid?', tamperedResult.valid, 'errors:', tamperedResult.errors);
})();
