# Mesh KYC Notification System

An event-driven KYC notification system that synchronises verification status
across a simulated bank mesh network.

## Architecture

```
 ┌─────────────────┐    DIGILOCKER_COMPLETED    ┌──────────────────┐
 │ DigiLockerService│ ────────────────────────► │                  │
 └─────────────────┘                            │                  │
                                                │  KYCAggregator   │
 ┌─────────────────┐    VIDEOKYC_COMPLETED      │  (Pub/Sub)       │
 │ VideoKYCService │ ────────────────────────►  │                  │
 └─────────────────┘                            └────────┬─────────┘
                                                         │ KYC_STATUS_DECIDED
                                                         ▼
                                                ┌──────────────────┐
                                                │ MeshNetworkService│
                                                │  (sign + fan-out) │
                                                └────────┬─────────┘
                                  signed webhooks (RSA-SHA256)
                          ┌──────────────┬─────────────┬──────────────┐
                          ▼              ▼             ▼              ▼
                       BANK-A         BANK-B         BANK-C         BANK-N
```

## Components

| File | Responsibility |
|------|----------------|
| `src/events/EventBus.js` | In-process Pub/Sub (swap for Kafka/Redis/NATS in prod). |
| `src/services/DigiLockerService.js` | Emits `DIGILOCKER_COMPLETED`. |
| `src/services/VideoKYCService.js` | Emits `VIDEOKYC_COMPLETED`. |
| `src/services/KYCAggregator.js` | Pairs both events, decides `AUTHENTICATED_USER` or `TEMPORARY_BLOCK`. |
| `src/services/MeshNetworkService.js` | Signs the decision and fans it out to every peer bank webhook with retries. |
| `src/peers/PeerBankServer.js` | Express webhook receiver that verifies the RSA signature. |
| `src/utils/crypto.js` | Canonical-JSON + RSA-SHA256 sign/verify. |
| `src/utils/keys.js` | Generates and loads the RSA-2048 key pair. |

## Decision Logic

| DigiLocker | VideoKYC | Details Match | Broadcast |
|:-:|:-:|:-:|:-:|
| ✅ | ✅ | ✅ | `AUTHENTICATED_USER` |
| ❌ | * | * | `TEMPORARY_BLOCK` (riskOfFraud=true, includes mobile) |
| * | ❌ | * | `TEMPORARY_BLOCK` (riskOfFraud=true, includes mobile) |
| ✅ | ✅ | ❌ | `TEMPORARY_BLOCK` (riskOfFraud=true) |

## Security

- Every broadcast envelope is signed using **RSA-SHA256** over a **canonical-JSON** representation of the payload (sorted keys → deterministic).
- Each peer bank verifies the signature against the publisher's public key (`keys/public.pem`).
- Envelopes carry a `messageId` (UUIDv4) and `issuedAt`. Receivers reject duplicates and messages older than 5 minutes (replay protection).
- The signature is also sent in the `X-Mesh-Signature` HTTP header for inspection.
- For confidentiality (in addition to integrity), the same envelope can be wrapped in JWE (RSA-OAEP + AES-GCM) — drop-in via `crypto.publicEncrypt`/`privateDecrypt`.

## Running

```bash
cd mesh-kyc-system
npm install

# Terminal 1-3: peer banks
PORT=4001 BANK_ID=BANK-A npm run peers
PORT=4002 BANK_ID=BANK-B npm run peers
PORT=4003 BANK_ID=BANK-C npm run peers

# Terminal 4: publisher running 3 demo scenarios
npm start
```

You should see each peer log incoming `AUTHENTICATED_USER` / `TEMPORARY_BLOCK`
messages with successful signature verification.

## Sample TEMPORARY_BLOCK envelope

```json
{
  "payload": {
    "messageType": "TEMPORARY_BLOCK",
    "userId": "USR-1003",
    "mobile": "+919876500003",
    "riskOfFraud": true,
    "reasons": ["DigiLocker: Aadhaar/PAN mismatch"],
    "decidedAt": "2026-04-29T17:45:00.123Z",
    "messageId": "1f8a...e7c2",
    "issuedAt": "2026-04-29T17:45:00.130Z",
    "issuer": "PUBLISHER-BANK"
  },
  "signature": "Tg5p...base64...==",
  "algorithm": "RSA-SHA256",
  "publisher": "MeshNetworkService:PUBLISHER-BANK"
}
```
