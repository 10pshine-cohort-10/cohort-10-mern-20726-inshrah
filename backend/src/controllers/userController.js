const bcrypt = require('bcryptjs');
const {
  findUserById,
  updateUserName,
  changeUserPassword,
} = require('../models/userModel');

const updateProfile = async (req, res, next) => {
  try {
    const { name } = req.body || {};

    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid name.',
      });
    }

    const normalizedName = name.trim();
    if (normalizedName.length > 100) {
      return res.status(400).json({
        success: false,
        message: 'Name cannot exceed 100 characters.',
      });
    }

    const user = await updateUserName(req.user.id, normalizedName);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    req.log?.info({ userId: req.user.id }, 'User profile updated');

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user,
    });
  } catch (error) {
    next(error);
  }
};

const updatePassword = async (req, res, next) => {
  const { currentPassword, newPassword, confirmNewPassword } = req.body || {};

  if (!currentPassword || !newPassword || !confirmNewPassword) {
    return res.status(400).json({
      success: false,
      message: 'Current password, new password, and confirmation are required.',
    });
  }

  if (
    typeof currentPassword !== 'string' ||
    typeof newPassword !== 'string' ||
    typeof confirmNewPassword !== 'string'
  ) {
    return res.status(400).json({
      success: false,
      message: 'Invalid input format.',
    });
  }

  if (newPassword.length < 8) {
    return res.status(400).json({
      success: false,
      message: 'Password must be at least 8 characters long.',
    });
  }

  if (newPassword !== confirmNewPassword) {
    return res.status(400).json({
      success: false,
      message: 'New password and confirmation do not match.',
    });
  }

  try {
    const user = await findUserById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    const isCurrentPasswordValid = await bcrypt.compare(
      currentPassword,
      user.password_hash,
    );

    if (!isCurrentPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 12);
    const updatedUser = await changeUserPassword(
      req.user.id,
      user.password_hash,
      newPasswordHash,
    );

    if (!updatedUser) {
      return res.status(401).json({
        success: false,
        message: 'Current password is no longer valid. Please sign in again.',
      });
    }

    req.log?.info({ userId: req.user.id }, 'User password changed');

    return res.status(200).json({
      success: true,
      message: 'Password changed successfully. Please sign in again.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  updateProfile,
  updatePassword,
};
