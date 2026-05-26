import React from 'react';
import { Ticket, AlertTriangle, Clock, Activity } from 'lucide-react';

const formatDuration = (ms) => {
  if (!ms || ms <= 0) return 'N/A';
  const totalMinutes = Math.floor(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
};

const StatsDashboard = ({ stats }) => {
  const { total = 0, statusCounts = {}, slaBreachedCount = 0, avgResolutionTimeMs = 0 } = stats || {};
  const activeTickets = (statusCounts.new || 0) + (statusCounts.open || 0) + (statusCounts.in_progress || 0);

  return (
    <div className="stats-container">
      {/* Total Tickets */}
      <div className="stat-card glass-panel total">
        <div className="stat-icon">
          <Ticket size={24} />
        </div>
        <div className="stat-info">
          <div className="stat-val">{total}</div>
          <div className="stat-label">Total Tickets</div>
        </div>
      </div>

      {/* Active Tickets */}
      <div className="stat-card glass-panel open-status">
        <div className="stat-icon">
          <Activity size={24} />
        </div>
        <div className="stat-info">
          <div className="stat-val">{activeTickets}</div>
          <div className="stat-label">Active (Unresolved)</div>
        </div>
      </div>

      {/* SLA Breaches */}
      <div className="stat-card glass-panel breached">
        <div className="stat-icon">
          <AlertTriangle size={24} />
        </div>
        <div className="stat-info">
          <div className={`stat-val ${slaBreachedCount > 0 ? 'text-urgent' : ''}`} style={{ color: slaBreachedCount > 0 ? 'var(--priority-urgent)' : 'inherit' }}>
            {slaBreachedCount}
          </div>
          <div className="stat-label">SLA Breaches</div>
        </div>
      </div>

      {/* Avg Resolution Time */}
      <div className="stat-card glass-panel avg-time">
        <div className="stat-icon">
          <Clock size={24} />
        </div>
        <div className="stat-info">
          <div className="stat-val">{formatDuration(avgResolutionTimeMs)}</div>
          <div className="stat-label">Avg. Resolution Time</div>
        </div>
      </div>
    </div>
  );
};

export default StatsDashboard;
