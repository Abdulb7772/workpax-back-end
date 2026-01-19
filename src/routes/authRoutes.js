import express from 'express';
import { signup, login, getMe, verifyEmail, resendVerification, updateUsername, updatePassword, updateEmail } from '../controllers/authController.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

router.post('/signup', signup);
router.post('/login', login);
router.get('/me', protect, getMe);
router.get('/verify-email/:token', verifyEmail);
router.post('/resend-verification', resendVerification);

// User update routes (protected)
router.put('/update-username', protect, updateUsername);
router.put('/update-password', protect, updatePassword);
router.put('/update-email', protect, updateEmail);

export default router;
