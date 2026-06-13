# FORGE — Full Design Specification
**Date:** 2026-06-13  
**Status:** Approved  
**Author:** Uddissh (via Claude grilling session)

---

## 1. Product Overview

**FORGE** is an open-source, free-forever, AI-augmented project and team management platform purpose-built for robotics engineers and hardware developers. It merges structured team/project management (like Linear) with AI-powered code review and org health monitoring (like Copilot for teams), specifically tuned for people building physical things with code, circuits, and teams.

**Tagline:** *"Build together. Ship confidently."*

**Target Users:**
- **Team Lead / Mentor** — Assigns tasks, reviews AI-flagged code, monitors junior progress
- **Org Admin** — Oversees multiple teams, receives daily briefings, manages org structure

---

## 2. Hierarchy & Data Model

```
Organization
  └── Teams (1..n)
        └── Projects (1..n)
              ├── Tasks (1..n)
              ├── BOM Items (1..n)
              └── Code Versions (1..n via GitHub)
```

### Roles
| Role | Scope | Permissions |
|------|-------|-------------|
| Org Admin | Entire org | Full CRUD, briefings, all teams, settings |
| Team Lead / Mentor | Assigned team(s) | Manage projects, review AI output, invite members |
| Member | Assigned projects | Create/complete tasks, submit work |

---

## 3. Core Modules

### 3.1 Task Board (Kanban)
- Per-project Kanban board
- Columns: `Backlog` → `In Progress` → `In Review` → `Done`
- Task fields: title, description, assignee, due date, priority (Low/Medium/High/Critical), labels, linked GitHub PR, attachments
- Drag-and-drop between columns
- When moved to `Done` with attachment → triggers AI review pipeline

### 3.2 BOM Manager
- Per-project Bill of Materials table
- Fields: Part Name, Quantity, Supplier, Unit Cost (INR/USD), Total Cost (auto-calculated), Stock Status (In Stock / Low / Out of Stock / On Order)
- AI can flag missing components or suggest alternatives based on project type (future)
- Export to CSV

### 3.3 Code Version Manager
- GitHub repository linked per project (via GitHub Apps API)
- Displays: commits, branches, releases — timeline view tied to tasks
- Click a commit → see which task it relates to
- Click a task → see related commits
- Branch protection status visible to mentor

### 3.4 AI Code Reviewer
**Triggers:**
1. GitHub PR opened on linked repo → webhook fires → AI review starts
2. Task marked `Done` with file attachment (.ino, .py, .cpp, .h, .pdf schematic, image)

**Review pipeline:**
1. AI reads code/file + task description + project context
2. Returns structured report within 30–60 seconds
3. Mentor sees report, approves or dismisses each flag
4. Junior sees results only after mentor releases them

**Report format:**
```
Issue #1
  Severity: 🔴 Critical
  Location: motor_driver.cpp, line 42
  Issue: Motor driver not initialized before use — will cause undefined behavior
  Suggested Fix: Call motorDriver.init() in setup() before loop()

Issue #2
  Severity: 🟡 Warning
  Location: sensor.h, line 15
  Issue: Magic number 1024 used without explanation
  Suggested Fix: Define as const int ADC_MAX_VALUE = 1024

Issue #3
  Severity: 🔵 Suggestion
  Location: main.ino, line 78
  Issue: Blocking delay(500) in main loop reduces responsiveness
  Suggested Fix: Consider non-blocking millis() pattern
```

### 3.5 AI Health Briefing
**Daily 8AM digest** (in-app + email via Resend, timezone configurable via `BRIEFING_TIMEZONE` env var, default: `Asia/Kolkata`):
- Overdue tasks (by team and project)
- Members inactive for 3+ days
- PRs unreviewed for 48+ hours
- Projects with no activity in 7+ days
- Pending AI reviews awaiting mentor approval

**Real-time alerts** (in-app toast + email):
- Task overdue by more than 2 days → immediate alert
- Member inactive for 3+ days → alert to their team lead
- PR review pending 48hrs → alert to mentor
- Critical AI review issue found → immediate alert to mentor

### 3.6 Activity Feed
- Per org / per team / per project filter
- Timestamped log: task created, moved, completed, PR opened, AI review completed, alert fired, member joined
- Real-time via Supabase Realtime

---

## 4. Tech Stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| Frontend | React 18 + TypeScript + Vite | Fast builds, type safety |
| Styling | Tailwind CSS + shadcn/ui | Consistent components, customisable |
| Animations | Framer Motion | Professional page transitions, staggered lists |
| Backend API | Node.js + Express (Dockerised) | Handles webhooks, AI calls, email jobs |
| Database | Supabase (cloud free tier) | PostgreSQL + Auth + Realtime + Storage |
| AI Provider | OpenRouter (default: `deepseek/deepseek-coder`) | Free tier, configurable via `.env` |
| GitHub Integration | GitHub Apps API | PR webhooks, commit data, branch info |
| Email | Resend (free tier: 3k emails/month) | Daily briefings, alerts |
| Cron Jobs | Node-cron (inside backend container) | Daily 8AM briefing generation |
| Hosting | Docker Compose on Ubuntu Server 24.04 LTS | Self-hosted on user's existing server |
| Reverse Proxy | Nginx (existing setup) | HTTPS via existing Let's Encrypt/DuckDNS |
| Design | Figma (UI wireframes) + Adobe Express (assets/landing) | |
| Repo | GitHub (`forge-app`) | Public, open source |

