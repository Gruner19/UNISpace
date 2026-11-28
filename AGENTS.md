# Agent Guide: UNISpace

Compact instructions for agents working on the UNISpace repository.

## Architecture & State
- **Hybrid Structure:** 
  - `src/backend`: Node.js (Express). **Crucial:** Currently uses an **in-memory repository**. No external dependencies (no `npm install` needed unless adding new libs).
  - `src/frontend`: React + Vite. Fully initialized with `package.json` and `vitest`.
  - `src/database`: SQL migrations for PostgreSQL 15+ in `src/database/migracoes/`.
- **Entrypoints:**
  - Backend: `src/backend/src/server.js`
  - Frontend: `src/frontend/src/main.jsx`

## Essential Commands
### Backend
- **Setup Env:** `cd src/backend && cp .env.example .env` (Required for `PORT` and `CORS_ORIGIN`).
- **Run Tests:** `cd src/backend && npm test` (Uses native `node --test`).
- **Start Dev:** `cd src/backend && npm run dev` (Uses `--watch`).
- **Verify API:** `curl http://localhost:3000/health`

### Frontend
- **Setup:** `cd src/frontend && npm install`
- **Run Dev:** `npm run dev`
- **Run Tests:** `npm test`

## Repository Quirks
- **Backend Tests:** The `package.json` has a duplicate `test` script entry. The last one wins, which currently excludes `auth` tests. Prefer running `node --test tests/*.test.js` manually if needed.
- **In-Memory Data:** Backend resets state on restart. Use the following IDs for testing: `espaco-lab-01`, `espaco-sala-01`, `espaco-aud-01`, `espaco-quadra-01`.
- **Database:** PostgreSQL is only needed for verifying specific database tasks (like T6.1). Core backend logic runs fine without it.

## Conventions
- **Branches:** `feature/<task-id>-short-description` (e.g., `feature/t6-auth`).
- **Commits:** `type: description` (Types: `feat`, `fix`, `docs`, `chore`).
- **PRs:** Use `.github/PULL_REQUEST_TEMPLATE.md`. Do not merge your own PRs.

## High-Signal Docs
- `README.md`: Overall project vision and API examples.
- `docs/arquitetura/adr-001-stack.md`: Original stack decisions.
- `docs/requisitos/`: User stories and business rules (e.g., anti-conflict logic).