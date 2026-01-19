import Team from '../models/Team.js';
import User from '../models/User.js';
import Organization from '../models/Organization.js';

// Create a new team
export const createTeam = async (req, res) => {
  try {
    const { name, description, organizationId, members } = req.body;
    const userId = req.user.id;

    // Verify organization exists
    const organization = await Organization.findById(organizationId);
    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found',
      });
    }

    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admins can create teams',
      });
    }

    // Verify all member users exist
    if (members && members.length > 0) {
      const userIds = members.map(m => m.user);
      console.log('Creating team with member IDs:', userIds);
      const users = await User.find({ _id: { $in: userIds } });
      console.log('Found users:', users.length);
      if (users.length !== userIds.length) {
        return res.status(400).json({
          success: false,
          message: 'One or more users not found',
        });
      }
    }

    console.log('Creating team with members:', members);
    const team = await Team.create({
      name,
      description,
      organization: organizationId,
      members: members || [],
      createdBy: userId,
    });

    const populatedTeam = await Team.findById(team._id)
      .populate('organization', 'name')
      .populate('members.user', 'name email')
      .populate('createdBy', 'name email');

    res.status(201).json({
      success: true,
      message: 'Team created successfully',
      data: populatedTeam,
    });
  } catch (error) {
    console.error('Create team error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to create team',
    });
  }
};

// Get all teams (optionally filtered by organization)
export const getAllTeams = async (req, res) => {
  try {
    const { organizationId } = req.query;
    const userId = req.user.id;
    const userRole = req.user.role;

    let query = { isActive: true };

    // Filter by organization if provided
    if (organizationId) {
      query.organization = organizationId;
    }

    // Non-admins can only see teams they're members of
    if (userRole !== 'admin') {
      query['members.user'] = userId;
    }

    const teams = await Team.find(query)
      .populate('organization', 'name')
      .populate('members.user', 'name email role')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: teams,
    });
  } catch (error) {
    console.error('Get teams error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch teams',
    });
  }
};

// Get team by ID
export const getTeamById = async (req, res) => {
  try {
    const { id } = req.params;

    const team = await Team.findById(id)
      .populate('organization', 'name')
      .populate('members.user', 'name email role')
      .populate('createdBy', 'name email');

    if (!team) {
      return res.status(404).json({
        success: false,
        message: 'Team not found',
      });
    }

    res.status(200).json({
      success: true,
      data: team,
    });
  } catch (error) {
    console.error('Get team error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch team',
    });
  }
};

// Update team
export const updateTeam = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, members } = req.body;

    // Only admins can update teams
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admins can update teams',
      });
    }

    const team = await Team.findById(id);
    if (!team) {
      return res.status(404).json({
        success: false,
        message: 'Team not found',
      });
    }

    // Update fields
    if (name) team.name = name;
    if (description !== undefined) team.description = description;
    if (members) team.members = members;

    await team.save();

    const updatedTeam = await Team.findById(id)
      .populate('organization', 'name')
      .populate('members.user', 'name email role')
      .populate('createdBy', 'name email');

    res.status(200).json({
      success: true,
      message: 'Team updated successfully',
      data: updatedTeam,
    });
  } catch (error) {
    console.error('Update team error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to update team',
    });
  }
};

// Add member to team
export const addMemberToTeam = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId, role } = req.body;

    // Only admins can add members
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admins can add team members',
      });
    }

    const team = await Team.findById(id);
    if (!team) {
      return res.status(404).json({
        success: false,
        message: 'Team not found',
      });
    }

    // Check if user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Check if already a member
    const existingMember = team.members.find(
      m => m.user.toString() === userId
    );
    if (existingMember) {
      return res.status(400).json({
        success: false,
        message: 'User is already a team member',
      });
    }

    team.members.push({
      user: userId,
      role: role || 'member',
      joinedAt: new Date(),
    });

    await team.save();

    const updatedTeam = await Team.findById(id)
      .populate('organization', 'name')
      .populate('members.user', 'name email role')
      .populate('createdBy', 'name email');

    res.status(200).json({
      success: true,
      message: 'Member added successfully',
      data: updatedTeam,
    });
  } catch (error) {
    console.error('Add member error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to add member',
    });
  }
};

// Remove member from team
export const removeMemberFromTeam = async (req, res) => {
  try {
    const { id, userId } = req.params;

    // Only admins can remove members
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admins can remove team members',
      });
    }

    const team = await Team.findById(id);
    if (!team) {
      return res.status(404).json({
        success: false,
        message: 'Team not found',
      });
    }

    team.members = team.members.filter(
      m => m.user.toString() !== userId
    );

    await team.save();

    const updatedTeam = await Team.findById(id)
      .populate('organization', 'name')
      .populate('members.user', 'name email role')
      .populate('createdBy', 'name email');

    res.status(200).json({
      success: true,
      message: 'Member removed successfully',
      data: updatedTeam,
    });
  } catch (error) {
    console.error('Remove member error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to remove member',
    });
  }
};

// Update member role in team
export const updateMemberRole = async (req, res) => {
  try {
    const { id, userId } = req.params;
    const { role } = req.body;

    // Only admins can update roles
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admins can update member roles',
      });
    }

    if (!['admin', 'manager', 'member'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role',
      });
    }

    const team = await Team.findById(id);
    if (!team) {
      return res.status(404).json({
        success: false,
        message: 'Team not found',
      });
    }

    const member = team.members.find(
      m => m.user.toString() === userId
    );

    if (!member) {
      return res.status(404).json({
        success: false,
        message: 'Member not found in team',
      });
    }

    member.role = role;
    await team.save();

    const updatedTeam = await Team.findById(id)
      .populate('organization', 'name')
      .populate('members.user', 'name email role')
      .populate('createdBy', 'name email');

    res.status(200).json({
      success: true,
      message: 'Member role updated successfully',
      data: updatedTeam,
    });
  } catch (error) {
    console.error('Update member role error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to update member role',
    });
  }
};

// Delete team
export const deleteTeam = async (req, res) => {
  try {
    const { id } = req.params;

    // Only admins can delete teams
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admins can delete teams',
      });
    }

    const team = await Team.findById(id);
    if (!team) {
      return res.status(404).json({
        success: false,
        message: 'Team not found',
      });
    }

    team.isActive = false;
    await team.save();

    res.status(200).json({
      success: true,
      message: 'Team deleted successfully',
    });
  } catch (error) {
    console.error('Delete team error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to delete team',
    });
  }
};
