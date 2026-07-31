# Job Hunter AI

SaaS-oriented job hunting assistant with AI support (Gemini).  
Monorepo: **Vue 3** frontend + **Express** API + **SQLite**.

## What it does

- Browse and manage job opportunities from multiple sources
- Track applications in a dedicated workflow
- Generate AI-assisted cover letters / assistant responses (Gemini)
- Configure settings for integrations and preferences

## Stack

| Layer | Tech |
| --- | --- |
| Frontend | Vue 3 · Vite · Vue Router · Pinia |
| Backend | Node.js · Express |
| Data | SQLite |
| AI | Google Gemini |

## Project structure

```text
job-hunter-ai/
├── frontend/          # Vue 3 app (Dashboard, Jobs, Applications, Assistant, Settings)
├── backend/           # Express API + SQLite + Gemini services
├── start.bat          # Windows helper
└── package.json       # root scripts
```

## Quick start

### 1) Install

```bash
npm run install:all
```

Or from root after installing root deps:

```bash
npm install
npm run install:all
```

### 2) Configure Gemini (backend)

Set your Gemini API key in the backend environment / settings used by `backend/services/gemini.js`.

### 3) Run both apps

```bash
npm run dev
```

- Frontend: Vite dev server (see terminal output, usually `http://localhost:5173`)
- Backend: Express API (see `backend/server.js` port)

## Main views

- **Dashboard** — overview
- **Jobs** — opportunities feed
- **Applications** — application tracking
- **Assistant** — AI helper
- **Settings** — configuration

## Notes

- Designed as a practical product sample of multi-module full-stack delivery.
- Some job-board integrations live under `backend/services/` (e.g. LinkedIn, Torre, GetOnBoard, Computrabajo).

## Author

**Camilo Escudero** — [GitHub](https://github.com/CamiloG20) · [Portfolio](https://cescuderog20-portafolio.netlify.app/)