---

## 5. AI Provider Configuration

Configurable via `.env`:
```env
AI_PROVIDER=openrouter          # openrouter | ollama | anthropic
OPENROUTER_API_KEY=sk-or-...
OPENROUTER_MODEL=deepseek/deepseek-coder-v2-instruct:free
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=qwen2.5-coder:14b
ANTHROPIC_API_KEY=sk-ant-...
```

The backend `AIService` class reads `AI_PROVIDER` and routes all requests accordingly. Swapping providers requires only a `.env` change — no code changes.

---

## 6. Docker Compose Architecture

```
forge-app/
├── docker-compose.yml
├── frontend/              # React app → Nginx container
├── backend/               # Node.js + Express API container
├── nginx/                 # Reverse proxy config
└── .env.example
```

**Containers:**
| Container | Image | Port |
|-----------|-------|------|
| `forge-frontend` | nginx:alpine (serving built React) | 3000 |
| `forge-backend` | node:20-alpine | 4000 |

Supabase runs on cloud — no local container needed.
Nginx reverse proxy (existing on server) routes:
- `forge.yourdomain.com` → frontend container
- `forge.yourdomain.com/api` → backend container

---

## 7. Visual Design System

**Color Palette:**
```
Background:     #0A0A0F  (near-black)
Surface:        #12121A  (card base)
Border:         rgba(255,255,255,0.08)
Primary:        #7C3AED  (purple)
Secondary:      #4F46E5  (indigo)
Accent:         #F59E0B  (amber — alerts/warnings)
Success:        #10B981  (green — healthy status)
Danger:         #EF4444  (red — critical)
Text Primary:   #F8F8FF
Text Muted:     #6B7280
```

**Typography:**
- UI: Inter (400, 500, 600, 700)
- Code/IDs/Versions: JetBrains Mono

**Component Style:**
- Cards: glassmorphism — `backdrop-blur-sm`, `bg-white/5`, `border border-white/8`
- Buttons: solid purple primary, ghost secondary
- Inputs: dark fill, subtle border, focus ring in purple

**Animations (Framer Motion):**
- Page transitions: fade + slide up (200ms)
- List items: staggered entrance (50ms delay each)
- Cards: hover lift (`y: -4`, `shadow-lg`)
- Skeleton loaders on all async content
- Landing page: animated gradient hero + subtle floating grid

---

## 8. Pages & Routes

| Route | Page | Description |
|-------|------|-------------|
| `/` | Landing | Animated hero, feature sections, sign-up CTA |
| `/auth` | Auth | Sign in / Sign up via Supabase Auth |
| `/dashboard` | Dashboard | Org health overview, daily briefing card, activity feed |
| `/teams/:teamId` | Team View | All projects, member roster, team activity |
| `/projects/:projectId` | Project View | Kanban board, BOM tab, Code Versions tab |
| `/projects/:projectId/tasks/:taskId` | Task Detail | Full task info, AI review card, comments |
| `/briefings` | AI Briefings | Full briefing history, alert log |
| `/settings` | Settings | Org settings, GitHub connection, member invites, AI config |

---

## 9. Supabase Schema (Key Tables)

```sql
organizations, teams, team_members,
projects, tasks, task_attachments,
bom_items, code_versions,
ai_reviews, ai_review_issues,
briefings, alerts,
activity_feed
```

Row Level Security (RLS) enforced on all tables:
- Members only see data in their org
- Team leads only manage their team's projects
- Admins see everything in their org

---

## 10. GitHub Integration

- GitHub App installed per org
- Webhooks received at `POST /api/webhooks/github`
- Events handled: `pull_request.opened`, `pull_request.synchronize`, `push`
- OAuth flow for connecting user's GitHub account
- Repo linked per project in Settings tab

---

## 11. Out of Scope (v1)

- Hardware Asset Tracker (device inventory)
- Firmware version manager (per-device)
- Voice note build logs
- Mobile app
- Self-hosted Supabase
- Stripe / billing
- Multi-org membership (user belongs to one org in v1)

---

## 12. Success Criteria

- [ ] Org admin can create org, invite members, create teams and projects
- [ ] Member can create tasks, move them on Kanban, attach files
- [ ] GitHub PR opens → AI review fires → structured report appears → mentor approves
- [ ] Task marked Done with attachment → AI review fires
- [ ] Daily briefing generates at 8AM with real org data
- [ ] Real-time alert fires when task is overdue 2+ days
- [ ] BOM table functional with CSV export
- [ ] Code version timeline shows GitHub commits linked to tasks
- [ ] Entire stack runs via `docker-compose up` on Ubuntu Server 24.04 LTS
- [ ] AI provider swappable via single `.env` change
