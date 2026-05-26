const API_BASE = '/api/tickets';

const handleResponse = async (response) => {
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong');
  }
  return data;
};

export const api = {
  // Fetch tickets with optional query parameters
  getTickets: async (filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        params.append(key, val);
      }
    });

    const response = await fetch(`${API_BASE}?${params.toString()}`);
    return handleResponse(response);
  },

  // Get ticket by ID
  getTicketById: async (id) => {
    const response = await fetch(`${API_BASE}/${id}`);
    return handleResponse(response);
  },

  // Create new ticket
  createTicket: async (ticketData) => {
    const response = await fetch(API_BASE, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(ticketData)
    });
    return handleResponse(response);
  },

  // Update ticket (such as status updates or edits)
  updateTicket: async (id, updateData) => {
    const response = await fetch(`${API_BASE}/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(updateData)
    });
    return handleResponse(response);
  },

  // Delete ticket
  deleteTicket: async (id) => {
    const response = await fetch(`${API_BASE}/${id}`, {
      method: 'DELETE'
    });
    return handleResponse(response);
  },

  // Get stats dashboard summary
  getStatsSummary: async () => {
    const response = await fetch(`${API_BASE}/stats/summary`);
    return handleResponse(response);
  }
};
