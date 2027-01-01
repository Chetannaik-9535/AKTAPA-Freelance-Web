import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { memberStore } from './config/memberStore.js';
import memberRoutes from './routes/memberRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import { initialSeedMembers } from './utils/sampleData.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
app.set('trust proxy', 1); // Respect Hostinger/Nginx reverse proxy headers
const PORT = process.env.PORT || 5000;

// Security Middlewares (Permit Razorpay Checkout popup/frames, Google Fonts, & data/blob QR/ID images)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: [
          "'self'",
          'https://checkout.razorpay.com',
          'https://cdn.razorpay.com',
          'https://*.razorpay.com'
        ],
        styleSrc: [
          "'self'",
          "'unsafe-inline'",
          'https://fonts.googleapis.com',
          'https://*.razorpay.com'
        ],
        fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https://*.razorpay.com', 'https://cdn.razorpay.com'],
        connectSrc: [
          "'self'",
          'https://*.razorpay.com',
          'https://api.razorpay.com',
          'https://lumberjack.razorpay.com'
        ],
        frameSrc: ["'self'", 'https://*.razorpay.com', 'https://api.razorpay.com'],
        childSrc: ["'self'", 'https://*.razorpay.com'],
        objectSrc: ["'none'"]
      }
    }
  })
);

app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  })
);

// Express rate limiting for API endpoints
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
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

// Static uploaded member photos & payment receipts
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health Check API
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    app: 'Akhila Karnataka Trimathastha Archakara and Purohitha Kshemabhivruddhi Samiti (Regd) (AKTAPA.)',
    kannadaTitle: 'ಅಖಿಲ ಕರ್ನಾಟಕ ತ್ರಿಮತಸ್ಥ ಅರ್ಚಕರ ಮತ್ತು ಪುರೋಹಿತರ ಕ್ಷೇಮಾಭಿವೃದ್ಧಿ ಸಮಿತಿ. (ರಿ)',
    timestamp: new Date().toISOString(),
    storeType: memberStore.getLabel(),
    dbMode: memberStore.getMode()
  });
});

// Mount API Routes
app.use('/api/members', memberRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin', adminRoutes);

// JSON 404 for unmatched /api routes
app.use('/api', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found'
  });
});

// Serve built Vite frontend in single-server production (Hostinger / VPS)
const clientDistDir = path.join(__dirname, '../client/dist');
const clientIndexHtml = path.join(clientDistDir, 'index.html');
if (fs.existsSync(clientIndexHtml)) {
  app.use(express.static(clientDistDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      return next();
    }
    return res.sendFile(clientIndexHtml);
  });
}

// Global Error Handling Middleware
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
    error: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

// Start Server
const startServer = async () => {
  await memberStore.initStore();
  if (process.env.NODE_ENV !== 'production' || process.env.SEED_SAMPLE_DATA === 'true') {
    await memberStore.seedIfEmpty(initialSeedMembers);
  }

  app.listen(PORT, () => {
    console.log(`=======================================================`);
    console.log(`🕉️  AKTAPA API Server running on port: ${PORT}`);
    console.log(`🏛️  ಅಖಿಲ ಕರ್ನಾಟಕ ತ್ರಿಮತಸ್ಥ ಅರ್ಚಕರ ಮತ್ತು ಪುರೋಹಿತರ ಕ್ಷೇಮಾಭಿವೃದ್ಧಿ ಸಮಿತಿ. (ರಿ)`);
    console.log(`💾  Active Data Store: ${memberStore.getLabel()}`);
    console.log(`🌐  Frontend Static UI: ${fs.existsSync(clientIndexHtml) ? 'Enabled (client/dist)' : 'Dev API Mode'}`);
    console.log(`=======================================================`);
  });
};

startServer();
