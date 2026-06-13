# ⚙ FORGE

**AI-augmented project & team management for robotics engineers and hardware developers.**

*Build together. Ship confidently.*

FORGE merges structured team/project management with AI-powered code review and org health monitoring — purpose-built for people building physical things with code, circuits, and teams. Free forever. Open source. Self-hostable.

---

## ✨ Features

- **Org → Teams → Projects → Tasks** hierarchy with role-based permissions (Org Admin / Team Lead / Member)
- **Kanban Task Board** — drag-and-drop, priorities, due dates, labels, GitHub PR linking
- **AI Code Reviewer** — triggered by GitHub PR or task completion. Returns severity-tagged issues (🔴 Critical / 🟡 Warning / 🔵 Suggestion) with line references and suggested fixes. Mentors approve/dismiss before juniors see results.
- **AI Org Health Briefings** — daily digest (8AM, configurable timezone) covering overdue tasks, inactive members, pending reviews, at-risk projects. Real-time alerts for critical events.
- **BOM Manager** — track components, suppliers, costs, stock status per project. CSV export.
- **Code Version Timeline** — GitHub-linked commit/release history per project.
- **Activity Feed** — real-time org/team/project activity log.
- Dark, minimal, premium UI with Framer Motion animations.

---

## 🧱 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + TypeScript + Vite + Tailwind CSS + Framer Motion |
| Backend | Node.js + Express + TypeScript |
| Database | Supabase (PostgreSQL + Auth + Realtime, RLS-secured) |
| AI | Token Router (default, free models) / Ollama (local) / Anthropic — swappable via `.env` |
| GitHub | REST API via Personal Access Token + webhooks |
| Email | Resend (optional) |
| Hosting | Docker Compose — self-hosted on any Linux server |

---

## 🚀 Quick Start (Self-Hosted on Linux)

### 1. Prerequisites

- Docker & Docker Compose installed
- A [Supabase](https://supabase.com) project (free tier is sufficient)
- A GitHub Personal Access Token (scopes: `repo`, `read:user`)
- An AI provider key — [Token Router](https://tokenrouter.com) (free models), Ollama running locally, or Anthropic

### 2. Clone the repo

```bash
git clone https://github.com/Uddissh/forge-app.git
cd forge-app
```

### 3. Set up Supabase

1. Create a new Supabase project
2. Open the SQL Editor and run the migrations in order:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_rls_policies.sql`
3. Copy your **Project URL**, **anon key**, and **service_role key** from Project Settings → API

### 4. Configure environment

```bash
cp .env.example .env
nano .env
```

Fill in:
- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- `AI_PROVIDER` (`tokenrouter`, `ollama`, or `anthropic`) + corresponding key/model
- `GITHUB_PAT`
- `APP_URL` / `FRONTEND_URL` — your server's domain or IP
- `RESEND_API_KEY` + `FROM_EMAIL` (optional, for briefing emails)

### 5. Run it

```bash
docker compose up -d --build
```

FORGE will be available at `http://your-server-ip:3000` (or whatever `FORGE_PORT` you set).

If you're running this behind your existing Nginx + Let's Encrypt setup (as described for `forge.yourdomain.com`), point your existing reverse proxy at `localhost:3000`.

### 6. Create your account

1. Visit the app, sign up
2. You'll be prompted to create your organisation (you become Org Admin)
3. Create teams, then projects within teams
4. Link a GitHub repo to a project, then add the webhook URL (`https://your-domain.com/api/webhooks/github`) in that repo's GitHub settings

---

## 🤖 AI Provider Configuration

Switch providers anytime by editing `.env` and restarting:

```bash
docker compose restart forge-backend
```

**Token Router (default — free models):**
```env
AI_PROVIDER=tokenrouter
TOKENROUTER_API_KEY=sk-...
TOKENROUTER_MODEL=minimax/minimax-m1
```

**Ollama (fully local, zero cost):**
```env
AI_PROVIDER=ollama
OLLAMA_BASE_URL=http://host.docker.internal:11434
OLLAMA_MODEL=qwen2.5-coder:14b
```

**Anthropic (premium):**
```env
AI_PROVIDER=anthropic
ANTHROPIC_API_KEY=sk-ant-...
```

---

## 📂 Project Structure

```
forge-app/
├── backend/                  # Node.js + Express API
│   ├── src/
│   │   ├── routes/           # API endpoints
│   │   ├── services/         # AI, GitHub, Email, Briefing logic
│   │   ├── middleware/        # Auth, error handling
│   │   └── types/             # Shared TypeScript types
│   └── Dockerfile
├── frontend/                  # React + Vite + Tailwind
│   ├── src/
│   │   ├── pages/             # Landing, Dashboard, Project, Task, etc.
│   │   ├── components/        # Kanban, BOM, Versions, Layout
│   │   ├── lib/                # API client, Supabase, utils
│   │   └── store/              # Zustand stores
│   └── Dockerfile
├── supabase/migrations/       # SQL schema + RLS policies
├── nginx/forge.conf            # Reverse proxy config
├── docker-compose.yml
└── .env.example
```

---

## 🔒 Security Notes

- Row Level Security (RLS) is enforced on every table — org members only see their org's data
- AI review results are hidden from members until a mentor approves and releases them
- GitHub PAT and webhook secrets are stored encrypted server-side, never exposed to the frontend
- Rotate any API keys that may have been exposed during setup

---

## 📜 License

Open source, free forever. Built for the maker and robotics community.
