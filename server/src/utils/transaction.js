import mongoose from 'mongoose';
import { logger } from './logger.js';

/**
 * Runs a callback inside a MongoDB transaction when supported (replica sets / Atlas).
 * Falls back cleanly on standalone MongoDB instances so atomic conditional operations still succeed.
 */
export async function runWithOptionalTransaction(fn) {
  let session = null;
  try {
    const topologyType = mongoose.connection?.client?.topology?.description?.type;
    const supportsTransactions = topologyType && topologyType !== 'Single';
    if (!supportsTransactions) {
      return await fn(null);
    }

    session = await mongoose.startSession();
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } catch (err) {
    if (err.codeName === 'IllegalOperation' || String(err.message).includes('Transaction numbers are only allowed')) {
      logger.warn('Transactions unsupported on current MongoDB topology; running without session');
      return await fn(null);
    }
    throw err;
  } finally {
    if (session) {
      await session.endSession();
    }
  }
}
