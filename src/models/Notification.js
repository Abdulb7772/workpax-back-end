import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['TASK_ASSIGNED', 'TASK_UPDATED', 'STATUS_CHANGED', 'COMMENT_ADDED', 'DEADLINE_APPROACHING', 'MENTION'],
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    link: {
      type: String,
    },
    metadata: {
      taskId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Task',
      },
      projectId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Project',
      },
      actorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      actorName: String,
      oldStatus: String,
      newStatus: String,
    },
  },
  {
    timestamps: true,
  }
);

// Index for faster queries
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ isRead: 1 });

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;
