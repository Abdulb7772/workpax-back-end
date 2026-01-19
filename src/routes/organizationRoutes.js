import express from 'express';
const router = express.Router();
import {
  createOrganization,
  getOrganizations,
  getOrganizationById,
  addUserToOrganization,
  removeUserFromOrganization,
  updateOrganization,
  deleteOrganization,
  getAllUsers,
} from '../controllers/organizationController.js';
import { protect } from '../middleware/auth.middleware.js';
import {
  requireAdmin,
  canManageOrganizations,
} from '../middleware/roleGuard.middleware.js';

// Get all users (for dropdown when adding to org)
router.get('/users', protect, getAllUsers);

// Organization routes
router.post('/', protect, requireAdmin, createOrganization);
router.get('/', protect, getOrganizations);
router.get('/:id', protect, getOrganizationById);
router.put('/:id', protect, canManageOrganizations, updateOrganization);
router.delete('/:id', protect, requireAdmin, deleteOrganization);

// Member management routes
router.post('/add-user', protect, requireAdmin, addUserToOrganization);
router.post('/remove-user', protect, requireAdmin, removeUserFromOrganization);

export default router;
