import Task from '../models/Task.js';
import Project from '../models/Project.js';
import { createNotification } from './notificationController.js';

// Create a new task
export const createTask = async (req, res) => {
  try {
    const { title, description, projectId, assignedTo, priority, startDate, dueDate, estimatedHours, tags } = req.body;
    const userId = req.user.id;

    // Check if project exists
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    // Check if user is a member of the project
    const isMember = project.members.some(
      (member) => member.user.toString() === userId
    );
    
    if (!isMember && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to create tasks in this project',
      });
    }

    // If assignedTo is provided, check if they are a member of the project
    if (assignedTo) {
      const isAssignedUserMember = project.members.some(
        (member) => member.user.toString() === assignedTo
      );
      
      if (!isAssignedUserMember) {
        return res.status(400).json({
          success: false,
          message: 'Cannot assign task to user who is not a member of this project',
        });
      }
    }

    // Create task
    const task = await Task.create({
      title,
      description,
      project: projectId,
      assignedTo,
      createdBy: userId,
      priority: priority || 'medium',
      startDate,
      dueDate,
      estimatedHours,
      tags: tags || [],
    });

    const populatedTask = await Task.findById(task._id)
      .populate('project', 'name')
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email');

    // Create notification for assigned user
    if (assignedTo) {
      await createNotification({
        type: 'TASK_ASSIGNED',
        userId: assignedTo,
        title: 'New Task Assigned',
        message: `You have been assigned to task: ${title}`,
        link: `/protected/projects/${projectId}`,
        metadata: {
          taskId: task._id,
          projectId,
          actorId: userId,
          actorName: req.user.name,
        },
      });
    }

    res.status(201).json({
      success: true,
      message: 'Task created successfully',
      data: populatedTask,
    });
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to create task',
    });
  }
};

// Get tasks by project ID
export const getTasksByProject = async (req, res) => {
  try {
    const { projectId } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    // Check if project exists
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    // Check if user has access to this project
    const isMember = project.members.some(
      (member) => member.user.toString() === userId
    );

    if (!isMember && userRole !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to view tasks in this project',
      });
    }

    const tasks = await Task.find({ project: projectId, isActive: true })
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: tasks,
    });
  } catch (error) {
    console.error('Get tasks error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch tasks',
    });
  }
};

// Get single task by ID
export const getTaskById = async (req, res) => {
  try {
    const { id } = req.params;

    const task = await Task.findById(id)
      .populate('project', 'name')
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email');

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      });
    }

    res.status(200).json({
      success: true,
      data: task,
    });
  } catch (error) {
    console.error('Get task error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch task',
    });
  }
};

// Update task
export const updateTask = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, assignedTo, priority, status, dueDate, estimatedHours, actualHours, tags } = req.body;
    const userId = req.user.id;

    const task = await Task.findById(id);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      });
    }

    const oldStatus = task.status;
    const oldAssignedTo = task.assignedTo?.toString();
    const projectId = task.project;

    // Update fields
    if (title) task.title = title;
    if (description !== undefined) task.description = description;
    if (assignedTo !== undefined) task.assignedTo = assignedTo;
    if (priority) task.priority = priority;
    if (status) task.status = status;
    if (dueDate !== undefined) task.dueDate = dueDate;
    if (estimatedHours !== undefined) task.estimatedHours = estimatedHours;
    if (actualHours !== undefined) task.actualHours = actualHours;
    if (tags) task.tags = tags;

    await task.save();

    const updatedTask = await Task.findById(id)
      .populate('project', 'name')
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email');

    // Notify all project members about status change (including the user who made the change)
    if (status && oldStatus !== status) {
      console.log('Status changed from', oldStatus, 'to', status);
      console.log('Project ID:', projectId);
      console.log('User ID:', userId);
      console.log('User name:', req.user.name);
      
      const project = await Project.findById(projectId);
      console.log('Project found:', project ? project.name : 'NOT FOUND');
      
      if (project) {
        const memberIds = project.members.map(m => m.user.toString());
        console.log('Project members to notify:', memberIds);
        
        if (memberIds.length > 0) {
          // Create notifications for all project members
          const notificationPromises = memberIds.map(memberId => {
            console.log('Creating notification for user:', memberId);
            return createNotification({
              type: 'STATUS_CHANGED',
              userId: memberId,
              title: 'Task Status Updated',
              message: `${req.user.name} moved "${task.title}" from ${oldStatus} to ${status}`,
              link: `/protected/board`,
              metadata: {
                taskId: task._id,
                projectId: projectId,
                actorId: userId,
                actorName: req.user.name,
                oldStatus,
                newStatus: status,
              },
            });
          });
          
          try {
            await Promise.all(notificationPromises);
            console.log('All notifications created successfully');
          } catch (error) {
            console.error('Error creating notifications:', error);
          }
        } else {
          console.log('No other members to notify');
        }
      }
    }

    // Notify newly assigned user
    if (assignedTo && assignedTo !== oldAssignedTo) {
      await createNotification({
        type: 'TASK_ASSIGNED',
        userId: assignedTo,
        title: 'Task Assigned to You',
        message: `${req.user.name} assigned you to task: ${task.title}`,
        link: `/protected/board`,
        metadata: {
          taskId: task._id,
          projectId: projectId,
          actorId: userId,
          actorName: req.user.name,
        },
      });
    }

    res.status(200).json({
      success: true,
      message: 'Task updated successfully',
      data: updatedTask,
    });
  } catch (error) {
    console.error('Update task error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to update task',
    });
  }
};

// Delete task (soft delete)
export const deleteTask = async (req, res) => {
  try {
    const { id } = req.params;

    const task = await Task.findById(id);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      });
    }

    task.isActive = false;
    await task.save();

    res.status(200).json({
      success: true,
      message: 'Task deleted successfully',
    });
  } catch (error) {
    console.error('Delete task error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to delete task',
    });
  }
};

// Get all tasks (for admin/manager)
export const getAllTasks = async (req, res) => {
  try {
    const userId = req.user.id;
    
    console.log('getAllTasks - User ID:', userId);
    console.log('getAllTasks - User Name:', req.user.name);
    console.log('getAllTasks - User Email:', req.user.email);

    // Get only tasks assigned to the current user
    // Using $eq to ensure exact match and checking that assignedTo exists
    const tasks = await Task.find({
      isActive: true,
      assignedTo: { $exists: true, $ne: null, $eq: userId },
    })
      .populate('project', 'name')
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    console.log('getAllTasks - Found tasks count:', tasks.length);
    console.log('getAllTasks - Tasks:', tasks.map(t => ({
      title: t.title,
      assignedTo: t.assignedTo?.name,
      assignedToId: t.assignedTo?._id?.toString(),
      currentUserId: userId.toString()
    })));

    res.status(200).json({
      success: true,
      data: tasks,
    });
  } catch (error) {
    console.error('Get all tasks error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch tasks',
    });
  }
};
