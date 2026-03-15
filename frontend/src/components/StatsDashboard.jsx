import { useState, useEffect } from "react";
import { fetchStats } from "../api/tickets";

const PRIORITY_COLORS = {
  low: "#22c55e",
  medium: "#f59e0b",
  high: "#ef4444",
  critical: "#7c3aed",
};

const CATEGORY_COLORS = {
  billing: "#3b82f6",
  technical: "#ef4444",
  account: "#f59e0b",
  general: "#22c55e",
};

function Bar({ label, count, total, color }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="bar-row">
      <span className="bar-label">{label}</span>
      <div className="bar-track">
        <div className="bar-fill" style={{ width: `${pct}%`, background: color }} />
      </div>
      <span className="bar-count">{count}</span>
    </div>
  );
}

export default function StatsDashboard({ refreshKey }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetchStats()
      .then(setStats)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [refreshKey]);

  if (loading) return <div className="card"><div className="loading">Loading stats...</div></div>;
  if (!stats) return null;

  return (
    <div className="card stats-card">
      <h2 className="card-title">Dashboard</h2>

      <div className="stat-grid">
        <div className="stat-box">
          <div className="stat-value">{stats.total_tickets}</div>
          <div className="stat-label">Total Tickets</div>
        </div>
        <div className="stat-box">
          <div className="stat-value" style={{ color: "#3b82f6" }}>{stats.open_tickets}</div>
          <div className="stat-label">Open</div>
        </div>
        <div className="stat-box">
          <div className="stat-value" style={{ color: "#22c55e" }}>{stats.avg_tickets_per_day}</div>
          <div className="stat-label">Avg / Day</div>
        </div>
      </div>

      <div className="breakdown-grid">
        <div>
          <h3 className="breakdown-title">By Priority</h3>
          {Object.entries(stats.priority_breakdown).map(([k, v]) => (
            <Bar key={k} label={k} count={v} total={stats.total_tickets} color={PRIORITY_COLORS[k]} />
          ))}
        </div>
        <div>
          <h3 className="breakdown-title">By Category</h3>
          {Object.entries(stats.category_breakdown).map(([k, v]) => (
            <Bar key={k} label={k} count={v} total={stats.total_tickets} color={CATEGORY_COLORS[k]} />
          ))}
        </div>
      </div>
    </div>
  );
}
