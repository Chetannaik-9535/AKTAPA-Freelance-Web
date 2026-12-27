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
    const secret = process.env.JWT_SECRET || 'aktapa_secure_jwt_secret_2026_karnataka_archaka_purohit';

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
