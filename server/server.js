import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { connectDB, isUsingLocalStore, localStore } from './config/db.js';
import memberRoutes from './routes/memberRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import Member from './models/Member.js';
import { initialSeedMembers } from './utils/sampleData.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.set('trust proxy', 1); // Respect Nginx/load-balancer X-Forwarded-For IP headers
const PORT = process.env.PORT || 5000;

// Security Middlewares
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }
  })
);

app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  })
);

// Express rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // limit each IP to 300 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again after 15 minutes.'
  }
});
app.use('/api', limiter);

// Request body parsers (preserve rawBody bytes for Razorpay webhook HMAC verification)
app.use(
  express.json({
    limit: '10mb',
    verify: (req, _res, buf) => {
      if (req.originalUrl && req.originalUrl.startsWith('/api/payments/webhook')) {
        req.rawBody = buf;
      }
    }
  })
);
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static uploads serving
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health Check API
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    app: 'Akhila Karnataka Trimathastha Archakara and Purohitha Kshemabhivruddhi Samiti (Regd) (AKTAPA.)',
    kannadaTitle: 'ಅಖಿಲ ಕರ್ನಾಟಕ ತ್ರಿಮತಸ್ಥ ಅರ್ಚಕರ ಮತ್ತು ಪುರೋಹಿತರ ಕ್ಷೇಮಾಭಿವೃದ್ಧಿ ಸಮಿತಿ. (ರಿ)',
    timestamp: new Date().toISOString(),
    storeType: isUsingLocalStore ? 'Local JSON Store (High Availability)' : 'MongoDB'
  });
});

// Mount Routes
app.use('/api/members', memberRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin', adminRoutes);

// Error Handling Middleware
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
    error: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

// Seed Initial Members if Empty
const seedInitialData = async () => {
  try {
    if (isUsingLocalStore) {
      localStore.seedIfEmpty(initialSeedMembers);
    } else {
      const count = await Member.countDocuments({});
      if (count === 0) {
        await Member.insertMany(initialSeedMembers);
        console.log(`🌱 Seeded ${initialSeedMembers.length} initial members into MongoDB.`);
      }
    }
  } catch (error) {
    // If Mongo failed, seed in local store
    localStore.seedIfEmpty(initialSeedMembers);
  }
};

// Start Server
const startServer = async () => {
  await connectDB();
  await seedInitialData();

  app.listen(PORT, () => {
    console.log(`=======================================================`);
    console.log(`🕉️  AKTAPA API Server running on port: ${PORT}`);
    console.log(`🏛️  ಅಖಿಲ ಕರ್ನಾಟಕ ತ್ರಿಮತಸ್ಥ ಅರ್ಚಕರ ಮತ್ತು ಪುರೋಹಿತರ ಕ್ಷೇಮಾಭಿವೃದ್ಧಿ ಸಮಿತಿ. (ರಿ)`);
    console.log(`🌐 Base URL: http://localhost:${PORT}`);
    console.log(`📂 Uploads directory: http://localhost:${PORT}/uploads/`);
    console.log(`=======================================================`);
  });
};

startServer();
