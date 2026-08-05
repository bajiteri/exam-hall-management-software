<div align="center">

# 🎓 Exam Management Software

**A full-stack web application for managing examination logistics in schools & colleges — automatic seating plans, teacher duty scheduling, paper-checking tracking, and rich reporting, all behind role-based access control.**

[![TypeScript](https://img.shields.io/badge/TypeScript-Full%20Stack-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-13%2B-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle-ORM-C5F74F?logo=drizzle&logoColor=black)](https://orm.drizzle.team/)
[![Vite](https://img.shields.io/badge/Vite-Build-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](#-license)

</div>

---

## 📖 Overview

**Exam Management Software** streamlines the entire exam workflow for an educational institution. It imports students from Excel, auto-generates hall seating arrangements across Boys/Girls wings, builds teacher duty rosters for exam periods, tracks paper checking/rechecking, and produces printable reports — all through a clean React dashboard with per-user feature permissions.

Built as a **full-stack TypeScript** app: React + Vite frontend, Express 5 backend, PostgreSQL via Drizzle ORM, with a shared type layer so the client and server never drift.

<div align="center">
  <img src="docs/screenshots/cover.png" alt="Exam Management Software" width="90%">
</div>

### 📸 Screenshots

<div align="center">
  <img src="docs/screenshots/1.png" alt="Dashboard" width="48%"> <img src="docs/screenshots/2.png" alt="Students" width="48%">
  <img src="docs/screenshots/3.png" alt="Rooms & wings" width="48%"> <img src="docs/screenshots/4.png" alt="Seating plan" width="48%">
  <img src="docs/screenshots/5.png" alt="Teachers" width="48%"> <img src="docs/screenshots/6.png" alt="Duty roster" width="48%">
  <img src="docs/screenshots/7.png" alt="Paper tracking" width="48%"> <img src="docs/screenshots/8.png" alt="Reports" width="48%">
  <img src="docs/screenshots/wing-summary.png" alt="Boys Wing seating summary" width="48%"> <img src="docs/screenshots/9.png" alt="Admin panel" width="48%">
</div>

---

## ✨ Features

| Module | Description |
|--------|-------------|
| 📊 **Dashboard** | Overview stats and today's duty schedule at a glance |
| 👨‍🎓 **Students** | Bulk import & manage students via Excel (`xlsx`) |
| 🏫 **Rooms** | Configure exam halls with Boys/Girls wings & capacity |
| 🪑 **Seating Plan** | Auto-generate seating, then manually swap seats |
| 👩‍🏫 **Teachers** | Manage teacher records (manual or Excel import) |
| 🗓️ **Duties** | Auto-generate teacher duty rosters for exam periods |
| 📝 **Paper Tracking** | Track paper checking/rechecking workflow with dates |
| 📄 **Reports** | Printable attendance sheets, duty schedules & tracking |
| 🔐 **Admin Panel** | User management with per-feature access control |
| 👤 **Profile** | Change password, display name & profile picture |

---

## 🏗️ Architecture

```mermaid
flowchart TD
    subgraph FE["🖥️ Frontend — React 18 + Vite"]
        Pages["Pages<br/>Dashboard · Seating · Duties · Reports"]
        Hooks["TanStack Query hooks"]
        UI["shadcn/ui + Tailwind + Framer Motion"]
    end

    subgraph BE["⚙️ Backend — Express 5 (TypeScript, ESM)"]
        Routes["routes.ts<br/>REST + Zod validation"]
        Auth["auth.ts<br/>Passport + sessions"]
        Storage["storage.ts<br/>repository layer"]
    end

    subgraph Shared["🔗 shared/"]
        Schema["schema.ts (Drizzle)"]
        Contract["routes.ts (Zod contracts)"]
    end

    DB[("🗄️ PostgreSQL")]

    Pages --> Hooks --> Routes
    Routes --> Auth
    Routes --> Storage --> DB
    Schema --- Storage
    Contract --- Routes
    Contract --- Hooks
```

---

## 🔄 Exam Setup Workflow

```mermaid
flowchart LR
    A[📥 Import students<br/>from Excel] --> B[🏫 Configure halls<br/>& wings]
    B --> C[🪑 Auto-generate<br/>seating plan]
    C --> D[👩‍🏫 Add teachers]
    D --> E[🗓️ Auto-generate<br/>duty roster]
    E --> F[📝 Track paper<br/>checking]
    F --> G[📄 Print reports]
```

---

## 🛠️ Tech Stack

| Layer | Technologies |
|-------|-------------|
| **Frontend** | React 18, TypeScript, Vite, Wouter (routing), TanStack Query, Tailwind CSS, shadcn/ui (Radix), Framer Motion, Recharts |
| **Backend** | Node.js, Express 5, TypeScript (ESM), Passport.js (local), express-session + connect-pg-simple |
| **Database** | PostgreSQL, Drizzle ORM + Drizzle Kit migrations |
| **Tooling** | Vite, esbuild, tsx, Zod (shared validation), xlsx (Excel import) |

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** 18 or 20 LTS
- **PostgreSQL** 13+

### Installation

```bash
# 1. Clone
git clone https://github.com/<your-username>/exam-management-software.git
cd exam-management-software

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env
#    Edit .env:
#    DATABASE_URL=postgresql://postgres:PASSWORD@localhost:5432/examms
#    SESSION_SECRET=<random 32+ char string>
#    NODE_ENV=development

# 4. Create the database & push the schema
createdb examms
npm run db:push

# 5. Run in development
npm run dev
```

Open **http://localhost:5000**.

### 🔑 Default Login
| Username | Password |
|----------|----------|
| `admin` | `admin123` |

> ⚠️ **Change the admin password immediately** after first login (Profile Settings). The admin account is auto-seeded on first run.

### Production build

```bash
npm run build      # bundles client + server → dist/
npm start          # NODE_ENV=production node dist/index.cjs
```

For LAN/offline or VPS deployment (PM2 + Nginx + SSL, Windows service via NSSM, backup/restore), see **[SETUP_GUIDE.md](SETUP_GUIDE.md)** and **[OFFLINE_SETUP_GUIDE.md](OFFLINE_SETUP_GUIDE.md)**.

---

## 🗄️ Database Schema

Managed with Drizzle (`npm run db:push`). Core tables:

| Table | Purpose |
|-------|---------|
| `users` | Accounts, roles & per-feature permissions |
| `students` | Student records (Excel-imported) |
| `rooms` | Exam halls with wing & capacity |
| `allocations` | Seat assignments |
| `teachers` | Teacher records |
| `exam_periods` / `exam_days` | Exam scheduling |
| `duty_assignments` | Teacher duty roster |
| `paper_checkers` / `paper_tracking` | Paper checking workflow |

---

## 📁 Project Structure

```
exam-management-software/
├── client/               # React frontend (Vite)
│   └── src/
│       ├── components/    # shadcn/ui-based UI components
│       ├── hooks/         # Data-fetching & auth hooks
│       ├── pages/         # Dashboard, Seating, Duties, Reports, …
│       └── lib/           # Query client & utilities
├── server/                # Express backend
│   ├── index.ts           # Entry point
│   ├── routes.ts          # API route handlers
│   ├── auth.ts            # Passport, sessions, middleware
│   ├── storage.ts         # DB access layer (repository)
│   └── db.ts              # DB connection
├── shared/                # Shared client/server code
│   ├── schema.ts          # Drizzle schema & types
│   └── routes.ts          # Zod-validated API contracts
├── SETUP_GUIDE.md         # Full deployment guide
└── OFFLINE_SETUP_GUIDE.md # Offline/LAN setup
```

---

## 🔒 Security & Privacy

- 🔑 **scrypt** password hashing (Node crypto)
- 🛡️ **Passport** local auth with PostgreSQL-backed sessions
- 🚦 **Role-based** + per-feature permission checks
- 🧹 **Zod** validation on every API request
- 🔐 Secrets via `.env` (only `.env.example` is committed)
- 🙈 `attached_assets/` (real student/teacher data) is **git-ignored** — keep PII out of the public repo

---

## 📝 License

Released under the **MIT License**.

---

<div align="center">
<sub>Built with ⚛️ React · Express · PostgreSQL · Drizzle · TypeScript</sub>
</div>
