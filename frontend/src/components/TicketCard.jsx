import React, { useState, useEffect } from 'react';
import { Mail, Clock, CheckCircle } from 'lucide-react';

const formatTimeRemaining = (timeRemainingMs) => {
  const absoluteMs = Math.abs(timeRemainingMs);
  const totalSeconds = Math.floor(absoluteMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  let timeString = '';
  if (hours > 0) {
    timeString += `${hours}h `;
  }
  timeString += `${minutes}m ${seconds}s`;

  if (timeRemainingMs < 0) {
    return `Breached by ${timeString}`;
  }
  return `Due in ${timeString}`;
};

const TicketCard = ({ ticket, onClick }) => {
  const [timeRemaining, setTimeRemaining] = useState(0);

  // Initialize and tick the SLA timer
  useEffect(() => {
    if (ticket.status === 'resolved') {
      return;
    }

    const calculateTime = () => {
      const limitDate = new Date(ticket.slaLimitTime);
      const remaining = limitDate.getTime() - Date.now();
      setTimeRemaining(remaining);
    };

    calculateTime();
    const interval = setInterval(calculateTime, 1000);

    return () => clearInterval(interval);
  }, [ticket]);

  const handleDragStart = (e) => {
    e.dataTransfer.setData('ticketId', ticket._id);
    e.dataTransfer.setData('sourceStatus', ticket.status);
    e.target.classList.add('dragging');
  };

  const handleDragEnd = (e) => {
    e.target.classList.remove('dragging');
  };

  // Determine SLA status styles
  let slaClass = 'normal';
  let slaText = '';

  if (ticket.status === 'resolved') {
    slaClass = 'resolved';
    const isBreached = new Date(ticket.resolvedAt) > new Date(ticket.slaLimitTime);
    slaText = isBreached ? 'Resolved (Breached)' : 'Resolved in SLA';
  } else if (timeRemaining < 0) {
    slaClass = 'breached';
    slaText = formatTimeRemaining(timeRemaining);
  } else {
    slaText = formatTimeRemaining(timeRemaining);
    // Warning: less than 15 minutes remaining or 15% of SLA depending on priority
    const limitMs = new Date(ticket.slaLimitTime).getTime() - new Date(ticket.createdAt).getTime();
    if (timeRemaining < limitMs * 0.25 || timeRemaining < 15 * 60 * 1000) {
      slaClass = 'warning';
    }
  }

  return (
    <div
      className="ticket-card glass-panel"
      draggable
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onClick={() => onClick(ticket)}
    >
      <div className="ticket-card-header">
        <span className={`badge badge-${ticket.priority}`}>
          {ticket.priority}
        </span>
        <div className={`sla-badge ${slaClass}`}>
          {ticket.status === 'resolved' ? (
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', color: 'var(--status-resolved)' }}>
              <CheckCircle size={12} /> {slaText}
            </span>
          ) : (
            <>
              <Clock size={12} />
              <span>{slaText}</span>
            </>
          )}
        </div>
      </div>

      <div className="ticket-card-title">{ticket.subject}</div>
      <div className="ticket-card-desc">{ticket.description}</div>

      <div className="ticket-card-footer">
        <span className="ticket-email" title={ticket.customerEmail}>
          <Mail size={12} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
          {ticket.customerEmail}
        </span>
        <span>
          {new Date(ticket.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
        </span>
      </div>
    </div>
  );
};

export default TicketCard;
