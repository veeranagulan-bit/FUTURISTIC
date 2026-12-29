import 'dotenv/config';
import http from 'http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { Server as SocketIOServer } from 'socket.io';

import { connectDB } from './config/db.js';
import { seedIfEmpty } from './utils/seedData.js';
import { setupSocketIO } from './sockets/socketHandler.js';
import { errorHandler } from './middleware/errorHandler.js';
import { submitDonorResponse } from './controllers/requestController.js';
import { protect, authorizeRoles } from './middleware/auth.js';

import authRoutes from './routes/authRoutes.js';
import donorRoutes from './routes/donorRoutes.js';
import requestRoutes from './routes/requestRoutes.js';
import hospitalRoutes from './routes/hospitalRoutes.js';
import campRoutes from './routes/campRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

const app = express();
const server = http.createServer(app);

const allowedOrigins = [
  process.env.CLIENT_URL || 'http://localhost:5173',
  'http://localhost:5173',
  'http://192.168.1.10:5173',
  'http://localhost',
  'https://localhost',
  'capacitor://localhost',
];
const corsOptions = {
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
    return cb(null, true); // Allow mobile APK / dynamic LAN origins
  },
  credentials: true,
};

const io = new SocketIOServer(server, {
  cors: corsOptions,
});
app.set('io', io);
setupSocketIO(io);

// Security & Middleware
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors(corsOptions));
app.use(express.json({ limit: '2mb' }));
app.use(morgan('dev'));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 400,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', apiLimiter);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'BloodConnect API',
    timestamp: new Date().toISOString(),
  });
});

// Core REST API Routes
app.use('/api/auth', authRoutes);
app.use('/api/donors', donorRoutes);
app.use('/api/requests', requestRoutes);
// Direct /api/responses alias as specified in guide
app.post('/api/responses', protect, authorizeRoles('donor'), submitDonorResponse);
app.use('/api', hospitalRoutes); // /api/hospitals, /api/inventory
app.use('/api/camps', campRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);

app.use(errorHandler);

const PORT = Number(process.env.PORT || 5000);

async function start() {
  await connectDB();
  await seedIfEmpty();
  server.listen(PORT, () => {
    console.log(`🚀 BloodConnect backend running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
