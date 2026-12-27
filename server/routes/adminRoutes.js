import express from 'express';
import {
  loginAdmin,
  getMembers,
  updateMemberStatus,
  exportMembersCsv,
  getStats,
  deleteMember,
  createVipMember
} from '../controllers/adminController.js';
import { verifyAdminToken } from '../middleware/auth.js';
import { uploadPhoto } from '../middleware/upload.js';

const router = express.Router();

// Admin Authentication
router.post('/login', loginAdmin);

// Protected Admin Endpoints
router.get('/members', verifyAdminToken, getMembers);
router.post('/members/vip', verifyAdminToken, uploadPhoto.single('photo'), createVipMember);
router.put('/members/:id/status', verifyAdminToken, updateMemberStatus);
router.delete('/members/:id', verifyAdminToken, deleteMember);
router.get('/export-csv', verifyAdminToken, exportMembersCsv);
router.get('/stats', verifyAdminToken, getStats);

export default router;
