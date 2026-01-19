import express from 'express';
const router = express.Router();
import {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
  addUserToProject,
  removeUserFromProject,
} from '../controllers/projectController.js';
import { protect } from '../middleware/auth.middleware.js';
import {
  requireAdmin,
  requireManagerOrAdmin,
  canCreateProjects,
} from '../middleware/roleGuard.middleware.js';

// Project routes
router.post('/', protect, canCreateProjects, createProject);
router.get('/', protect, getProjects);
router.get('/:id', protect, getProjectById);
router.put('/:id', protect, requireManagerOrAdmin, updateProject);
router.delete('/:id', protect, requireManagerOrAdmin, deleteProject);

// Member management routes
router.post('/add-user', protect, requireManagerOrAdmin, addUserToProject);
router.post('/remove-user', protect, requireManagerOrAdmin, removeUserFromProject);

export default router;
