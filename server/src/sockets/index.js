import { Server } from 'socket.io';
import { isOriginAllowed } from '../config/cors.js';
import { verifyAccessToken } from '../utils/tokens.js';
import { User } from '../models/index.js';
import { ACCOUNT_STATUS } from '../constants/enums.js';
import { logger } from '../utils/logger.js';

let ioInstance = null;

function parseCookieHeader(header = '') {
  const result = {};
  if (!header) return result;
  header.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx === -1) return;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    result[key] = val;
  });
  return result;
}

export function initSocketServer(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin(origin, callback) {
        if (isOriginAllowed(origin)) return callback(null, true);
        return callback(new Error(`Socket origin ${origin} is not allowed by CORS policy`));
      },
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // Authenticate socket handshake via Bearer token or HttpOnly cookie
  ioInstance.use(async (socket, next) => {
    try {
      const cookies = parseCookieHeader(socket.handshake.headers?.cookie || '');
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization?.startsWith('Bearer ')
          ? socket.handshake.headers.authorization.slice(7).trim()
          : null) ||
        cookies.accessToken;

      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = verifyAccessToken(token);
      const user = await User.findById(decoded.sub).select('_id fullName username role accountStatus isDeleted');
      if (!user || user.isDeleted || user.accountStatus !== ACCOUNT_STATUS.ACTIVE) {
        return next(new Error('Account unavailable'));
      }

      socket.userId = String(user._id);
      socket.user = user;
      return next();
    } catch {
      return next(new Error('Invalid socket token'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const userRoom = `user:${socket.userId}`;
    socket.join(userRoom);
    logger.debug(`Socket connected: ${socket.id} joined ${userRoom}`);

    socket.on('community:join', (communityId) => {
      if (typeof communityId === 'string' && /^[a-f0-9]{24}$/i.test(communityId)) {
        socket.join(`community:${communityId}`);
      }
    });

    socket.on('community:leave', (communityId) => {
      if (typeof communityId === 'string' && /^[a-f0-9]{24}$/i.test(communityId)) {
        socket.leave(`community:${communityId}`);
      }
    });

    socket.on('disconnect', (reason) => {
      logger.debug(`Socket disconnected: ${socket.id} (${reason})`);
    });
  });

  return ioInstance;
}

export function getIO() {
  return ioInstance;
}

export function emitToUser(userId, event, payload) {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${String(userId)}`).emit(event, payload);
}

export function emitToCommunity(communityId, event, payload) {
  if (!ioInstance || !communityId) return;
  ioInstance.to(`community:${String(communityId)}`).emit(event, payload);
}
