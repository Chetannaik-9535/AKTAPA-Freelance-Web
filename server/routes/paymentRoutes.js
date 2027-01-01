import express from 'express';
import {
  getFeeConfig,
  initiateCheckout,
  getCheckoutSession,
  verifyRazorpayPayment,
  recordPaymentFailure,
  handleRazorpayWebhook
} from '../controllers/paymentController.js';
import { handlePhotoUpload } from '../middleware/upload.js';

const router = express.Router();

// Server-authoritative fixed Rs. 200 fee & public Razorpay Key ID
router.get('/fee-config', getFeeConfig);

// Step 1: Validate registration fields + photo + Aadhar uniqueness, create locked Rs. 200 Razorpay Order
router.post('/initiate', handlePhotoUpload, initiateCheckout);

// Recover signed checkout session on reload / mobile UPI app switch back
router.get('/session/:orderId', getCheckoutSession);

// Step 2: Cryptographically verify Razorpay payment signature & captured status before issuing Digital ID Card
router.post('/verify', verifyRazorpayPayment);

// Record declined / pending / insufficient funds status without issuing Digital ID Card
router.post('/failure', recordPaymentFailure);

// Server-to-server Razorpay Webhook endpoint (HTTPS in production)
router.post('/webhook', handleRazorpayWebhook);

export default router;
