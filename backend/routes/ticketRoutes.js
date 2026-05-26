import express from 'express';
import {
  getTickets,
  getTicketById,
  createTicket,
  updateTicket,
  deleteTicket,
  getStats
} from '../controllers/ticketController.js';

const router = express.Router();

// Stats endpoint should be placed before :id parameter route to avoid routing conflicts
router.route('/stats/summary').get(getStats);

router.route('/')
  .get(getTickets)
  .post(createTicket);

router.route('/:id')
  .get(getTicketById)
  .put(updateTicket)
  .delete(deleteTicket);

export default router;
