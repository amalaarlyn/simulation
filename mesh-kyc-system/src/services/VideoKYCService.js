/**
 * Video KYC module (simulated).
 * Emits a VIDEOKYC_COMPLETED event when the agent's session finishes.
 */
const bus = require('../events/EventBus');
const { VIDEOKYC_COMPLETED } = require('../events/topics');

class VideoKYCService {
  verify(user) {
    console.log(`[videokyc] starting session for ${user.userId}`);
    setTimeout(() => {
      const event = {
        eventId:   `VK-${Date.now()}`,
        source:    'VideoKYCService',
        userId:    user.userId,
        mobile:    user.mobile,
        success:   user.simulate?.videoKyc !== false,
        reason:    user.simulate?.videoKyc === false ? 'Liveness check failed' : 'OK',
        agentId:   'AGT-' + Math.floor(Math.random() * 1000),
        timestamp: new Date().toISOString(),
      };
      bus.publish(VIDEOKYC_COMPLETED, event);
    }, 450);
  }
}

module.exports = new VideoKYCService();
