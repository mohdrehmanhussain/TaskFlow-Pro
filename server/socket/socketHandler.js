const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Map of userId -> Set of socketIds (supports multiple tabs/devices per user)
const onlineSockets = new Map();

const setupSocket = (io) => {
  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace('Bearer ', '');

      if (!token) {
        return next(new Error('Authentication required for real-time connection'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('name email avatar avatarColor role');
      if (!user) {
        return next(new Error('User not found'));
      }

      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Invalid real-time authentication token'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.user._id.toString();

    // Join personal notification room
    socket.join(`user:${userId}`);

    // Track active sockets for presence
    if (!onlineSockets.has(userId)) {
      onlineSockets.set(userId, new Set());
    }
    onlineSockets.get(userId).add(socket.id);

    try {
      await User.findByIdAndUpdate(userId, { isOnline: true, lastSeen: new Date() });
    } catch (err) {
      console.error('[Socket] Presence update error:', err.message);
    }

    // Broadcast updated online users list & user presence
    const emitOnlineList = () => {
      io.emit('users:online', [...onlineSockets.keys()]);
    };

    io.emit('user:presence', { userId, isOnline: true, lastSeen: new Date() });
    emitOnlineList();

    // Room subscriptions
    socket.on('project:join', (projectId) => {
      if (projectId) {
        socket.join(`project:${projectId}`);
      }
    });

    socket.on('project:leave', (projectId) => {
      if (projectId) {
        socket.leave(`project:${projectId}`);
      }
    });

    socket.on('task:join', (taskId) => {
      if (taskId) {
        socket.join(`task:${taskId}`);
      }
    });

    socket.on('task:leave', (taskId) => {
      if (taskId) {
        socket.leave(`task:${taskId}`);
      }
    });

    // Live typing indicator inside task comments
    socket.on('comment:typing', ({ taskId, isTyping }) => {
      if (!taskId) return;
      socket.to(`task:${taskId}`).emit('comment:typing', {
        taskId,
        userId,
        name: socket.user.name,
        isTyping: Boolean(isTyping),
      });
    });

    socket.on('disconnect', async () => {
      const userSet = onlineSockets.get(userId);
      if (userSet) {
        userSet.delete(socket.id);
        if (userSet.size === 0) {
          onlineSockets.delete(userId);
          const lastSeen = new Date();
          try {
            await User.findByIdAndUpdate(userId, { isOnline: false, lastSeen });
          } catch (err) {
            console.error('[Socket] Disconnect presence error:', err.message);
          }
          io.emit('user:presence', { userId, isOnline: false, lastSeen });
          emitOnlineList();
        }
      }
    });
  });
};

module.exports = setupSocket;
