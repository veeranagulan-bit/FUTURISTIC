import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Hospital from '../models/Hospital.js';

export function setupSocketIO(io) {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Authentication required for Socket.IO'));
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || 'bloodconnect_dev_jwt_secret_2026_secure'
      );
      const user = await User.findById(decoded.id).select('-passwordHash');
      if (!user || !user.isActive) return next(new Error('Invalid user'));
      socket.user = user;
      next();
    } catch {
      next(new Error('Invalid socket token'));
    }
  });

  io.on('connection', async (socket) => {
    const user = socket.user;
    socket.join(`user:${user._id}`);
    socket.join(`role:${user.role}`);

    if (user.role === 'hospital') {
      const hospitals = await Hospital.find({ authorizedUsers: user._id }).select('_id');
      hospitals.forEach((h) => socket.join(`hospital:${h._id}`));
    }

    socket.emit('socket:connected', {
      userId: user._id,
      role: user.role,
    });

    socket.on('disconnect', () => {
      // Cleanup handled automatically by Socket.IO rooms
    });
  });
}
