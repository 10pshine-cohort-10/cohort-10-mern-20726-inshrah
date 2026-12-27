
const jwt = require('jsonwebtoken');
const { getUserTokenVersion } = require('../models/userModel');

const authenticateToken = async (req, res, next) => {
  let decoded;
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token is required.',
      });
    }

    const token = authHeader.split(' ')[1];

    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token.',
    });
  }

  if (
    !decoded ||
    !Number.isSafeInteger(decoded.id) ||
    !Number.isSafeInteger(decoded.tokenVersion) ||
    decoded.tokenVersion < 0
  ) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token.',
    });
  }

  try {
    const currentTokenVersion = await getUserTokenVersion(decoded.id);

    if (currentTokenVersion === undefined || currentTokenVersion !== decoded.tokenVersion) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired authentication token.',
      });
    }

    req.user = {
      id: decoded.id,
      email: decoded.email,
    };

    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = authenticateToken;
