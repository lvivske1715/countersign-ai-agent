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
npm run db:setup          # migrations + two demo workspaces with CRM data
npm run dev               # http://localhost:4000
```

| Script | What it does |
| --- | --- |
| `npm run db:migrate` / `db:migrate:undo` | Apply / revert the last migration |
| `npm run db:seed` | Seed the demo workspaces, users, contacts, calendars, tasks and emails |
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

## Tools

The agent acts only through typed tools. Each one is a small module in `backend/src/tools/` with a zod input schema (served to the model as JSON Schema), a one-line `describe()` used in logs and approvals, and a `run()` that works inside a transaction.

| Tool | Kind | Default roles | What it does |
| --- | --- | --- | --- |
| `search_contacts` | read | admin, operator | Find CRM contacts by name, email, company or phone |
| `list_tasks` | read | admin, operator | List open or done tasks, optionally for one contact |
| `find_open_slots` | read | admin, operator | Bookable openings for the next 1–14 days, in the workspace timezone |
| `create_task` | **write** | admin, operator | Create a follow-up task |
| `book_slot` | **write** | admin, operator | Book one opening for a contact |
| `send_email` | **write** | admin | Email a contact (delivery is simulated: it lands in the Outbox) |

### The per-tool permission check

Every call goes through `authorizeTool()` in `backend/src/services/tool.service.ts`, in this order:

1. The caller's account is still active in the workspace. The role is **re-read from the database on every call**, so it doesn't trust whatever role the caller (an HTTP request or a long-running agent run) loaded earlier.
2. The role has `runs:create`. Viewers can never call tools.
3. The tool is switched on for this workspace.
4. The role is one of the tool's allowed roles. Admins change this per workspace (`tool_policies`); without a row, the tool's defaults apply.
5. The input passes the tool's schema, and every id in it belongs to the caller's workspace.
6. **Write tools refuse to run without an approval.** `executeTool()` throws `APPROVAL_REQUIRED` unless the approvals flow (PR 4) passes `approved: true`. No setting turns this off.

The **Tools & access** page shows the same checks live. Its tester runs read tools and stops write tools at step 6, so trying a tool never changes data.

### Bookings

Calendars store weekly hours (weekdays, opening and closing time, slot length), and openings are computed in the workspace timezone, so demo data never goes stale. A partial unique index on `(resource_id, starts_at) WHERE status = 'confirmed'` means that when two runs race for the same slot, exactly one of them wins.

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
| GET | `/api/tools` | `workspace:read` (tools, policies and what *you* may call) |
| PUT | `/api/tools/:name/policy` `{ enabled, allowedRoles }` | `tools:manage` |
| POST | `/api/tools/:name/test` `{ input }` | `runs:create`, then the per-tool check (write tools stop at approval) |
| GET | `/api/crm/contacts?search=` | `workspace:read` |
| GET | `/api/crm/tasks?status=` | `workspace:read` |
| GET | `/api/crm/bookings` | `workspace:read` (calendars and upcoming bookings) |
| GET | `/api/crm/bookings/openings?resourceId=&date=&days=` | `workspace:read` |
| GET | `/api/crm/emails` | `workspace:read` |
