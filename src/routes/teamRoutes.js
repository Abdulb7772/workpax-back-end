import express from 'express';
const router = express.Router();
import {
  createTeam,
  getAllTeams,
  getTeamById,
  updateTeam,
  addMemberToTeam,
  removeMemberFromTeam,
  updateMemberRole,
  deleteTeam,
} from '../controllers/teamController.js';
import { protect } from '../middleware/auth.middleware.js';

// Public route for getting teams (for signup)
router.get('/public', async (req, res) => {
  try {
    const Team = (await import('../models/Team.js')).default;
    const teams = await Team.find({ isActive: true })
      .populate('organization', 'name')
      .select('name organization')
      .sort({ createdAt: -1 });
    
    res.status(200).json({
      success: true,
      data: teams,
    });
  } catch (error) {
    console.error('Get public teams error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch teams',
    });
  }
});

// Team routes
router.post('/', protect, createTeam);
router.get('/', protect, getAllTeams);
router.get('/:id', protect, getTeamById);
router.put('/:id', protect, updateTeam);
router.post('/:id/members', protect, addMemberToTeam);
router.delete('/:id/members/:userId', protect, removeMemberFromTeam);
router.patch('/:id/members/:userId/role', protect, updateMemberRole);
router.delete('/:id', protect, deleteTeam);

export default router;
