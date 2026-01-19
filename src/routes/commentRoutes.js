import express from 'express';
import {
  getTaskComments,
  addComment,
  replyToComment,
  deleteComment,
} from '../controllers/commentController.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

// Get comments for a task
router.get('/task/:taskId', getTaskComments);

// Add a comment to a task
router.post('/task/:taskId', addComment);

// Reply to a comment
router.post('/:commentId/reply', replyToComment);

// Delete a comment
router.delete('/:commentId', deleteComment);

export default router;
