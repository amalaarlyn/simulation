/**
 * In-process Pub/Sub bus.
 * In production this would be Kafka / Redis Streams / NATS / SQS.
 *
 * Topics used in this project:
 *   - DIGILOCKER_COMPLETED   — emitted by the DigiLocker module
 *   - VIDEOKYC_COMPLETED     — emitted by the VideoKYC module
 *   - KYC_STATUS_DECIDED     — internal: aggregated decision
 *
 * The MeshNetworkService listens on KYC_STATUS_DECIDED and fans out signed
 * webhooks to peer banks.
 */
const { EventEmitter } = require('events');

class EventBus extends EventEmitter {
  publish(topic, message) {
    console.log(`\n[bus] >>> publish topic="${topic}" id=${message.eventId || '-'}`);
    this.emit(topic, message);
  }

  subscribe(topic, handler) {
    console.log(`[bus] <-- subscribe topic="${topic}"`);
    this.on(topic, handler);
  }
}

module.exports = new EventBus();
