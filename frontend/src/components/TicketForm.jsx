import { useState, useRef } from "react";
import { createTicket, classifyTicket } from "../api/tickets";

const CATEGORIES = ["billing", "technical", "account", "general"];
const PRIORITIES = ["low", "medium", "high", "critical"];

export default function TicketForm({ onTicketCreated }) {
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "",
    priority: "",
  });
  const [classifying, setClassifying] = useState(false);
  const [suggestion, setSuggestion] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const debounceRef = useRef(null);

  const handleDescriptionChange = (e) => {
    const value = e.target.value;
    setForm((f) => ({ ...f, description: value }));
    setSuggestion(null);

    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (value.trim().length < 20) return;

    debounceRef.current = setTimeout(async () => {
      setClassifying(true);
      try {
        const result = await classifyTicket(value);
        setSuggestion(result);
        setForm((f) => ({
          ...f,
          category: result.suggested_category,
          priority: result.suggested_priority,
        }));
      } catch {
        // Silently fail — user can still manually select
      } finally {
        setClassifying(false);
      }
    }, 700);
  };

  const handleChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.title || !form.description || !form.category || !form.priority) {
      setError("All fields are required.");
      return;
    }
    setSubmitting(true);
    try {
      const ticket = await createTicket(form);
      setSuccess(true);
      setForm({ title: "", description: "", category: "", priority: "" });
      setSuggestion(null);
      onTicketCreated(ticket);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError("Failed to create ticket. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card">
      <h2 className="card-title">Submit a Ticket</h2>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Title <span className="required">*</span></label>
          <input
            type="text"
            name="title"
            value={form.title}
            onChange={handleChange}
            maxLength={200}
            placeholder="Brief summary of your issue"
            className="input"
          />
          <span className="char-count">{form.title.length}/200</span>
        </div>

        <div className="form-group">
          <label>Description <span className="required">*</span></label>
          <textarea
            name="description"
            value={form.description}
            onChange={handleDescriptionChange}
            placeholder="Describe your issue in detail (min 20 characters for AI suggestions)..."
            rows={4}
            className="textarea"
          />
          {classifying && (
            <div className="ai-status">
              <span className="spinner" /> AI is analyzing your description...
            </div>
          )}
          {suggestion && !classifying && (
            <div className="ai-badge">
              ✨ AI suggested: <strong>{suggestion.suggested_category}</strong> / <strong>{suggestion.suggested_priority}</strong> — you can override below
            </div>
          )}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Category <span className="required">*</span></label>
            <select name="category" value={form.category} onChange={handleChange} className="select">
              <option value="">Select category</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Priority <span className="required">*</span></label>
            <select name="priority" value={form.priority} onChange={handleChange} className="select">
              <option value="">Select priority</option>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
              ))}
            </select>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">✅ Ticket submitted successfully!</div>}

        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? "Submitting..." : "Submit Ticket"}
        </button>
      </form>
    </div>
  );
}
