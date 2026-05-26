import React, { useState, useEffect } from 'react';
import { X, Trash2, AlertTriangle, Calendar, CheckCircle2 } from 'lucide-react';

const STATUS_ORDER = ['new', 'open', 'in_progress', 'resolved'];

const TicketModal = ({ ticket, isOpen, onClose, onUpdateStatus, onDeleteTicket }) => {
  const [error, setError] = useState(null);
  const [timeRemaining, setTimeRemaining] = useState(0);

  useEffect(() => {
    if (!ticket || ticket.status === 'resolved') {
      return;
    }

    const calculateTime = () => {
      const limit = new Date(ticket.slaLimitTime).getTime();
      setTimeRemaining(limit - Date.now());
    };

    calculateTime();
    const interval = setInterval(calculateTime, 1000);
    return () => clearInterval(interval);
  }, [ticket]);

  if (!isOpen || !ticket) return null;

  const handleStatusClick = async (targetStatus) => {
    if (targetStatus === ticket.status) return;
    
    setError(null);
    try {
      await onUpdateStatus(ticket._id, targetStatus);
    } catch (err) {
      setError(err.message || 'Failed to update status');
    }
  };

  const handleDeleteClick = () => {
    if (window.confirm('Are you sure you want to delete this ticket?')) {
      onDeleteTicket(ticket._id);
      onClose();
    }
  };

  // Determine valid statuses based on $|\text{target\_idx} - \text{current\_idx}| == 1$
  const currentIdx = STATUS_ORDER.indexOf(ticket.status);

  const getSlaStatusString = () => {
    if (ticket.status === 'resolved') {
      const isBreached = new Date(ticket.resolvedAt) > new Date(ticket.slaLimitTime);
      return isBreached ? 'Breached (Resolved)' : 'Met (Resolved)';
    }
    
    return ticket.isSlaBreached ? 'Breached' : 'Within SLA';
  };

  const formatRemainingTime = () => {
    if (ticket.status === 'resolved') return 'Resolved';
    
    const absVal = Math.abs(timeRemaining);
    const totalSeconds = Math.floor(absVal / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    const timeString = `${hours}h ${minutes}m ${seconds}s`;
    return timeRemaining < 0 ? `Breached by ${timeString}` : `${timeString} left`;
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" style={{ maxWidth: '650px' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Ticket Details</h2>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <button className="modal-close-btn" style={{ color: '#f87171' }} onClick={handleDeleteClick} title="Delete Ticket">
              <Trash2 size={18} />
            </button>
            <button className="modal-close-btn" onClick={onClose}>
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Title */}
        <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem', color: 'var(--text-main)' }}>
          {ticket.subject}
        </h3>

        {/* Metadata Grid */}
        <div className="detail-meta-grid">
          <div className="meta-item">
            <span className="meta-label">Customer</span>
            <span className="meta-value" style={{ wordBreak: 'break-all' }}>{ticket.customerEmail}</span>
          </div>
          <div className="meta-item">
            <span className="meta-label">Priority</span>
            <span className="meta-value">
              <span className={`badge badge-${ticket.priority}`} style={{ padding: '0.1rem 0.4rem', fontSize: '0.7rem' }}>
                {ticket.priority}
              </span>
            </span>
          </div>
          <div className="meta-item">
            <span className="meta-label">SLA Limit</span>
            <span className="meta-value" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <Calendar size={12} />
              {new Date(ticket.slaLimitTime).toLocaleString()}
            </span>
          </div>
          <div className="meta-item">
            <span className="meta-label">SLA Status</span>
            <span className="meta-value" style={{ 
              color: ticket.status === 'resolved' 
                ? (new Date(ticket.resolvedAt) > new Date(ticket.slaLimitTime) ? 'var(--priority-urgent)' : 'var(--priority-low)')
                : (ticket.isSlaBreached ? 'var(--priority-urgent)' : 'var(--priority-low)'),
              fontWeight: '600'
            }}>
              {getSlaStatusString()} ({formatRemainingTime()})
            </span>
          </div>
          <div className="meta-item">
            <span className="meta-label">Created At</span>
            <span className="meta-value">{new Date(ticket.createdAt).toLocaleString()}</span>
          </div>
          {ticket.resolvedAt && (
            <div className="meta-item">
              <span className="meta-label">Resolved At</span>
              <span className="meta-value" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--priority-low)' }}>
                <CheckCircle2 size={12} />
                {new Date(ticket.resolvedAt).toLocaleString()}
              </span>
            </div>
          )}
        </div>

        {/* Description */}
        <div className="detail-desc-box">
          <h4>Description</h4>
          <div className="detail-desc">{ticket.description}</div>
        </div>

        {/* Transitions */}
        <div className="transition-panel">
          <h4>Status Workflow Transitions</h4>
          <div className="transition-buttons">
            {STATUS_ORDER.map((statusName, idx) => {
              const isActive = ticket.status === statusName;
              const isAdjacent = Math.abs(idx - currentIdx) === 1;
              const isDisabled = !isActive && !isAdjacent;

              return (
                <button
                  key={statusName}
                  disabled={isDisabled}
                  onClick={() => handleStatusClick(statusName)}
                  className={`transition-btn ${isActive ? 'active' : ''}`}
                  style={{ textTransform: 'capitalize' }}
                >
                  {statusName.replace('_', ' ')}
                </button>
              );
            })}
          </div>

          {/* Validation Errors */}
          {error && (
            <div className="transition-error">
              <AlertTriangle size={14} />
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TicketModal;
