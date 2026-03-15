import { useState } from "react";
import TicketForm from "./components/TicketForm";
import TicketList from "./components/TicketList";
import StatsDashboard from "./components/StatsDashboard";
import "./App.css";

export default function App() {
  const [newTicket, setNewTicket] = useState(null);
  const [statsKey, setStatsKey] = useState(0);
  const [activeTab, setActiveTab] = useState("list");

  const handleTicketCreated = (ticket) => {
    setNewTicket(ticket);
    setStatsKey((k) => k + 1);
  };

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <div className="logo">🎫 Support Tickets</div>
          <nav className="nav">
            <button className={`nav-btn ${activeTab === "list" ? "active" : ""}`} onClick={() => setActiveTab("list")}>Tickets</button>
            <button className={`nav-btn ${activeTab === "new" ? "active" : ""}`} onClick={() => setActiveTab("new")}>+ New Ticket</button>
            <button className={`nav-btn ${activeTab === "stats" ? "active" : ""}`} onClick={() => setActiveTab("stats")}>Dashboard</button>
          </nav>
        </div>
      </header>

      <main className="main">
        {activeTab === "new" && (
          <TicketForm onTicketCreated={(t) => { handleTicketCreated(t); setActiveTab("list"); }} />
        )}
        {activeTab === "list" && (
          <TicketList newTicket={newTicket} />
        )}
        {activeTab === "stats" && (
          <StatsDashboard refreshKey={statsKey} />
        )}
      </main>
    </div>
  );
}
