import React from 'react';
import { Search } from 'lucide-react';

const FilterBar = ({ filters, onFilterChange }) => {
  const handleChange = (e) => {
    const { name, value } = e.target;
    onFilterChange({
      ...filters,
      [name]: value
    });
  };

  return (
    <div className="filter-bar glass-panel">
      {/* Search Input */}
      <div className="search-input-wrapper">
        <Search className="search-icon" size={18} />
        <input
          type="text"
          name="search"
          value={filters.search || ''}
          onChange={handleChange}
          placeholder="Search by subject, description or customer email..."
          className="search-input"
        />
      </div>

      {/* Priority Filter */}
      <div className="filter-select-wrapper">
        <label htmlFor="priority">Priority:</label>
        <select
          id="priority"
          name="priority"
          value={filters.priority || ''}
          onChange={handleChange}
          className="filter-select"
        >
          <option value="">All Priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
      </div>

      {/* SLA Breach Filter */}
      <div className="filter-select-wrapper">
        <label htmlFor="isSlaBreached">SLA Status:</label>
        <select
          id="isSlaBreached"
          name="isSlaBreached"
          value={filters.isSlaBreached || ''}
          onChange={handleChange}
          className="filter-select"
        >
          <option value="">All SLA Statuses</option>
          <option value="true">Breached</option>
          <option value="false">Within SLA</option>
        </select>
      </div>
    </div>
  );
};

export default FilterBar;
