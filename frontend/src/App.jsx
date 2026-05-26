import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Layout } from 'lucide-react';
import { api } from './utils/api';
import socket from './socket';

import StatsDashboard from './components/StatsDashboard';
import FilterBar from './components/FilterBar';
import TicketBoard from './components/TicketBoard';
import CreateTicketModal from './components/CreateTicketModal';
import TicketModal from './components/TicketModal';

function App() {
  const [tickets, setTickets] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    statusCounts: { new: 0, open: 0, in_progress: 0, resolved: 0 },
    priorityCounts: { low: 0, medium: 0, high: 0, urgent: 0 },
    slaBreachedCount: 0,
    avgResolutionTimeMs: 0
  });

  const [filters, setFilters] = useState({
    search: '',
    priority: '',
    isSlaBreached: ''
  });

  const [selectedTicket, setSelectedTicket] = useState(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  // Fetch tickets and stats from server
  const fetchData = useCallback(async () => {
    try {
      const ticketsData = await api.getTickets(filters);
      setTickets(ticketsData);
      
      const statsData = await api.getStatsSummary();
      setStats(statsData);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    }
  }, [filters]);

  // Initial load and filter change trigger
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Real-time synchronization listeners
  useEffect(() => {
    const handleTicketCreated = () => {
      fetchData();
    };

    const handleTicketUpdated = (updatedTicket) => {
      // If we currently have this ticket open in details, update it in details
      setSelectedTicket((curr) => {
        if (curr && curr._id === updatedTicket._id) {
          return updatedTicket;
        }
        return curr;
      });
      fetchData();
    };

    const handleTicketDeleted = (deletedId) => {
      setSelectedTicket((curr) => {
        if (curr && curr._id === deletedId) {
          setIsDetailOpen(false);
          return null;
        }
        return curr;
      });
      fetchData();
    };

    socket.on('ticketCreated', handleTicketCreated);
    socket.on('ticketUpdated', handleTicketUpdated);
    socket.on('ticketDeleted', handleTicketDeleted);

    return () => {
      socket.off('ticketCreated', handleTicketCreated);
      socket.off('ticketUpdated', handleTicketUpdated);
      socket.off('ticketDeleted', handleTicketDeleted);
    };
  }, [fetchData]);

  // CRUD handlers
  const handleCreateTicket = async (ticketData) => {
    try {
      await api.createTicket(ticketData);
      // Socket io will broadcast and trigger global update
    } catch (err) {
      alert(err.message || 'Failed to create ticket');
    }
  };

  const handleUpdateStatus = async (ticketId, targetStatus) => {
    // Return promise so the modal can handle transition errors locally
    try {
      const updated = await api.updateTicket(ticketId, { status: targetStatus });
      return updated;
    } catch (err) {
      throw err;
    }
  };

  const handleDeleteTicket = async (ticketId) => {
    try {
      await api.deleteTicket(ticketId);
    } catch (err) {
      alert(err.message || 'Failed to delete ticket');
    }
  };

  const handleTicketCardClick = (ticket) => {
    setSelectedTicket(ticket);
    setIsDetailOpen(true);
  };

  return (
    <div className="app-container">
      {/* Header */}
      <header className="app-header">
        <div className="brand-section">
          <h1>
            <Layout size={28} style={{ color: '#818cf8' }} />
            DeskFlow
          </h1>
          <p>Real-time MERN Helpdesk Ticket Board with strict SLA & Transition Rules</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-primary" onClick={() => setIsCreateOpen(true)}>
            <Plus size={18} />
            Create Ticket
          </button>
        </div>
      </header>

      {/* Statistics */}
      <StatsDashboard stats={stats} />

      {/* Filters */}
      <FilterBar filters={filters} onFilterChange={setFilters} />

      {/* Main Board */}
      <TicketBoard
        tickets={tickets}
        onTicketClick={handleTicketCardClick}
        onMoveTicket={handleUpdateStatus}
      />

      {/* Modals */}
      <CreateTicketModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreate={handleCreateTicket}
      />

      <TicketModal
        ticket={selectedTicket}
        isOpen={isDetailOpen}
        onClose={() => {
          setIsDetailOpen(false);
          setSelectedTicket(null);
        }}
        onUpdateStatus={handleUpdateStatus}
        onDeleteTicket={handleDeleteTicket}
      />
    </div>
  );
}

export default App;
