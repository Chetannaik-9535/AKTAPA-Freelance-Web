import express from 'express';
import { registerMember, verifyMember, getMemberById } from '../controllers/memberController.js';
import { handlePhotoUpload } from '../middleware/upload.js';

const router = express.Router();

// Public Member Registration with photo upload (required, max 2 MB)
router.post('/register', handlePhotoUpload, registerMember);

// Public Verification endpoint (supports both direct path with slashes, encoded IDs, and query params)
router.get('/verify/:membershipId(*)?', (req, res, next) => {
  if (req.params && req.params[0]) {
    req.params.membershipId = req.params[0];
  }
  return verifyMember(req, res, next);
});

router.get('/verify', verifyMember);

// Get single member details by Membership ID
router.get('/:membershipId(*)?', (req, res, next) => {
  if (req.params && req.params[0]) {
    req.params.membershipId = req.params[0];
  }
  return getMemberById(req, res, next);
});

export default router;
