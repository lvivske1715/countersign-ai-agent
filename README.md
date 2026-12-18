# Countersign

**An AI agent that calls tools and asks a human before changing anything.** The agent books appointment slots, creates CRM tasks and writes emails through Claude tool calling. Any tool that changes data pauses the run until an operator approves or rejects it. Every run is logged step by step: which tool was called, with what input, what it returned, and why the model chose it. Each run has a spending limit, and the server checks permissions for every tool call.

```
countersign/
├── backend/   Node + Express + TypeScript + Sequelize (PostgreSQL)
├── client/    Next.js (App Router) + React 19 + Material UI + TanStack Query (feature-based)
└── docker/    Local Postgres (dev + test databases)
```

## Requirements

- Node 20.19+
- Docker (for Postgres), or your own PostgreSQL 15+

## 1. Database

```bash
npm run db:up             # postgres:17 on localhost:5546 (creates `countersign` and `countersign_test`)
```

## 2. Backend

```bash
cd backend
cp .env.example .env      # set JWT_SECRET: `openssl rand -hex 32`
npm install
npm run db:setup          # migrations + two demo workspaces
npm run dev               # http://localhost:4000
```

| Script | What it does |
| --- | --- |
| `npm run db:migrate` / `db:migrate:undo` | Apply / revert the last migration |
| `npm run db:seed` | Seed the demo workspaces and users |
| `npm test` | Integration tests against the `countersign_test` database |
| `npm run lint` / `typecheck` | ESLint / TypeScript |
| `npm run build && npm start` | Production build |

## 3. Client

```bash
cd client
cp .env.example .env
npm install
npm run dev               # http://localhost:3000 (proxies /api → :4000)
```

## Demo workspaces

The seed creates two workspaces that share nothing. The sign-in screen offers one-click access to every account.

| Workspace | Accounts (password: `DEMO_PASSWORD`, default `demo-password`) |
| --- | --- |
| Lumen Dental Studio | `sofia.marsh@lumendental.demo` (admin), `ethan.cole@lumendental.demo` (operator), `priya.nair@lumendental.demo` (viewer) |
| Atlas Property Group | `daniel.reyes@atlasproperty.demo` (admin), `hannah.brooks@atlasproperty.demo` (operator), `marcus.webb@atlasproperty.demo` (viewer) |

## Roles and permissions

Every route that does something checks a permission on the server with `requirePermission(...)`. The UI hides actions the user can't take, but that is only a convenience: it is never the guard itself.

| Permission | Admin | Operator | Viewer |
| --- | :-: | :-: | :-: |
| `workspace:read`: view workspace and members | ✓ | ✓ | ✓ |
| `runs:read`: read run logs | ✓ | ✓ | ✓ |
| `runs:create`: start agent runs | ✓ | ✓ | |
| `runs:cancel`: cancel running agents | ✓ | ✓ | |
| `approvals:decide`: approve or reject actions | ✓ | ✓ | |
| `tools:manage`: manage tool permissions | ✓ | | |
| `budget:manage`: set spending limits | ✓ | | |

The matrix lives in `backend/src/constants/roles.ts` and is served to the client from `GET /api/workspace/roles`, so the UI never keeps its own copy.

## Tenancy & auth model

- Every user belongs to exactly one workspace. The session (an httpOnly JWT cookie) carries the user ID and the workspace ID. `requireAuth` re-checks both against the database on **every** request.
- The role is reloaded on every request too, so a demotion or a deactivation applies at once, even to an open session.
- The workspace comes from the server-side session, **never** from client input. Handlers read it with `getRequestContext(req)`.
- Unknown emails and wrong passwords return the same error and take the same time, so nobody can tell which accounts exist.

## API

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/health` | public |
| POST | `/api/auth/login` `{ email, password }` | public (rate-limited) |
| GET | `/api/auth/me` | signed in (returns the user, workspace and permissions) |
| POST | `/api/auth/logout` | any |
| GET | `/api/workspace/members` | `workspace:read` (own workspace only) |
| GET | `/api/workspace/roles` | `workspace:read` |
