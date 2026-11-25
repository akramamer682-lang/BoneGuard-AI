const ActivityLog = require('../models/ActivityLog');

class NotificationService {
  async logActivity({ userId = null, action, resourceType, resourceId = null, metadata = {} }) {
    try {
      await ActivityLog.create({
        userId,
        action,
        resourceType,
        resourceId: resourceId ? String(resourceId) : null,
        metadata,
      });
    } catch (error) {
      // Security & audit logging should never crash primary operations
      console.error('[ActivityLog Error]', error.message);
    }
  }

  async getRecentNotificationsForUser(userId, limit = 15) {
    const filter = userId ? { userId } : {};
    return ActivityLog.find(filter)
      .sort({ timestamp: -1 })
      .limit(limit)
      .lean();
  }
}

module.exports = new NotificationService();
