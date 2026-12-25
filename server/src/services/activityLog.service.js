import { ActivityLog } from '../models/index.js';
import { logger } from '../utils/logger.js';

export async function logActivity({
  actor = null,
  action,
  entityType = '',
  entityId = null,
  community = null,
  details = {},
  req = null,
}) {
  try {
    await ActivityLog.create({
      actor,
      action,
      entityType,
      entityId,
      community,
      details,
      ipAddress: req?.ip || '',
      userAgent: req?.headers?.['user-agent']?.slice(0, 200) || '',
    });
  } catch (err) {
    logger.warn('Failed to write activity log:', err.message);
  }
}
