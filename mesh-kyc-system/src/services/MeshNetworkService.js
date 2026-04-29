/**
 * MeshNetworkService
 * ------------------
 * Pub/Sub subscriber + Webhook fan-out publisher.
 *
 * Responsibilities:
 *   1. Subscribes to the internal KYC_STATUS_DECIDED topic on the EventBus.
 *   2. Wraps each decision in a signed envelope (RSA-SHA256).
 *   3. Fans the envelope out concurrently to every registered peer bank
 *      webhook endpoint (POST /mesh/inbox).
 *   4. Retries on transient failures with exponential backoff.
 *
 * Security model:
 *   - Every broadcast is signed with the publisher's RSA private key.
 *   - Peer banks verify with the publisher's public key (fingerprint-pinned).
 *   - Each envelope carries a UUID + timestamp; receivers reject duplicates
 *     and stale messages (>5 min old) for replay protection.
 */
const axios = require('axios');
const crypto = require('crypto');

const bus     = require('../events/EventBus');
const { sign } = require('../utils/crypto');
const { ensureKeys } = require('../utils/keys');
const {
  KYC_STATUS_DECIDED,
  AUTHENTICATED_USER,
  TEMPORARY_BLOCK,
} = require('../events/topics');

class MeshNetworkService {
  /**
   * @param {Object} opts
   * @param {string} opts.bankId        - Identifier of the publisher bank
   * @param {string[]} opts.peers       - List of peer bank webhook URLs
   * @param {number} [opts.maxRetries]  - Max retry attempts per peer
   * @param {number} [opts.retryDelayMs]- Initial retry delay (exp backoff)
   */
  constructor({ bankId, peers, maxRetries = 3, retryDelayMs = 400 }) {
    this.bankId       = bankId;
    this.peers        = [...peers];
    this.maxRetries   = maxRetries;
    this.retryDelayMs = retryDelayMs;

    const { privateKey, publicKey } = ensureKeys();
    this.privateKey = privateKey;
    this.publicKey  = publicKey;

    bus.subscribe(KYC_STATUS_DECIDED, decision => this.broadcast(decision));
    console.log(`[mesh] MeshNetworkService active for ${this.bankId} with ${this.peers.length} peer(s)`);
  }

  registerPeer(url) {
    if (!this.peers.includes(url)) this.peers.push(url);
  }

  unregisterPeer(url) {
    this.peers = this.peers.filter(p => p !== url);
  }

  _buildPayload(decision) {
    if (decision.type === TEMPORARY_BLOCK) {
      return {
        messageType:   TEMPORARY_BLOCK,
        userId:        decision.userId,
        mobile:        decision.mobile,
        riskOfFraud:   true,
        reasons:       decision.reasons,
        decidedAt:     decision.decidedAt,
      };
    }
    return {
      messageType:   AUTHENTICATED_USER,
      userId:        decision.userId,
      mobile:        decision.mobile,
      riskOfFraud:   false,
      decidedAt:     decision.decidedAt,
    };
  }

  _envelope(payload) {
    const enriched = {
      ...payload,
      messageId: crypto.randomUUID(),
      issuedAt:  new Date().toISOString(),
      issuer:    this.bankId,
    };
    const signature = sign(enriched, this.privateKey);
    return {
      payload:   enriched,
      signature,
      algorithm: 'RSA-SHA256',
      publisher: `MeshNetworkService:${this.bankId}`,
    };
  }

  async broadcast(decision) {
    const payload  = this._buildPayload(decision);
    const envelope = this._envelope(payload);

    console.log(`[mesh] broadcasting ${payload.messageType} (msg ${envelope.payload.messageId}) to ${this.peers.length} peer(s)`);

    const results = await Promise.allSettled(
      this.peers.map(url => this._sendWithRetry(url, envelope))
    );

    results.forEach((r, i) => {
      const url = this.peers[i];
      if (r.status === 'fulfilled') {
        console.log(`[mesh] OK   -> ${url} (status ${r.value})`);
      } else {
        console.error(`[mesh] FAIL -> ${url} : ${r.reason.message}`);
      }
    });

    return results;
  }

  async _sendWithRetry(url, envelope) {
    let attempt = 0;
    while (true) {
      try {
        const res = await axios.post(url, envelope, {
          timeout: 4000,
          headers: {
            'Content-Type': 'application/json',
            'X-Mesh-Publisher': envelope.publisher,
            'X-Mesh-Signature': envelope.signature,
            'X-Mesh-Algorithm': envelope.algorithm,
          },
        });
        return res.status;
      } catch (err) {
        attempt += 1;
        if (attempt > this.maxRetries) throw err;
        const wait = this.retryDelayMs * Math.pow(2, attempt - 1);
        console.warn(`[mesh] retry ${attempt}/${this.maxRetries} -> ${url} in ${wait}ms (${err.message})`);
        await new Promise(r => setTimeout(r, wait));
      }
    }
  }
}

module.exports = MeshNetworkService;
