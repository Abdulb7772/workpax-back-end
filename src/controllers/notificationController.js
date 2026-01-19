import Notification from '../models/Notification.js';
import User from '../models/User.js';

// Create a notification (helper function)
export const createNotification = async (notificationData) => {
  try {
    console.log('Creating notification with data:', JSON.stringify(notificationData, null, 2));
    const notification = await Notification.create(notificationData);
    console.log('Notification created successfully:', notification._id);
    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
    console.error('Notification data that failed:', notificationData);
    throw error;
  }
};

// Get all notifications for the current user
export const getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const { limit = 50, skip = 0, unreadOnly = false } = req.query;

    const query = { userId };
    if (unreadOnly === 'true') {
      query.isRead = false;
    }

    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip))
      .populate('metadata.actorId', 'name email')
      .populate('metadata.taskId', 'title')
      .populate('metadata.projectId', 'name');

    const unreadCount = await Notification.countDocuments({ userId, isRead: false });

    res.status(200).json({
      success: true,
      data: notifications,
      unreadCount,
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch notifications',
    });
  }
};

// Mark notification as read
export const markAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const notification = await Notification.findOne({ _id: id, userId });
    
    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
    }

    notification.isRead = true;
    await notification.save();

    res.status(200).json({
      success: true,
      message: 'Notification marked as read',
      data: notification,
    });
  } catch (error) {
    console.error('Mark notification as read error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to mark notification as read',
    });
  }
};

// Mark all notifications as read
export const markAllAsRead = async (req, res) => {
  try {
    const userId = req.user.id;

    await Notification.updateMany(
      { userId, isRead: false },
      { isRead: true }
    );

    res.status(200).json({
      success: true,
      message: 'All notifications marked as read',
    });
  } catch (error) {
    console.error('Mark all as read error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to mark notifications as read',
    });
  }
};

// Delete notification
export const deleteNotification = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const notification = await Notification.findOneAndDelete({ _id: id, userId });
    
    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Notification deleted successfully',
    });
  } catch (error) {
    console.error('Delete notification error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to delete notification',
    });
  }
};

// Get dashboard statistics
export const getDashboardStats = async (req, res) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;

    // Get total users count (only for admins)
    let totalUsers = 0;
    if (userRole === 'admin') {
      totalUsers = await User.countDocuments({ isVerified: true });
    }

    // Import Task and Project models
    const Task = (await import('../models/Task.js')).default;
    const Project = (await import('../models/Project.js')).default;

    // Get all projects where user is a member or creator (excluding completed projects)
    const activeProjects = await Project.countDocuments({
      $or: [
        { 'members.user': userId },
        { createdBy: userId }
      ],
      status: { $ne: 'completed' }, // Not completed = active/pending
      isActive: true
    });

    // Get tasks specifically assigned to the current user
    const userTasks = await Task.find({
      assignedTo: userId,
      isActive: true
    });

    // Calculate statistics based on assigned tasks only
    const pendingTasks = userTasks.filter(t => t.status === 'todo' || t.status === 'in-progress').length;
    const completedTasks = userTasks.filter(t => t.status === 'completed').length;
    const totalUserTasks = userTasks.length;
    const completionRate = totalUserTasks > 0 ? Math.round((completedTasks / totalUserTasks) * 100) : 0;

    res.status(200).json({
      success: true,
      data: {
        totalUsers: userRole === 'admin' ? totalUsers : null,
        activeProjects, // This now represents all non-completed projects
        pendingTasks,
        completionRate,
        completedTasks,
        totalTasks: totalUserTasks,
      },
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch dashboard statistics',
    });
  }
};
