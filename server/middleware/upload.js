import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.join(__dirname, '../uploads/photos');
const receiptUploadDir = path.join(__dirname, '../uploads/payments');

// Ensure destination directories exist
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}
if (!fs.existsSync(receiptUploadDir)) {
  fs.mkdirSync(receiptUploadDir, { recursive: true });
}

// Storage Configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const cleanBase = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9]/g, '_').substring(0, 15);
    const uniqueName = `member_${Date.now()}_${cleanBase}${ext}`;
    cb(null, uniqueName);
  }
});

// File filter for images only
const fileFilter = (req, file, cb) => {
  const allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPEG, PNG, and WebP images are allowed.'), false);
  }
};

export const MAX_PHOTO_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB max

export const uploadPhoto = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_PHOTO_SIZE_BYTES
  }
});

// Middleware wrapper to return clean JSON errors when photo exceeds 2 MB or has an invalid format
export const handlePhotoUpload = (req, res, next) => {
  uploadPhoto.single('photo')(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        code: 'PHOTO_TOO_LARGE',
        field: 'photo',
        message: 'ಚಿತ್ರದ ಗಾತ್ರ 2MB ಗಿಂತ ಕಡಿಮೆ ಇರಬೇಕು / Photo exceeds 2 MB. Please add a photo below 2 MB.'
      });
    }

    return res.status(400).json({
      success: false,
      code: 'INVALID_PHOTO_TYPE',
      field: 'photo',
      message: err.message || 'ದಯವಿಟ್ಟು JPEG, PNG ಅಥವಾ WebP ಚಿತ್ರವನ್ನು ಆಯ್ಕೆಮಾಡಿ / Invalid image file.'
    });
  });
};

// Optional payment screenshot receipt storage
const receiptStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, receiptUploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const uniqueName = `receipt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`;
    cb(null, uniqueName);
  }
});

export const uploadReceipt = multer({
  storage: receiptStorage,
  fileFilter,
  limits: {
    fileSize: MAX_PHOTO_SIZE_BYTES
  }
});

export const handleReceiptUpload = (req, res, next) => {
  uploadReceipt.single('paymentProof')(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        code: 'RECEIPT_TOO_LARGE',
        message: 'ರಸೀದಿ ಚಿತ್ರದ ಗಾತ್ರ 2MB ಗಿಂತ ಕಡಿಮೆ ಇರಬೇಕು / Payment screenshot must be below 2 MB.'
      });
    }

    return res.status(400).json({
      success: false,
      code: 'INVALID_RECEIPT_TYPE',
      message: err.message || 'ದಯವಿಟ್ಟು JPEG, PNG ಅಥವಾ WebP ರಸೀದಿ ಚಿತ್ರವನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ / Invalid receipt image format.'
    });
  });
};
