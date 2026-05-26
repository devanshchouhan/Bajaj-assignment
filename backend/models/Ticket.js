import mongoose from 'mongoose';

const STATUS_ORDER = ['new', 'open', 'in_progress', 'resolved'];

const SLA_LIMITS = {
  urgent: 1 * 60 * 60 * 1000,   // 1 hour in ms
  high: 4 * 60 * 60 * 1000,     // 4 hours in ms
  medium: 24 * 60 * 60 * 1000,  // 24 hours in ms
  low: 72 * 60 * 60 * 1000      // 72 hours in ms
};

const ticketSchema = new mongoose.Schema(
  {
    subject: {
      type: String,
      required: [true, 'Subject is required'],
      trim: true,
      maxlength: [100, 'Subject cannot exceed 100 characters']
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true
    },
    customerEmail: {
      type: String,
      required: [true, 'Customer email is required'],
      trim: true,
      lowercase: true,
      match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please fill a valid email address']
    },
    priority: {
      type: String,
      enum: {
        values: ['low', 'medium', 'high', 'urgent'],
        message: 'Priority must be low, medium, high, or urgent'
      },
      default: 'medium'
    },
    status: {
      type: String,
      enum: {
        values: STATUS_ORDER,
        message: 'Status must be new, open, in_progress, or resolved'
      },
      default: 'new'
    },
    resolvedAt: {
      type: Date
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Cache original status on load to perform validation during save
ticketSchema.post('init', function (doc) {
  doc._originalStatus = doc.status;
});

// Pre-save validation for status transitions and managing resolvedAt
ticketSchema.pre('save', function (next) {
  // If this is a new ticket, enforce starting status as 'new'
  if (this.isNew) {
    if (this.status !== 'new') {
      return next(new Error("A new ticket must start with 'new' status."));
    }
    return next();
  }

  // Handle status transitions
  if (this.isModified('status')) {
    const oldStatus = this._originalStatus || 'new';
    const newStatus = this.status;

    const oldIndex = STATUS_ORDER.indexOf(oldStatus);
    const newIndex = STATUS_ORDER.indexOf(newStatus);

    if (oldIndex === -1 || newIndex === -1) {
      return next(new Error('Invalid status values.'));
    }

    const diff = newIndex - oldIndex;
    if (Math.abs(diff) !== 1) {
      return next(
        new Error(
          `Invalid transition from '${oldStatus}' to '${newStatus}'. ` +
          `You can only move status forward or backward by one step in the sequence: ` +
          `new <-> open <-> in_progress <-> resolved.`
        )
      );
    }

    // Automatically manage resolvedAt based on transition to 'resolved'
    if (newStatus === 'resolved') {
      this.resolvedAt = new Date();
    } else {
      this.resolvedAt = undefined;
    }
  }

  next();
});

// Derived Virtual: SLA Limit Time
ticketSchema.virtual('slaLimitTime').get(function () {
  const limitMs = SLA_LIMITS[this.priority] || SLA_LIMITS.medium;
  return new Date(this.createdAt.getTime() + limitMs);
});

// Derived Virtual: SLA Breach Status
ticketSchema.virtual('isSlaBreached').get(function () {
  const limitMs = SLA_LIMITS[this.priority] || SLA_LIMITS.medium;
  const deadline = this.createdAt.getTime() + limitMs;
  const compareTime = this.status === 'resolved' && this.resolvedAt 
    ? this.resolvedAt.getTime() 
    : Date.now();

  return compareTime > deadline;
});

// Derived Virtual: Time Remaining in ms (negative if breached, 0 if resolved)
ticketSchema.virtual('timeRemaining').get(function () {
  if (this.status === 'resolved') {
    return 0;
  }
  const limitMs = SLA_LIMITS[this.priority] || SLA_LIMITS.medium;
  const deadline = this.createdAt.getTime() + limitMs;
  return deadline - Date.now();
});

const Ticket = mongoose.model('Ticket', ticketSchema);
export default Ticket;
export { STATUS_ORDER, SLA_LIMITS };
