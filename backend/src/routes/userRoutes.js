
const express = require('express');
const authenticateToken = require('../middleware/authMiddleware');
const {
  updateProfile,
  updatePassword,
} = require('../controllers/userController');

const router = express.Router();

router.use(authenticateToken);

router.get('/profile', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'You have accessed a protected route.',
    user: req.user,
  });
});

router.patch('/profile', updateProfile);
router.patch('/password', updatePassword);

module.exports = router;
