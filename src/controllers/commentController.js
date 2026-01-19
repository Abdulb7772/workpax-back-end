import Comment from '../models/Comment.js';
import Task from '../models/Task.js';

// Get comments for a task
export const getTaskComments = async (req, res) => {
  try {
    const { taskId } = req.params;

    // Check if task exists
    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      });
    }

    // Get all comments for this task (top-level only)
    const comments = await Comment.find({
      task: taskId,
      parentComment: null,
      isActive: true,
    })
      .populate('user', 'name email')
      .sort({ createdAt: -1 });

    // For each comment, get its replies
    const commentsWithReplies = await Promise.all(
      comments.map(async (comment) => {
        const replies = await Comment.find({
          parentComment: comment._id,
          isActive: true,
        })
          .populate('user', 'name email')
          .sort({ createdAt: 1 });

        return {
          ...comment.toObject(),
          replies,
        };
      })
    );

    res.status(200).json({
      success: true,
      data: commentsWithReplies,
    });
  } catch (error) {
    console.error('Get task comments error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch comments',
    });
  }
};

// Add a comment to a task
export const addComment = async (req, res) => {
  try {
    const { taskId } = req.params;
    const { content } = req.body;
    const userId = req.user.id;

    if (!content || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Comment content is required',
      });
    }

    // Check if task exists
    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      });
    }

    // Create comment
    const comment = await Comment.create({
      content: content.trim(),
      task: taskId,
      user: userId,
    });

    // Populate user data
    await comment.populate('user', 'name email');

    res.status(201).json({
      success: true,
      data: comment,
      message: 'Comment added successfully',
    });
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to add comment',
    });
  }
};

// Reply to a comment
export const replyToComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const { content } = req.body;
    const userId = req.user.id;

    if (!content || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Reply content is required',
      });
    }

    // Check if parent comment exists
    const parentComment = await Comment.findById(commentId);
    if (!parentComment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found',
      });
    }

    // Create reply
    const reply = await Comment.create({
      content: content.trim(),
      task: parentComment.task,
      user: userId,
      parentComment: commentId,
    });

    // Populate user data
    await reply.populate('user', 'name email');

    res.status(201).json({
      success: true,
      data: reply,
      message: 'Reply added successfully',
    });
  } catch (error) {
    console.error('Reply to comment error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to add reply',
    });
  }
};

// Delete a comment
export const deleteComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const userId = req.user.id;

    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found',
      });
    }

    // Check if user owns the comment or is admin
    if (comment.user.toString() !== userId && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to delete this comment',
      });
    }

    // Soft delete
    comment.isActive = false;
    await comment.save();

    // Also soft delete all replies
    await Comment.updateMany(
      { parentComment: commentId },
      { isActive: false }
    );

    res.status(200).json({
      success: true,
      message: 'Comment deleted successfully',
    });
  } catch (error) {
    console.error('Delete comment error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to delete comment',
    });
  }
};
