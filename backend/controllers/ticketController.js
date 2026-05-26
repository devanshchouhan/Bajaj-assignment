import Ticket from '../models/Ticket.js';

// Get SLA breach query condition helper
const getSlaQuery = (isBreached) => {
  const limits = {
    urgent: 1 * 60 * 60 * 1000,
    high: 4 * 60 * 60 * 1000,
    medium: 24 * 60 * 60 * 1000,
    low: 72 * 60 * 60 * 1000
  };

  if (isBreached) {
    // Ticket is breached if it matches any priority's breach threshold
    return {
      $or: Object.entries(limits).map(([priority, ms]) => ({
        priority,
        $or: [
          { status: { $ne: 'resolved' }, createdAt: { $lt: new Date(Date.now() - ms) } },
          { status: 'resolved', $expr: { $gt: ["$resolvedAt", { $add: ["$createdAt", ms] }] } }
        ]
      }))
    };
  } else {
    // Ticket is within SLA if it matches any priority's non-breached threshold
    return {
      $or: Object.entries(limits).map(([priority, ms]) => ({
        priority,
        $or: [
          { status: { $ne: 'resolved' }, createdAt: { $gte: new Date(Date.now() - ms) } },
          { status: 'resolved', $expr: { $lte: ["$resolvedAt", { $add: ["$createdAt", ms] }] } }
        ]
      }))
    };
  }
};

// @desc    Get all tickets with optional filtering
// @route   GET /api/tickets
// @access  Public
export const getTickets = async (req, res, next) => {
  try {
    const { priority, status, isSlaBreached, search } = req.query;
    const query = {};

    // 1. Priority filter
    if (priority) {
      query.priority = priority;
    }

    // 2. Status filter
    if (status) {
      query.status = status;
    }

    // 3. SLA Breach filter (database level)
    if (isSlaBreached !== undefined && isSlaBreached !== '') {
      const isBreached = isSlaBreached === 'true';
      const slaQuery = getSlaQuery(isBreached);
      
      // If query already has filters (like priority), combine them
      if (query.priority) {
        // If we are filtering by a specific priority AND SLA, we can optimize the SLA condition
        // but combining with $and works globally
        query.$and = [
          { priority: query.priority },
          slaQuery
        ];
        delete query.priority; // Combined into $and
      } else {
        Object.assign(query, slaQuery);
      }
    }

    // 4. Text Search (subject, description, customerEmail)
    if (search) {
      const searchRegex = new RegExp(search, 'i');
      const textSearchQuery = {
        $or: [
          { subject: searchRegex },
          { description: searchRegex },
          { customerEmail: searchRegex }
        ]
      };

      if (query.$and) {
        query.$and.push(textSearchQuery);
      } else if (query.$or) {
        // If query has $or from SLA breach, wrap both in $and
        const existingOr = query.$or;
        delete query.$or;
        query.$and = [
          { $or: existingOr },
          textSearchQuery
        ];
      } else {
        Object.assign(query, textSearchQuery);
      }
    }

    const tickets = await Ticket.find(query).sort({ createdAt: -1 });
    res.status(200).json(tickets);
  } catch (error) {
    next(error);
  }
};

// @desc    Get ticket by ID
// @route   GET /api/tickets/:id
// @access  Public
export const getTicketById = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      res.status(404);
      throw new Error('Ticket not found');
    }
    res.status(200).json(ticket);
  } catch (error) {
    next(error);
  }
};

// @desc    Create new ticket
// @route   POST /api/tickets
// @access  Public
export const createTicket = async (req, res, next) => {
  try {
    const { subject, description, customerEmail, priority } = req.body;

    const ticket = await Ticket.create({
      subject,
      description,
      customerEmail,
      priority,
      status: 'new' // enforce default starting status
    });

    // Emit live WebSocket update
    const io = req.app.get('io');
    if (io) {
      io.emit('ticketCreated', ticket);
    }

    res.status(201).json(ticket);
  } catch (error) {
    next(error);
  }
};

// @desc    Update ticket status or other details
// @route   PUT /api/tickets/:id
// @access  Public
export const updateTicket = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      res.status(404);
      throw new Error('Ticket not found');
    }

    // Update fields
    const fieldsToUpdate = ['subject', 'description', 'customerEmail', 'priority', 'status'];
    fieldsToUpdate.forEach((field) => {
      if (req.body[field] !== undefined) {
        ticket[field] = req.body[field];
      }
    });

    // Mongoose pre-save hook will execute transition validation
    const updatedTicket = await ticket.save();

    // Emit live WebSocket update
    const io = req.app.get('io');
    if (io) {
      io.emit('ticketUpdated', updatedTicket);
    }

    res.status(200).json(updatedTicket);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete ticket
// @route   DELETE /api/tickets/:id
// @access  Public
export const deleteTicket = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      res.status(404);
      throw new Error('Ticket not found');
    }

    await ticket.deleteOne();

    // Emit live WebSocket update
    const io = req.app.get('io');
    if (io) {
      io.emit('ticketDeleted', req.params.id);
    }

    res.status(200).json({ id: req.params.id, message: 'Ticket removed' });
  } catch (error) {
    next(error);
  }
};

// @desc    Get tickets statistics
// @route   GET /api/tickets/stats/summary
// @access  Public
export const getStats = async (req, res, next) => {
  try {
    const total = await Ticket.countDocuments();

    // Aggregations for status distributions
    const statusGroup = await Ticket.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);
    const statusCounts = { new: 0, open: 0, in_progress: 0, resolved: 0 };
    statusGroup.forEach((group) => {
      if (statusCounts[group._id] !== undefined) {
        statusCounts[group._id] = group.count;
      }
    });

    // Aggregations for priority distributions
    const priorityGroup = await Ticket.aggregate([
      { $group: { _id: '$priority', count: { $sum: 1 } } }
    ]);
    const priorityCounts = { low: 0, medium: 0, high: 0, urgent: 0 };
    priorityGroup.forEach((group) => {
      if (priorityCounts[group._id] !== undefined) {
        priorityCounts[group._id] = group.count;
      }
    });

    // SLA Breach counts
    const breachedQuery = getSlaQuery(true);
    const slaBreachedCount = await Ticket.countDocuments(breachedQuery);

    // Average resolution time (resolved tickets only)
    const resolvedTickets = await Ticket.find({
      status: 'resolved',
      resolvedAt: { $exists: true }
    });

    let avgResolutionTimeMs = 0;
    if (resolvedTickets.length > 0) {
      const totalResolutionTimeMs = resolvedTickets.reduce((acc, ticket) => {
        const resolutionTime = new Date(ticket.resolvedAt).getTime() - new Date(ticket.createdAt).getTime();
        return acc + resolutionTime;
      }, 0);
      avgResolutionTimeMs = Math.round(totalResolutionTimeMs / resolvedTickets.length);
    }

    res.status(200).json({
      total,
      statusCounts,
      priorityCounts,
      slaBreachedCount,
      avgResolutionTimeMs
    });
  } catch (error) {
    next(error);
  }
};
