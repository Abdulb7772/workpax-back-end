/**
 * Role Guard Middleware
 * Handles role-based access control for different user roles
 */

// Define permissions for each role
const PERMISSIONS = {
  admin: {
    organizations: ['create', 'read', 'update', 'delete', 'manage'],
    users: ['invite', 'assign_role', 'remove', 'read', 'update'],
    projects: ['create', 'read', 'update', 'delete', 'manage'],
    tasks: ['create', 'read', 'update', 'delete', 'assign'],
  },
  manager: {
    organizations: ['read', 'switch'],
    projects: ['create', 'read', 'update', 'manage', 'change_status'],
    users: ['add_to_project', 'read'],
    tasks: ['create', 'read', 'update', 'delete', 'assign'],
  },
  member: {
    organizations: ['read'],
    projects: ['read'],
    tasks: ['read', 'update_own'],
    users: ['read'],
  },
};

/**
 * Check if user has required permission
 * @param {string} userRole - The role of the user
 * @param {string} resource - The resource being accessed (e.g., 'organizations', 'projects')
 * @param {string} action - The action being performed (e.g., 'create', 'update')
 * @returns {boolean} - Whether the user has permission
 */
const hasPermission = (userRole, resource, action) => {
  const role = userRole?.toLowerCase() || 'member';
  const permissions = PERMISSIONS[role];
  
  if (!permissions || !permissions[resource]) {
    return false;
  }
  
  return permissions[resource].includes(action);
};

/**
 * Middleware to check if user has required role
 * @param {string|string[]} allowedRoles - Single role or array of allowed roles
 * @returns {Function} Express middleware function
 */
const requireRole = (allowedRoles) => {
  return (req, res, next) => {
    try {
      const userRole = req.user?.role?.toLowerCase() || 'member';
      
      // Convert single role to array for consistent handling
      const roles = Array.isArray(allowedRoles) 
        ? allowedRoles.map(r => r.toLowerCase()) 
        : [allowedRoles.toLowerCase()];
      
      if (roles.includes(userRole)) {
        return next();
      }
      
      return res.status(403).json({
        success: false,
        message: 'Access denied. Insufficient permissions.',
        requiredRoles: roles,
        userRole: userRole,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: 'Error checking role permissions',
        error: error.message,
      });
    }
  };
};

/**
 * Middleware to check if user has permission for specific action
 * @param {string} resource - The resource being accessed
 * @param {string} action - The action being performed
 * @returns {Function} Express middleware function
 */
const requirePermission = (resource, action) => {
  return (req, res, next) => {
    try {
      const userRole = req.user?.role?.toLowerCase() || 'member';
      
      if (hasPermission(userRole, resource, action)) {
        return next();
      }
      
      return res.status(403).json({
        success: false,
        message: `Access denied. You don't have permission to ${action} ${resource}.`,
        requiredPermission: { resource, action },
        userRole: userRole,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: 'Error checking permissions',
        error: error.message,
      });
    }
  };
};

/**
 * Middleware to check if user is admin
 */
const requireAdmin = requireRole('admin');

/**
 * Middleware to check if user is manager or admin
 */
const requireManagerOrAdmin = requireRole(['manager', 'admin']);

/**
 * Middleware to check if user can manage organizations
 */
const canManageOrganizations = requirePermission('organizations', 'manage');

/**
 * Middleware to check if user can create projects
 */
const canCreateProjects = requirePermission('projects', 'create');

/**
 * Middleware to check if user can assign tasks
 */
const canAssignTasks = requirePermission('tasks', 'assign');

/**
 * Middleware to check if user can invite users
 */
const canInviteUsers = requirePermission('users', 'invite');

/**
 * Middleware to check if user can assign roles
 */
const canAssignRoles = requirePermission('users', 'assign_role');

/**
 * Middleware to check if user can remove users
 */
const canRemoveUsers = requirePermission('users', 'remove');

/**
 * Middleware to check if user can change project status
 */
const canChangeProjectStatus = requirePermission('projects', 'change_status');

/**
 * Middleware to check if user owns the resource or has permission
 * Useful for tasks where members can only edit their own
 */
const canEditOwnOrHasPermission = (resource, action) => {
  return (req, res, next) => {
    try {
      const userRole = req.user?.role?.toLowerCase() || 'member';
      const userId = req.user?.id || req.user?._id;
      
      // Check if user has general permission for the action
      if (hasPermission(userRole, resource, action)) {
        return next();
      }
      
      // For members, check if they own the resource (for tasks)
      if (userRole === 'member' && hasPermission(userRole, resource, 'update_own')) {
        // The route handler should verify ownership
        // We pass a flag to indicate this needs ownership check
        req.requiresOwnershipCheck = true;
        return next();
      }
      
      return res.status(403).json({
        success: false,
        message: `Access denied. You can only ${action} your own ${resource}.`,
        userRole: userRole,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: 'Error checking permissions',
        error: error.message,
      });
    }
  };
};

/**
 * Helper function to verify task ownership in route handlers
 */
const verifyTaskOwnership = (task, userId) => {
  return task.assignedTo?.toString() === userId?.toString();
};

export {
  PERMISSIONS,
  hasPermission,
  requireRole,
  requirePermission,
  requireAdmin,
  requireManagerOrAdmin,
  canManageOrganizations,
  canCreateProjects,
  canAssignTasks,
  canInviteUsers,
  canAssignRoles,
  canRemoveUsers,
  canChangeProjectStatus,
  canEditOwnOrHasPermission,
  verifyTaskOwnership,
};
