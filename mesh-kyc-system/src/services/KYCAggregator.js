/**
 * KYCAggregator
 * -------------
 * Listens for completion events from the DigiLocker and VideoKYC modules,
 * pairs them by userId, and decides whether to broadcast:
 *   - AUTHENTICATED_USER  (both succeed)
 *   - TEMPORARY_BLOCK     (any failure or detail mismatch)
 *
 * The aggregated decision is published to the KYC_STATUS_DECIDED topic which
 * the MeshNetworkService consumes.
 */
const bus = require('../events/EventBus');
const {
  DIGILOCKER_COMPLETED,
  VIDEOKYC_COMPLETED,
  KYC_STATUS_DECIDED,
  AUTHENTICATED_USER,
  TEMPORARY_BLOCK,
} = require('../events/topics');

class KYCAggregator {
  constructor() {
    this.pending = new Map(); // userId -> { digiLocker?, videoKyc? }
    bus.subscribe(DIGILOCKER_COMPLETED, e => this._handle(e, 'digiLocker'));
    bus.subscribe(VIDEOKYC_COMPLETED,   e => this._handle(e, 'videoKyc'));
  }

  _handle(event, slot) {
    const entry = this.pending.get(event.userId) || {};
    entry[slot] = event;
    this.pending.set(event.userId, entry);

    if (entry.digiLocker && entry.videoKyc) {
      this.pending.delete(event.userId);
      this._decide(entry.digiLocker, entry.videoKyc);
    }
  }

  _detailsMatch(dl, vk) {
    return dl.mobile === vk.mobile && dl.userId === vk.userId;
  }

  _decide(dl, vk) {
    const bothOk = dl.success && vk.success;
    const matched = this._detailsMatch(dl, vk);
    const isFraud = !bothOk || !matched;

    const reasons = [];
    if (!dl.success) reasons.push(`DigiLocker: ${dl.reason}`);
    if (!vk.success) reasons.push(`VideoKYC: ${vk.reason}`);
    if (!matched)    reasons.push('Cross-module detail mismatch');

    const decision = {
      eventId:   `KYC-${Date.now()}`,
      type:      isFraud ? TEMPORARY_BLOCK : AUTHENTICATED_USER,
      userId:    dl.userId,
      mobile:    dl.mobile,
      riskOfFraud: isFraud,
      reasons,
      sources: {
        digiLocker: { eventId: dl.eventId, success: dl.success, reason: dl.reason },
        videoKyc:   { eventId: vk.eventId, success: vk.success, reason: vk.reason },
      },
      decidedAt: new Date().toISOString(),
    };

    console.log(`[aggregator] decision for ${decision.userId} -> ${decision.type}`);
    bus.publish(KYC_STATUS_DECIDED, decision);
  }
}

module.exports = new KYCAggregator();
