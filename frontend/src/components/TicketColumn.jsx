import React from 'react';
import TicketCard from './TicketCard';

const TicketColumn = ({ status, title, tickets, onTicketClick, onMoveTicket }) => {
  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDragEnter = (e) => {
    e.preventDefault();
    e.currentTarget.classList.add('drag-over');
  };

  const handleDragLeave = (e) => {
    e.currentTarget.classList.remove('drag-over');
  };

  const handleDrop = (e) => {
    e.currentTarget.classList.remove('drag-over');
    const ticketId = e.dataTransfer.getData('ticketId');
    const sourceStatus = e.dataTransfer.getData('sourceStatus');

    if (ticketId && sourceStatus !== status) {
      onMoveTicket(ticketId, status);
    }
  };

  return (
    <div
      className="board-column"
      onDragOver={handleDragOver}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="column-header">
        <div className="column-title-wrapper">
          <span className={`column-dot ${status}`}></span>
          <h3 className="column-title">{title}</h3>
        </div>
        <span className="column-count">{tickets.length}</span>
      </div>

      <div className="cards-container">
        {tickets.map((ticket) => (
          <TicketCard
            key={ticket._id}
            ticket={ticket}
            onClick={onTicketClick}
          />
        ))}
      </div>
    </div>
  );
};

export default TicketColumn;
