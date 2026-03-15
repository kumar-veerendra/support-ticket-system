# Support Ticket System

A full-stack support ticket system with AI-powered ticket classification.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Django 4.2 + Django REST Framework |
| Database | PostgreSQL 15 |
| Frontend | React 18 |
| LLM | Anthropic Claude (claude-haiku-4-5) |
| Infrastructure | Docker + Docker Compose |

---

## Quick Start

### 1. Prerequisites
- Docker & Docker Compose installed
- An Anthropic API key ([get one here](https://console.anthropic.com/))

### 2. Set your API key

```bash
cp .env.example .env
# Edit .env and set your ANTHROPIC_API_KEY
```

Or export it inline:

```bash
export ANTHROPIC_API_KEY=sk-ant-...
```

### 3. Run the app

```bash
docker-compose up --build
```

- Frontend: http://localhost:3000  
- Backend API: http://localhost:8000/api/tickets/

> **Note:** The app works without a valid API key — ticket submission still works, but AI suggestions will return `general / medium` defaults instead.

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/tickets/` | List all tickets (supports `?category=`, `?priority=`, `?status=`, `?search=`) |
| `POST` | `/api/tickets/` | Create a new ticket |
| `PATCH` | `/api/tickets/<id>/` | Update a ticket |
| `GET` | `/api/tickets/stats/` | Aggregated statistics |
| `POST` | `/api/tickets/classify/` | AI classification (body: `{"description": "..."}`) |

---

## LLM Choice: Anthropic Claude (claude-haiku-4-5)

**Why Anthropic?**
- Native Python SDK with clean async support
- claude-haiku-4-5 is extremely fast and cheap for short classification tasks
- Reliable JSON output when prompted correctly
- The same provider that powers many enterprise support tools

**Prompt design:**
The classification prompt (`backend/tickets/llm.py`) is explicit about valid enum values, provides category/priority definitions, and instructs the model to return *only* a JSON object. This minimises hallucinated values and parse failures.

**Error handling:**
- If the API key is missing → graceful fallback (no crash)
- If the LLM returns malformed JSON → `except json.JSONDecodeError` catches it
- If the network is down → generic `Exception` catch logs the error
- All failures return `{"suggested_category": "general", "suggested_priority": "medium"}` so ticket submission always works

---

## Design Decisions

### Backend
- **DB-level aggregation**: The `/stats/` endpoint uses Django ORM `Count`, `annotate`, and `TruncDate` — no Python-level loops over querysets.
- **URL ordering**: `stats/` and `classify/` routes are registered *before* `<int:pk>/` to avoid Django treating `stats` as a pk.
- **Partial updates**: `PATCH` with `partial=True` so clients can update just `status` without resending the full ticket.

### Frontend
- **Debounced classification**: The LLM call fires 700ms after the user stops typing (description ≥ 20 chars). This avoids hammering the API on every keystroke.
- **Optimistic prepend**: When a new ticket is created, it's immediately prepended to the list without a full refetch.
- **Stats refresh**: The `refreshKey` prop increments on each new ticket, triggering a re-fetch of stats automatically.
- **No external UI libraries**: Pure CSS for faster Docker build times and no dependency bloat.

---

## Project Structure

```
support-ticket-system/
├── docker-compose.yml
├── .env.example
├── README.md
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── manage.py
│   ├── core/
│   │   ├── settings.py
│   │   ├── urls.py
│   │   └── wsgi.py
│   └── tickets/
│       ├── models.py       # Ticket model
│       ├── serializers.py  # DRF serializer
│       ├── views.py        # All API endpoints
│       ├── llm.py          # Anthropic integration + prompt
│       └── urls.py
└── frontend/
    ├── Dockerfile
    ├── package.json
    └── src/
        ├── App.js
        ├── App.css
        ├── index.js
        ├── api/tickets.js       # All API calls
        └── components/
            ├── TicketForm.jsx   # Submission form + LLM suggestions
            ├── TicketList.jsx   # Filterable ticket list
            └── StatsDashboard.jsx
```
