const BASE = process.env.REACT_APP_API_URL || "http://localhost:8000";

export async function fetchTickets(filters = {}) {
  const params = new URLSearchParams();
  if (filters.category) params.append("category", filters.category);
  if (filters.priority) params.append("priority", filters.priority);
  if (filters.status) params.append("status", filters.status);
  if (filters.search) params.append("search", filters.search);
  const res = await fetch(`${BASE}/api/tickets/?${params.toString()}`);
  if (!res.ok) throw new Error("Failed to fetch tickets");
  return res.json();
}

export async function createTicket(data) {
  const res = await fetch(`${BASE}/api/tickets/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(JSON.stringify(err));
  }
  return res.json();
}

export async function updateTicket(id, data) {
  const res = await fetch(`${BASE}/api/tickets/${id}/`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update ticket");
  return res.json();
}

export async function fetchStats() {
  const res = await fetch(`${BASE}/api/tickets/stats/`);
  if (!res.ok) throw new Error("Failed to fetch stats");
  return res.json();
}

export async function classifyTicket(description) {
  const res = await fetch(`${BASE}/api/tickets/classify/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ description }),
  });
  if (!res.ok) throw new Error("Classification failed");
  return res.json();
}
