import express from 'express';
const router = express.Router();
import {
  createTask,
  getTasksByProject,
  getTaskById,
  updateTask,
  deleteTask,
  getAllTasks,
} from '../controllers/taskController.js';
import { protect } from '../middleware/auth.middleware.js';
import { requireManagerOrAdmin } from '../middleware/roleGuard.middleware.js';

// Task routes
router.post('/', protect, createTask);
router.get('/', protect, getAllTasks);
router.get('/project/:projectId', protect, getTasksByProject);
router.get('/:id', protect, getTaskById);
router.put('/:id', protect, updateTask);
router.delete('/:id', protect, requireManagerOrAdmin, deleteTask);

export default router;
