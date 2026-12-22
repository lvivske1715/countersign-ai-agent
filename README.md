# Countersign

**An AI agent that calls tools and asks a human before changing anything.** The agent books appointment slots, creates CRM tasks and writes emails through Claude tool calling. Any tool that changes data pauses the run until an operator approves or rejects it. Every run is logged step by step: which tool was called, with what input, what it returned, and why the model chose it. Each run has a spending limit, and the server checks permissions for every tool call.

![A run paused on two actions, waiting for a person to approve or reject them](docs/screenshots/run-paused.png)

| Approvals queue | After the decisions: the run carried on |
| --- | --- |
| ![Approvals queue](docs/screenshots/approvals.png) | ![Run log after approving one action and rejecting the other](docs/screenshots/run-decided.png) |
| **Agent console** | **Run log** |
| ![Agent console with example tasks and the spending limit](docs/screenshots/console.png) | ![Every run with its status, tools and cost](docs/screenshots/runs.png) |
| **Tools & access** (admin) | **Approvals for a viewer**, dark mode |
| ![Per-tool permissions per role](docs/screenshots/tools.png) | ![A viewer sees the queue but can't decide](docs/screenshots/approvals-viewer-dark.png) |

```
countersign/
├── backend/            Node + Express + TypeScript + Sequelize (PostgreSQL), Claude tool calling
├── client/             Next.js (App Router) + React 19 + Material UI + TanStack Query (feature-based)
├── docker/             Postgres init script (dev + test databases)
├── docs/screenshots/   The images above
└── docker-compose.yml  Postgres, plus the API and web images for the full stack
```

## Run it with Docker

The quickest way to try it needs only Docker:

```bash
cp .env.example .env      # set JWT_SECRET (`openssl rand -hex 32`) and ANTHROPIC_API_KEY
npm run up                # same as `docker compose up -d --build`
```

Open http://localhost:3000 and pick a demo account. The first start applies the migrations and creates the two demo workspaces. Without `ANTHROPIC_API_KEY` everything works except starting a run: the console says the key is missing. `npm run down` stops the stack; the data stays in the `countersign-db` volume.

## Run it for development

Requirements:

- Node 20.19+
- Docker (for Postgres), or your own PostgreSQL 15+

### 1. Database

```bash
npm run db:up             # postgres:17 on localhost:5546 (creates `countersign` and `countersign_test`)
```

### 2. Backend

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

### 3. Client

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
6. **Write tools refuse to run without an approval.** `executeTool()` throws `APPROVAL_REQUIRED` unless the approvals flow passes `approved: true`, which it does only after a person with `approvals:decide` said yes to that exact call. No setting turns this off.

The **Tools & access** page shows the same checks live. Its tester runs read tools and stops write tools at step 6, so trying a tool never changes data.

### Bookings

Calendars store weekly hours (weekdays, opening and closing time, slot length), and openings are computed in the workspace timezone, so demo data never goes stale. A partial unique index on `(resource_id, starts_at) WHERE status = 'confirmed'` means that when two runs race for the same slot, exactly one of them wins.

## Agent runs

A run is one task given to Claude (`claude-opus-5-5` by default, `AGENT_MODEL` to change it) through the Messages API with tool use. The loop lives in `backend/src/agent/runner.ts` and runs on the server, in the background of the request that started it. The console polls the run while it works.

1. **Start.** `POST /api/runs` checks `runs:create`, the spending limit against the workspace cap, and that at most three runs are going in the workspace at once. The model is given only the tools the caller may use at that moment.
2. **Each model call.** Claude sees a fixed system prompt (identical across runs, so it's cached) and the task, prefixed with the current time in the workspace's timezone. Adaptive thinking is on, and its summary is kept in the log. Server-side refusal fallback is on (`fallbacks: "default"`), and a fallback model's tokens are priced at that model's own rate.
3. **Each tool call.** Every tool gets a required `reason` field: the model's one-sentence reason, stored as the step's "why" and shown to whoever approves it. The rest of the input goes through the per-tool check above: role re-read from the database, the tool's policy, then the schema. If the check fails, the error goes back to the model as an error result, so it can adjust or explain.
   - **Read tools** run, and their result goes back to the model.
   - **Write tools** never run here. The step is recorded as `pending`, and once every other call in that turn has run, the run stops at `awaiting_approval`. The conversation is saved, so the run can resume once a person decides (see [Approvals](#approvals)).
4. **End.** The run ends `completed` (with the model's summary), `failed` (refusal, API error, or 12 model calls), `cancelled`, or `budget_exceeded`.

### The spending limit

Costs are calculated from the API's own `usage` numbers: input, output, cache reads and cache writes, each at the model's per-million-token price (`backend/src/constants/agent.ts`). Amounts are stored as integer micro-dollars. A model missing from the price table is charged at the highest rate in it.

Before **every** model call, the runner:

1. estimates the request's input cost on the high side (about 3 characters per token, at the cache-write rate),
2. sets the call's `max_tokens` to what the remaining budget can pay for at the output price (8,000 at most), and
3. stops the run with `budget_exceeded` if that leaves room for fewer than 1,024 tokens.

So a single call's worst case, with every output token used, still fits in what's left, and the run stops *before* the call that could overspend, not after. If a reply is cut short because the budget cap was its `max_tokens`, any tool call in it is discarded, never run. Admins set the cap per run for the workspace (`budget:manage`). Operators can pick a lower limit for each run, never a higher one.

### Approvals

A paused run waits on the **Approvals** page (and in its own run log) for someone with `approvals:decide`. Each action shows the tool's one-line description of what it will do, the model's reason, the exact input, and the run it came from. `backend/src/services/approval.service.ts` handles a decision in one database transaction:

1. **Lock the run row** (`SELECT … FOR UPDATE`). Two people clicking at the same moment are handled one after the other: the second gets `409 ALREADY_DECIDED`, so a call can never run twice.
2. **Approve:** the approver must be allowed to use that tool too (an operator can't sign off an admin-only email), checked with the same `authorizeTool()`. The call then runs **as the person who started the run**, through the full check again, inside a savepoint. If the tool fails (say, the slot was taken in the meantime), only its own writes are rolled back, and the error is recorded and sent to the model.
3. **Reject:** nothing runs. The reviewer can leave a note; the model receives *"Ethan Cole rejected this action: ‘…’"* and is told to follow the note or leave the action out.
4. When the **last** pending action of that turn is decided, every result of the turn goes back to the model together, in the order it asked, and the run carries on (with the same spending limit and turn limit).

Who decided, when, and their note are stored on the step and shown in the run log. Viewers see the queue but get no buttons, and the API refuses them with `403`.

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
| GET | `/api/approvals?view=pending\|decided` | `runs:read` (actions waiting for a decision, or recently decided, with counts) |
| POST | `/api/approvals/:stepId/decision` `{ decision: "approve" \| "reject", note? }` | `approvals:decide`, and for approve, the per-tool check for the approver |
| GET | `/api/tools` | `workspace:read` (tools, policies and what *you* may call) |
| PUT | `/api/tools/:name/policy` `{ enabled, allowedRoles }` | `tools:manage` |
| POST | `/api/tools/:name/test` `{ input }` | `runs:create`, then the per-tool check (write tools stop at approval) |
| GET | `/api/crm/contacts?search=` | `workspace:read` |
| GET | `/api/crm/tasks?status=` | `workspace:read` |
| GET | `/api/crm/bookings` | `workspace:read` (calendars and upcoming bookings) |
| GET | `/api/crm/bookings/openings?resourceId=&date=&days=` | `workspace:read` |
| GET | `/api/crm/emails` | `workspace:read` |

## Tests and CI

`npm test` in `backend/` runs the integration suite (74 tests) against a real Postgres: auth and tenancy, the per-tool permission check, bookings, the agent loop and spending limit, and approvals (concurrent approvals, rejection notes, a tool failing after approval, permissions that change while a run is paused). The agent tests replace Claude with a scripted model (`tests/scriptedLlm.ts`), so they need no API key and spend nothing.

Every push and pull request runs the same checks in GitHub Actions (`.github/workflows/ci.yml`): formatting, lint, type checks and the test suite against Postgres 17, then production builds of both apps and both Docker images.
