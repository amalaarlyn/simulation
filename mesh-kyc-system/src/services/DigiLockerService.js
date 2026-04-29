/**
 * DigiLocker module (simulated).
 * Emits a DIGILOCKER_COMPLETED event when its check finishes.
 *
 * Result shape:
 *   {
 *     userId, mobile, success: bool,
 *     reason, payload: { aadhaar, pan, name, dob }
 *   }
 */
const bus = require('../events/EventBus');
const { DIGILOCKER_COMPLETED } = require('../events/topics');

class DigiLockerService {
  verify(user) {
    console.log(`[digilocker] starting verification for ${user.userId}`);
    setTimeout(() => {
      const event = {
        eventId:  `DL-${Date.now()}`,
        source:   'DigiLockerService',
        userId:   user.userId,
        mobile:   user.mobile,
        success:  user.simulate?.digiLocker !== false,
        reason:   user.simulate?.digiLocker === false ? 'Aadhaar/PAN mismatch' : 'OK',
        payload:  user.payload || {},
        timestamp: new Date().toISOString(),
      };
      bus.publish(DIGILOCKER_COMPLETED, event);
    }, 250);
  }
}

module.exports = new DigiLockerService();
