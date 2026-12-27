import express from 'express';
import {
  getFeeConfig,
  initiateCheckout,
  getCheckoutSession,
  confirmCheckoutPayment
} from '../controllers/paymentController.js';
import { handlePhotoUpload, handleReceiptUpload } from '../middleware/upload.js';

const router = express.Router();

// Server-authoritative fixed Rs. 200 fee & Karnataka Bank UPI metadata
router.get('/fee-config', getFeeConfig);

// Step 1: Validate registration fields + photo + Aadhar uniqueness, issue signed Rs. 200 checkout order
router.post('/initiate', handlePhotoUpload, initiateCheckout);

// Recover signed checkout session on reload / mobile UPI app switch back
router.get('/session/:orderId', getCheckoutSession);

// Step 2: Confirm payment submission with verified HMAC signature + unique 12-digit UTR (+ optional screenshot)
router.post('/confirm', handleReceiptUpload, confirmCheckoutPayment);

export default router;
