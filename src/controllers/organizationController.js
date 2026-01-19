import Organization from '../models/Organization.js';
import User from '../models/User.js';

// Create a new organization
export const createOrganization = async (req, res) => {
  try {
    const { name, description, members } = req.body;
    const userId = req.user.id;

    // Check if organization name already exists
    const existingOrg = await Organization.findOne({ name });
    if (existingOrg) {
      return res.status(400).json({
        success: false,
        message: 'Organization name already exists',
      });
    }

    // Start with creator as admin
    const orgMembers = [
      {
        user: userId,
        role: 'admin',
      },
    ];

    // Add additional members if provided
    if (members && Array.isArray(members) && members.length > 0) {
      for (const member of members) {
        // Validate user exists
        const userExists = await User.findById(member.userId);
        if (userExists && member.userId !== userId) {
          orgMembers.push({
            user: member.userId,
            role: member.role || 'member',
          });
        }
      }
    }

    // Create organization
    const organization = await Organization.create({
      name,
      description,
      createdBy: userId,
      members: orgMembers,
    });

    const populatedOrg = await Organization.findById(organization._id)
      .populate('createdBy', 'name email')
      .populate('members.user', 'name email role');

    res.status(201).json({
      success: true,
      message: 'Organization created successfully',
      data: populatedOrg,
    });
  } catch (error) {
    console.error('Create organization error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to create organization',
    });
  }
};

// Get all organizations (admin/manager can see all, members see theirs)
export const getOrganizations = async (req, res) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;

    let organizations;

    if (userRole === 'admin' || userRole === 'manager') {
      // Admin and managers can see all organizations
      organizations = await Organization.find({ isActive: true })
        .populate('createdBy', 'name email')
        .populate('members.user', 'name email role')
        .sort({ createdAt: -1 });
    } else {
      // Members can only see organizations they belong to
      organizations = await Organization.find({
        isActive: true,
        'members.user': userId,
      })
        .populate('createdBy', 'name email')
        .populate('members.user', 'name email role')
        .sort({ createdAt: -1 });
    }

    res.status(200).json({
      success: true,
      data: organizations,
    });
  } catch (error) {
    console.error('Get organizations error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch organizations',
    });
  }
};

// Get single organization by ID
export const getOrganizationById = async (req, res) => {
  try {
    const { id } = req.params;

    const organization = await Organization.findById(id)
      .populate('createdBy', 'name email')
      .populate('members.user', 'name email role');

    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found',
      });
    }

    res.status(200).json({
      success: true,
      data: organization,
    });
  } catch (error) {
    console.error('Get organization error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch organization',
    });
  }
};

// Add user to organization
export const addUserToOrganization = async (req, res) => {
  try {
    const { organizationId, userId, role = 'member' } = req.body;

    // Find organization
    const organization = await Organization.findById(organizationId);
    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found',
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

    // Check if user is already a member
    const isMember = organization.members.some(
      (member) => member.user.toString() === userId
    );

    if (isMember) {
      return res.status(400).json({
        success: false,
        message: 'User is already a member of this organization',
      });
    }

    // Add user to organization
    organization.members.push({
      user: userId,
      role: role,
    });

    await organization.save();

    const updatedOrg = await Organization.findById(organizationId)
      .populate('createdBy', 'name email')
      .populate('members.user', 'name email role');

    res.status(200).json({
      success: true,
      message: 'User added to organization successfully',
      data: updatedOrg,
    });
  } catch (error) {
    console.error('Add user to organization error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to add user to organization',
    });
  }
};

// Remove user from organization
export const removeUserFromOrganization = async (req, res) => {
  try {
    const { organizationId, userId } = req.body;

    // Find organization
    const organization = await Organization.findById(organizationId);
    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found',
      });
    }

    // Check if user is a member
    const memberIndex = organization.members.findIndex(
      (member) => member.user.toString() === userId
    );

    if (memberIndex === -1) {
      return res.status(400).json({
        success: false,
        message: 'User is not a member of this organization',
      });
    }

    // Prevent removing the creator
    if (organization.createdBy.toString() === userId) {
      return res.status(400).json({
        success: false,
        message: 'Cannot remove the organization creator',
      });
    }

    // Remove user from organization
    organization.members.splice(memberIndex, 1);
    await organization.save();

    const updatedOrg = await Organization.findById(organizationId)
      .populate('createdBy', 'name email')
      .populate('members.user', 'name email role');

    res.status(200).json({
      success: true,
      message: 'User removed from organization successfully',
      data: updatedOrg,
    });
  } catch (error) {
    console.error('Remove user from organization error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to remove user from organization',
    });
  }
};

// Update organization
export const updateOrganization = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, isActive } = req.body;

    const organization = await Organization.findById(id);
    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found',
      });
    }

    // Update fields
    if (name) organization.name = name;
    if (description !== undefined) organization.description = description;
    if (isActive !== undefined) organization.isActive = isActive;

    await organization.save();

    const updatedOrg = await Organization.findById(id)
      .populate('createdBy', 'name email')
      .populate('members.user', 'name email role');

    res.status(200).json({
      success: true,
      message: 'Organization updated successfully',
      data: updatedOrg,
    });
  } catch (error) {
    console.error('Update organization error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to update organization',
    });
  }
};

// Delete organization (soft delete)
export const deleteOrganization = async (req, res) => {
  try {
    const { id } = req.params;
    console.log('Delete request received for organization ID:', id);

    const organization = await Organization.findById(id);
    if (!organization) {
      console.log('Organization not found:', id);
      return res.status(404).json({
        success: false,
        message: 'Organization not found',
      });
    }

    console.log('Deleting organization:', organization.name);
    // Hard delete - remove from database
    await Organization.findByIdAndDelete(id);
    console.log('Organization deleted successfully:', id);

    res.status(200).json({
      success: true,
      message: 'Organization deleted successfully',
    });
  } catch (error) {
    console.error('Delete organization error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to delete organization',
    });
  }
};

// Get all users (for adding to organization)
export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find({ isVerified: true })
      .select('name email role')
      .sort({ name: 1 });

    res.status(200).json({
      success: true,
      data: users,
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch users',
    });
  }
};
