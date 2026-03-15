import { useState, useEffect, useCallback } from "react";
import { fetchTickets, updateTicket } from "../api/tickets";

const CATEGORIES = ["", "billing", "technical", "account", "general"];
const PRIORITIES = ["", "low", "medium", "high", "critical"];
const STATUSES = ["", "open", "in_progress", "resolved", "closed"];
const STATUS_FLOW = ["open", "in_progress", "resolved", "closed"];

const PRIORITY_COLORS = {
  low: "#22c55e",
  medium: "#f59e0b",
  high: "#ef4444",
  critical: "#7c3aed",
};

const STATUS_COLORS = {
  open: "#3b82f6",
  in_progress: "#f59e0b",
  resolved: "#22c55e",
  closed: "#6b7280",
};

function truncate(text, max = 120) {
  return text.length > max ? text.slice(0, max) + "..." : text;
}

function formatDate(iso) {
  return new Date(iso).toLocaleString();
}

export default function TicketList({ newTicket }) {
  const [tickets, setTickets] = useState([]);
  const [filters, setFilters] = useState({ category: "", priority: "", status: "", search: "" });
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchTickets(filters);
      setTickets(data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  // When a new ticket comes in, prepend it
  useEffect(() => {
    if (newTicket) {
      setTickets((prev) => [newTicket, ...prev.filter((t) => t.id !== newTicket.id)]);
    }
  }, [newTicket]);

  const handleFilterChange = (e) => {
    setFilters((f) => ({ ...f, [e.target.name]: e.target.value }));
  };

  const handleStatusChange = async (ticket, newStatus) => {
    try {
      const updated = await updateTicket(ticket.id, { status: newStatus });
      setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch {
      alert("Failed to update status");
    }
  };

  const nextStatus = (current) => {
    const idx = STATUS_FLOW.indexOf(current);
    return idx < STATUS_FLOW.length - 1 ? STATUS_FLOW[idx + 1] : null;
  };

  return (
    <div className="card">
      <h2 className="card-title">All Tickets</h2>

      {/* Filters */}
      <div className="filters">
        <input
          type="text"
          name="search"
          value={filters.search}
          onChange={handleFilterChange}
          placeholder="Search title or description..."
          className="input search-input"
        />
        <select name="category" value={filters.category} onChange={handleFilterChange} className="select filter-select">
          {CATEGORIES.map((c) => <option key={c} value={c}>{c ? c.charAt(0).toUpperCase() + c.slice(1) : "All Categories"}</option>)}
        </select>
        <select name="priority" value={filters.priority} onChange={handleFilterChange} className="select filter-select">
          {PRIORITIES.map((p) => <option key={p} value={p}>{p ? p.charAt(0).toUpperCase() + p.slice(1) : "All Priorities"}</option>)}
        </select>
        <select name="status" value={filters.status} onChange={handleFilterChange} className="select filter-select">
          {STATUSES.map((s) => <option key={s} value={s}>{s ? s.replace("_", " ") : "All Statuses"}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="loading">Loading tickets...</div>
      ) : tickets.length === 0 ? (
        <div className="empty">No tickets found.</div>
      ) : (
        <div className="ticket-list">
          {tickets.map((ticket) => (
            <div
              key={ticket.id}
              className={`ticket-item ${expandedId === ticket.id ? "expanded" : ""}`}
              onClick={() => setExpandedId(expandedId === ticket.id ? null : ticket.id)}
            >
              <div className="ticket-header">
                <div className="ticket-title-row">
                  <span className="ticket-title">{ticket.title}</span>
                  <div className="ticket-badges">
                    <span className="badge" style={{ background: PRIORITY_COLORS[ticket.priority] }}>
                      {ticket.priority}
                    </span>
                    <span className="badge" style={{ background: STATUS_COLORS[ticket.status] }}>
                      {ticket.status.replace("_", " ")}
                    </span>
                    <span className="badge badge-outline">{ticket.category}</span>
                  </div>
                </div>
                <div className="ticket-meta">{formatDate(ticket.created_at)}</div>
              </div>

              <p className="ticket-desc">
                {expandedId === ticket.id ? ticket.description : truncate(ticket.description)}
              </p>

              {expandedId === ticket.id && (
                <div className="ticket-actions" onClick={(e) => e.stopPropagation()}>
                  <label>Change Status:</label>
                  <select
                    value={ticket.status}
                    onChange={(e) => handleStatusChange(ticket, e.target.value)}
                    className="select status-select"
                  >
                    {STATUS_FLOW.map((s) => (
                      <option key={s} value={s}>{s.replace("_", " ")}</option>
                    ))}
                  </select>
                  {nextStatus(ticket.status) && (
                    <button
                      className="btn btn-sm"
                      onClick={() => handleStatusChange(ticket, nextStatus(ticket.status))}
                    >
                      Move to {nextStatus(ticket.status).replace("_", " ")} →
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
