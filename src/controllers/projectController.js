import Project from '../models/Project.js';
import Organization from '../models/Organization.js';
import User from '../models/User.js';

// Create a new project
export const createProject = async (req, res) => {
  try {
    const { name, description, organizationId, members, startDate, endDate, teamId } = req.body;
    const userId = req.user.id;

    // Check if organization exists
    const organization = await Organization.findById(organizationId);
    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found',
      });
    }

    // Check if user has permission in the organization
    const userInOrg = organization.members.find(
      (member) => member.user.toString() === userId
    );
    
    if (!userInOrg && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to create projects in this organization',
      });
    }

    // Start with creator as manager
    const projectMembers = [
      {
        user: userId,
        role: 'manager',
      },
    ];

    // Add additional members if provided
    if (members && Array.isArray(members) && members.length > 0) {
      for (const member of members) {
        const userExists = await User.findById(member.userId);
        if (userExists && member.userId !== userId) {
          projectMembers.push({
            user: member.userId,
            role: member.role || 'member',
          });
        }
      }
    }

    // Create project
    const project = await Project.create({
      name,
      description,
      organization: organizationId,
      team: teamId || null,
      createdBy: userId,
      members: projectMembers,
      startDate,
      endDate,
    });

    const populatedProject = await Project.findById(project._id)
      .populate('organization', 'name')
      .populate('team', 'name')
      .populate('createdBy', 'name email')
      .populate('members.user', 'name email role');

    res.status(201).json({
      success: true,
      message: 'Project created successfully',
      data: populatedProject,
    });
  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to create project',
    });
  }
};

// Get all projects
export const getProjects = async (req, res) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;
    const { organizationId } = req.query;

    let query = { isActive: true };
    
    // If organizationId is provided, filter by it
    if (organizationId) {
      query.organization = organizationId;
    }

    let projects;

    if (userRole === 'admin') {
      // Admin can see all projects
      projects = await Project.find(query)
        .populate('organization', 'name')
        .populate('team', 'name')
        .populate('createdBy', 'name email')
        .populate('members.user', 'name email role')
        .sort({ createdAt: -1 });
    } else if (userRole === 'manager') {
      // Managers can see all projects in their organizations
      const organizations = await Organization.find({
        'members.user': userId,
        isActive: true,
      });
      const orgIds = organizations.map((org) => org._id);

      query.organization = organizationId 
        ? organizationId 
        : { $in: orgIds };

      projects = await Project.find(query)
        .populate('organization', 'name')
        .populate('team', 'name')
        .populate('createdBy', 'name email')
        .populate('members.user', 'name email role')
        .sort({ createdAt: -1 });
    } else {
      // Members can only see projects they belong to
      query['members.user'] = userId;
      projects = await Project.find(query)
        .populate('organization', 'name')
        .populate('team', 'name')
        .populate('createdBy', 'name email')
        .populate('members.user', 'name email role')
        .sort({ createdAt: -1 });
    }

    res.status(200).json({
      success: true,
      data: projects,
    });
  } catch (error) {
    console.error('Get projects error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch projects',
    });
  }
};

// Get single project by ID
export const getProjectById = async (req, res) => {
  try {
    const { id } = req.params;

    const project = await Project.findById(id)
      .populate('organization', 'name')
      .populate('team', 'name')
      .populate('createdBy', 'name email')
      .populate('members.user', 'name email role');

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    res.status(200).json({
      success: true,
      data: project,
    });
  } catch (error) {
    console.error('Get project error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch project',
    });
  }
};

// Update project
export const updateProject = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, status, startDate, endDate } = req.body;

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    // Update fields
    if (name) project.name = name;
    if (description !== undefined) project.description = description;
    if (status) project.status = status;
    if (startDate) project.startDate = startDate;
    if (endDate) project.endDate = endDate;

    await project.save();

    const updatedProject = await Project.findById(id)
      .populate('organization', 'name')
      .populate('createdBy', 'name email')
      .populate('members.user', 'name email role');

    res.status(200).json({
      success: true,
      message: 'Project updated successfully',
      data: updatedProject,
    });
  } catch (error) {
    console.error('Update project error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to update project',
    });
  }
};

// Delete project
export const deleteProject = async (req, res) => {
  try {
    const { id } = req.params;
    console.log('Delete request received for project ID:', id);

    const project = await Project.findById(id);
    if (!project) {
      console.log('Project not found:', id);
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    console.log('Deleting project:', project.name);
    await Project.findByIdAndDelete(id);
    console.log('Project deleted successfully:', id);

    res.status(200).json({
      success: true,
      message: 'Project deleted successfully',
    });
  } catch (error) {
    console.error('Delete project error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to delete project',
    });
  }
};

// Add user to project
export const addUserToProject = async (req, res) => {
  try {
    const { projectId, userId, role } = req.body;

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    // Check if user already in project
    const userExists = project.members.some(
      (member) => member.user.toString() === userId
    );

    if (userExists) {
      return res.status(400).json({
        success: false,
        message: 'User is already a member of this project',
      });
    }

    project.members.push({
      user: userId,
      role: role || 'member',
    });

    await project.save();

    const updatedProject = await Project.findById(projectId)
      .populate('organization', 'name')
      .populate('createdBy', 'name email')
      .populate('members.user', 'name email role');

    res.status(200).json({
      success: true,
      message: 'User added to project successfully',
      data: updatedProject,
    });
  } catch (error) {
    console.error('Add user to project error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to add user to project',
    });
  }
};

// Remove user from project
export const removeUserFromProject = async (req, res) => {
  try {
    const { projectId, userId } = req.body;

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    project.members = project.members.filter(
      (member) => member.user.toString() !== userId
    );

    await project.save();

    const updatedProject = await Project.findById(projectId)
      .populate('organization', 'name')
      .populate('createdBy', 'name email')
      .populate('members.user', 'name email role');

    res.status(200).json({
      success: true,
      message: 'User removed from project successfully',
      data: updatedProject,
    });
  } catch (error) {
    console.error('Remove user from project error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to remove user from project',
    });
  }
};
