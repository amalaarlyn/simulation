/**
 * PeerBankServer
 * --------------
 * A tiny Express webhook receiver representing a "peer bank" in the mesh.
 *
 * Run several instances on different ports to simulate a mesh:
 *   PORT=4001 BANK_ID=BANK-A node src/peers/PeerBankServer.js
 *   PORT=4002 BANK_ID=BANK-B node src/peers/PeerBankServer.js
 *   PORT=4003 BANK_ID=BANK-C node src/peers/PeerBankServer.js
 *
 * It verifies every incoming envelope's RSA-SHA256 signature against the
 * publisher's public key (loaded from /keys/public.pem) before accepting.
 */
const fs       = require('fs');
const path     = require('path');
const express  = require('express');
const { verify } = require('../utils/crypto');
const { PUBLIC_KEY } = require('../utils/keys');

const PORT    = process.env.PORT    || 4001;
const BANK_ID = process.env.BANK_ID || `BANK-${PORT}`;
const MAX_AGE_MS = 5 * 60 * 1000;

const seenMessageIds = new Set();
const publicKey = fs.readFileSync(PUBLIC_KEY, 'utf8');

const app = express();
app.use(express.json({ limit: '256kb' }));

app.get('/health', (_req, res) => res.json({ ok: true, bank: BANK_ID }));

app.post('/mesh/inbox', (req, res) => {
  const env = req.body;

  if (!env || !env.payload || !env.signature) {
    return res.status(400).json({ error: 'malformed envelope' });
  }

  const ok = verify(env.payload, env.signature, publicKey);
  if (!ok) {
    console.warn(`[${BANK_ID}] !!! signature verification FAILED for msg ${env.payload.messageId}`);
    return res.status(401).json({ error: 'invalid signature' });
  }

  const age = Date.now() - new Date(env.payload.issuedAt).getTime();
  if (age > MAX_AGE_MS) {
    return res.status(409).json({ error: 'stale message' });
  }

  if (seenMessageIds.has(env.payload.messageId)) {
    return res.status(200).json({ status: 'duplicate' });
  }
  seenMessageIds.add(env.payload.messageId);

  const p = env.payload;
  console.log(`[${BANK_ID}] <-- ${p.messageType} user=${p.userId} mobile=${p.mobile} fraud=${p.riskOfFraud}`);
  if (p.messageType === 'TEMPORARY_BLOCK') {
    console.log(`[${BANK_ID}]     reasons: ${(p.reasons || []).join('; ')}`);
  }

  res.json({ status: 'accepted', bank: BANK_ID, messageId: p.messageId });
});

app.listen(PORT, () => {
  console.log(`[peer] ${BANK_ID} listening on http://localhost:${PORT}/mesh/inbox`);
});
