import React from 'react';
import TicketColumn from './TicketColumn';

const COLUMNS = [
  { status: 'new', title: 'New' },
  { status: 'open', title: 'Open' },
  { status: 'in_progress', title: 'In Progress' },
  { status: 'resolved', title: 'Resolved' }
];

const TicketBoard = ({ tickets, onTicketClick, onMoveTicket }) => {
  // Group tickets by status
  const groupedTickets = {
    new: [],
    open: [],
    in_progress: [],
    resolved: []
  };

  tickets.forEach((ticket) => {
    if (groupedTickets[ticket.status]) {
      groupedTickets[ticket.status].push(ticket);
    }
  });

  return (
    <div className="board-container">
      {COLUMNS.map((col) => (
        <TicketColumn
          key={col.status}
          status={col.status}
          title={col.title}
          tickets={groupedTickets[col.status] || []}
          onTicketClick={onTicketClick}
          onMoveTicket={onMoveTicket}
        />
      ))}
    </div>
  );
};

export default TicketBoard;
