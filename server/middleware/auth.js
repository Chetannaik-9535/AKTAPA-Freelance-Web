import jwt from 'jsonwebtoken';

export const verifyAdminToken = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'ಪ್ರವೇಶ ನಿರಾಕರಿಸಲಾಗಿದೆ: ದೃಢೀಕರಣ ಟೋಕನ್ ಅಗತ್ಯವಿದೆ / Access denied: Authentication token required'
      });
    }

    const token = authHeader.split(' ')[1];
    const secret =
      process.env.JWT_SECRET ||
      (process.env.NODE_ENV === 'production'
        ? ''
        : 'aktapa_secure_jwt_secret_2026_karnataka_archaka_purohit');

    if (!secret) {
      return res.status(503).json({
        success: false,
        message: 'ಸರ್ವರ್ JWT ಸುರಕ್ಷತಾ ಕೀ ಕಾನ್ಫಿಗರ್ ಆಗಿಲ್ಲ / Server JWT secret is not configured.'
      });
    }

    const decoded = jwt.verify(token, secret);
    req.admin = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'ಅಮಾನ್ಯ ಅಥವಾ ಅವಧಿ ಮೀರಿದ ಟೋಕನ್ / Invalid or expired authentication token',
      error: error.message
    });
  }
};
