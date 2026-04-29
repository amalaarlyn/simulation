/**
 * Demo entry point — wires every piece together and runs three scenarios:
 *
 *   1. Both DigiLocker + VideoKYC succeed   -> AUTHENTICATED_USER broadcast
 *   2. VideoKYC fails (liveness)            -> TEMPORARY_BLOCK broadcast
 *   3. DigiLocker fails (Aadhaar mismatch)  -> TEMPORARY_BLOCK broadcast
 *
 * Run peer banks first (in 3 separate terminals):
 *   PORT=4001 BANK_ID=BANK-A node src/peers/PeerBankServer.js
 *   PORT=4002 BANK_ID=BANK-B node src/peers/PeerBankServer.js
 *   PORT=4003 BANK_ID=BANK-C node src/peers/PeerBankServer.js
 *
 * Then start the publisher:
 *   node index.js
 */
require('./src/services/KYCAggregator');
const DigiLocker = require('./src/services/DigiLockerService');
const VideoKYC   = require('./src/services/VideoKYCService');
const MeshNetworkService = require('./src/services/MeshNetworkService');

const PEERS = (process.env.PEERS || [
  'http://localhost:4001/mesh/inbox',
  'http://localhost:4002/mesh/inbox',
  'http://localhost:4003/mesh/inbox',
].join(',')).split(',').map(s => s.trim()).filter(Boolean);

new MeshNetworkService({
  bankId: process.env.BANK_ID || 'PUBLISHER-BANK',
  peers:  PEERS,
});

const scenarios = [
  {
    name: '1. Happy path',
    user: {
      userId: 'USR-1001', mobile: '+919876500001',
      payload: { aadhaar: '1234-5678-9012', pan: 'ABCDE1234F', name: 'Aarav Sharma' },
      simulate: { digiLocker: true, videoKyc: true },
    },
  },
  {
    name: '2. VideoKYC liveness failure',
    user: {
      userId: 'USR-1002', mobile: '+919876500002',
      payload: { aadhaar: '2345-6789-0123', pan: 'BCDEF2345G', name: 'Priya Patel' },
      simulate: { digiLocker: true, videoKyc: false },
    },
  },
  {
    name: '3. DigiLocker mismatch',
    user: {
      userId: 'USR-1003', mobile: '+919876500003',
      payload: { aadhaar: '3456-7890-1234', pan: 'CDEFG3456H', name: 'Rohan Verma' },
      simulate: { digiLocker: false, videoKyc: true },
    },
  },
];

(async () => {
  for (const s of scenarios) {
    console.log(`\n========== ${s.name} ==========`);
    DigiLocker.verify(s.user);
    VideoKYC.verify(s.user);
    await new Promise(r => setTimeout(r, 1500));
  }
})();
