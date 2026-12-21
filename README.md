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
cp .env.example .env      # set JWT_SECRET (`openssl rand -hex 32`) and ANTHROPIC_API_KEY
npm install
npm run db:setup          # migrations + two demo workspaces with CRM data
npm run dev               # http://localhost:4000
```

| Script | What it does |
| --- | --- |
| `npm run db:migrate` / `db:migrate:undo` | Apply / revert the last migration |
| `npm run db:seed` | Seed the demo workspaces, users, contacts, calendars, tasks and emails |
| `npm test` | Integration tests against the `countersign_test` database (the agent tests use a scripted model, so no API key or spend) |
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

## Agent runs

A run is one task given to Claude (`claude-opus-5-5` by default, `AGENT_MODEL` to change it) through the Messages API with tool use. The loop lives in `backend/src/agent/runner.ts` and runs on the server, in the background of the request that started it. The console polls the run while it works.

1. **Start.** `POST /api/runs` checks `runs:create`, the spending limit against the workspace cap, and that at most three runs are going in the workspace at once. The model is given only the tools the caller may use at that moment.
2. **Each model call.** Claude sees a fixed system prompt (identical across runs, so it's cached) and the task, prefixed with the current time in the workspace's timezone. Adaptive thinking is on, and its summary is kept in the log. Server-side refusal fallback is on (`fallbacks: "default"`), and a fallback model's tokens are priced at that model's own rate.
3. **Each tool call.** Every tool gets a required `reason` field: the model's one-sentence reason, stored as the step's "why" and shown to whoever approves it. The rest of the input goes through the per-tool check above: role re-read from the database, the tool's policy, then the schema. If the check fails, the error goes back to the model as an error result, so it can adjust or explain.
   - **Read tools** run, and their result goes back to the model.
   - **Write tools** never run here. The step is recorded as `pending`, and once every other call in that turn has run, the run stops at `awaiting_approval`. The conversation is saved, so PR 4 can resume it once a person decides.
4. **End.** The run ends `completed` (with the model's summary), `failed` (refusal, API error, or 12 model calls), `cancelled`, or `budget_exceeded`.

### The spending limit

Costs are calculated from the API's own `usage` numbers: input, output, cache reads and cache writes, each at the model's per-million-token price (`backend/src/constants/agent.ts`). Amounts are stored as integer micro-dollars. A model missing from the price table is charged at the highest rate in it.

Before **every** model call, the runner:

1. estimates the request's input cost on the high side (about 3 characters per token, at the cache-write rate),
2. sets the call's `max_tokens` to what the remaining budget can pay for at the output price (8,000 at most), and
3. stops the run with `budget_exceeded` if that leaves room for fewer than 1,024 tokens.

So a single call's worst case, with every output token used, still fits in what's left, and the run stops *before* the call that could overspend, not after. If a reply is cut short because the budget cap was its `max_tokens`, any tool call in it is discarded, never run. Admins set the cap per run for the workspace (`budget:manage`). Operators can pick a lower limit for each run, never a higher one.

### Cancelling and restarts

`POST /api/runs/:id/cancel` marks the run cancelled, aborts its in-flight API request, and skips any pending actions. Runs left `running` when the server stops are marked failed (`INTERRUPTED`) on the next start; paused runs keep their state. (This assumes one API process. Running several needs a job queue.)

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
| PUT | `/api/workspace/spend-cap` `{ runSpendCapUsd }` | `budget:manage` |
| GET | `/api/runs/config` | `runs:read` (model, prices, cap, whether an API key is set) |
| GET | `/api/runs?status=&mine=&limit=` | `runs:read` (runs plus totals by status and spend) |
| POST | `/api/runs` `{ prompt, spendLimitUsd? }` | `runs:create` |
| GET | `/api/runs/:id` | `runs:read` (the run and every step) |
| POST | `/api/runs/:id/cancel` | `runs:cancel` |
| GET | `/api/tools` | `workspace:read` (tools, policies and what *you* may call) |
| PUT | `/api/tools/:name/policy` `{ enabled, allowedRoles }` | `tools:manage` |
| POST | `/api/tools/:name/test` `{ input }` | `runs:create`, then the per-tool check (write tools stop at approval) |
| GET | `/api/crm/contacts?search=` | `workspace:read` |
| GET | `/api/crm/tasks?status=` | `workspace:read` |
| GET | `/api/crm/bookings` | `workspace:read` (calendars and upcoming bookings) |
| GET | `/api/crm/bookings/openings?resourceId=&date=&days=` | `workspace:read` |
| GET | `/api/crm/emails` | `workspace:read` |
