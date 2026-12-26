# WACLOUD — Call Center Support Ticket & Audit Tracker

A full-stack Call Center Support Ticket & Audit Tracker built with **ASP.NET Core 8**, **Entity Framework Core (SQL Server)**, and **React + Vite**. Designed for clean architecture, server-side RBAC, immutable compliance auditing, background SLA monitoring, and container-ready deployment.

---

## Architecture Overview

```text
Wacloud/
├── Frontend/                          # React 19 + Vite frontend (custom CSS, Axios, Lucide)
│   ├── Dockerfile                     # Multi-stage Node + Nginx SPA image
│   ├── nginx.conf                     # SPA routing + /api & /health reverse proxy
│   ├── .env.example                   # Frontend env template
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── api/                       # Axios client + mock/live service switch
│       ├── components/                # Reusable Sidebar, Navbar, TicketTable, Badges, StatsCard
│       ├── context/                   # AuthContext & TicketContext
│       ├── data/                      # Mock seed dataset (when VITE_USE_MOCK_API=true)
│       ├── layouts/                   # Responsive dashboard shell
│       ├── pages/                     # Auth, Customer, Agent, and Admin pages
│       └── routes/                    # ProtectedRoute + role-based routing
├── backend/                           # Clean Architecture ASP.NET Core 8 solution
│   ├── Wacloud.sln
│   ├── Directory.Build.props
│   ├── Dockerfile                     # Multi-stage non-root ASP.NET Core container
│   ├── database/
│   │   ├── 001_InitialCreate.sql          # Idempotent SQL Server schema script
│   │   └── 001_InitialCreate_Rollback.sql # Rollback script
│   ├── src/
│   │   ├── Wacloud.Domain/            # Entities, Enums, Exceptions, TicketWorkflow state machine
│   │   ├── Wacloud.Application/       # DTOs, Options, Interfaces, SlaCalculator, Mappers
│   │   ├── Wacloud.Infrastructure/    # AppDbContext, AuditService, Auth/Ticket/Admin services,
│   │   │                              # SlaMonitoringService (BackgroundService), DbSeeder, HealthCheck
│   │   └── Wacloud.Api/               # Controllers, ExceptionHandlingMiddleware, Swagger, Program.cs
│   └── tests/
│       └── Wacloud.Tests/             # xUnit unit & integration tests
├── .github/workflows/ci.yml           # GitHub Actions CI (backend build/test + frontend build)
├── docker-compose.yml                 # SQL Server 2022 + API + Frontend stack
└── .env.docker.example                # Docker Compose env template
```

### Key Features Implemented

- **Server-Side RBAC (JWT Bearer + Role Authorization):**
  - `Customer`: Create tickets, view only their own tickets and public updates/status history (`403` on other accounts' tickets, internal notes stripped server-side).
  - `Agent`: View unassigned queue, atomically claim tickets (SQL `RowVersion` optimistic concurrency protection returning `409 Conflict`), log call notes (`Inbound Call`, `Outbound Callback`, `Email`, `Portal Update`, `Internal Note` with duration & outcome), update assigned tickets through valid state transitions.
  - `Admin`: View all tickets, assign/reassign/unassign agents, explicitly reopen `Closed`/`Resolved` tickets, view SLA & overdue dashboards, and read-only access to `AuditLogs`.
- **Enforced Status Workflow (`TicketWorkflow`):**
  - `Open → In Progress → Escalated → Resolved → Closed`
  - Direct jumps such as `Closed → In Progress` are rejected with `409 Conflict`; reopening requires an explicit Admin `POST /api/tickets/{id}/reopen` call with a mandatory reason.
- **Immutable Audit Trail (`AuditLogs` SQL Table):**
  - Append-only enforcement inside `AppDbContext.SaveChanges` / `SaveChangesAsync` (throws if modified or deleted).
  - Regex redaction strips sensitive fields (`password`, `token`, `secret`, `apikey`, etc.) before persistence.
  - Read-only API endpoint (`GET /api/admin/audit-logs`, Admin only — no write/delete routes exposed).
- **SLA Monitoring Background Worker (`SlaMonitoringService : BackgroundService`):**
  - Configurable interval (`SlaMonitoring:IntervalMinutes`) and warning threshold (`SlaMonitoring:ApproachingThresholdPercent`).
  - Default SLA windows: **Critical = 1 hour**, **High = 4 hours**, **Medium = 24 hours**, **Low = 48 hours**.
  - Flags overdue tickets (`IsOverdue = true`) and logs `SlaBreached` / `SlaApproaching` audit entries under `PerformedByRole = "System"`.
- **Health Check & API Quality:**
  - `GET /health` verifies both the API process and live SQL Server connectivity.
  - OpenAPI / Swagger UI with Bearer JWT security definition at `/swagger`.
  - Centralized exception handling returning consistent JSON error envelopes (`400`, `401`, `403`, `404`, `409`, `500`).
  - Global IP-based fixed-window rate limiting (`120 req/min`).

---

## Local Setup Instructions

### 1. Prerequisites
- **Node.js** 20+ (tested with Node 24)
- **.NET 8 SDK** (`https://dotnet.microsoft.com/download/dotnet/8.0`)
- **SQL Server 2022** (local instance, LocalDB, or Docker)

### 2. Environment Variables (No Hardcoded Secrets)

#### Backend (User Secrets recommended for local development)
```bash
cd backend/src/Wacloud.Api
dotnet user-secrets init
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=localhost,1433;Database=WacloudDb;User Id=sa;Password=YOUR_LOCAL_SQL_PASSWORD;TrustServerCertificate=True;"
dotnet user-secrets set "Jwt:SigningKey" "YOUR_RANDOM_32_PLUS_CHAR_SECRET_KEY_HERE"
dotnet user-secrets set "Seed:DemoPassword" "Demo123!"
dotnet user-secrets set "Database:SeedDemoData" "true"
dotnet user-secrets set "Swagger:Enabled" "true"
```

Alternatively, copy `backend/src/Wacloud.Api/appsettings.Development.json.example` to `appsettings.Development.json` (git-ignored).

#### Frontend
Copy `Frontend/.env.example` to `Frontend/.env`:
```env
# Set to false to connect directly to the ASP.NET Core backend
VITE_USE_MOCK_API=false
VITE_API_BASE_URL=http://localhost:5000/api
```
> Keep `VITE_USE_MOCK_API=true` to explore the UI standalone using `localStorage` mock data.

### 3. Database Migration & Rollback

#### Option A: SQL Server Schema Script (included)
- **Apply:** Run `backend/database/001_InitialCreate.sql` against `WacloudDb` (SSMS, Azure Data Studio, or `sqlcmd`).
- **Rollback:** Run `backend/database/001_InitialCreate_Rollback.sql` *(take a backup first — drops all tables)*.

#### Option B: EF Core CLI Migrations
```bash
cd backend
dotnet tool install --global dotnet-ef --version 8.*

# Create initial EF Core migration snapshot
dotnet ef migrations add InitialCreate \
  --project src/Wacloud.Infrastructure \
  --startup-project src/Wacloud.Api

# Apply migrations to SQL Server
dotnet ef database update \
  --project src/Wacloud.Infrastructure \
  --startup-project src/Wacloud.Api

# Rollback all migrations
dotnet ef database update 0 \
  --project src/Wacloud.Infrastructure \
  --startup-project src/Wacloud.Api
```

### 4. Run Backend, Tests & Frontend

```bash
# Backend build & tests
cd backend
dotnet restore Wacloud.sln
dotnet test Wacloud.sln
dotnet run --project src/Wacloud.Api --urls http://localhost:5000
```

Verify:
- Health Check: `http://localhost:5000/health`
- Swagger UI: `http://localhost:5000/swagger`

```bash
# Frontend (new terminal)
cd Frontend
npm install
npm run dev
```

### 5. Run Full Stack with Docker Compose
```bash
cp .env.docker.example .env
# Edit .env with your own local passwords / JWT key
docker compose up --build
```
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:5000`
- Health Check: `http://localhost:5000/health`
- Apply `backend/database/001_InitialCreate.sql` once SQL Server is healthy (or set `Database__AutoMigrate=true` after generating EF migrations).

---

## Development-Only Seed Accounts

> **WARNING:** For local development and assessment review only. Seed accounts are created only when `Database:SeedDemoData=true` and `Seed:DemoPassword` is supplied via environment variables or User Secrets.

| Role | Name | Email | Dev Password (`Seed:DemoPassword`) |
|------|------|-------|------------------------------------|
| Admin | Elena Vance | `admin@wacloud.test` | `Demo123!` |
| Agent | Marcus Reed | `agent1@wacloud.test` | `Demo123!` |
| Agent | Priya Nair | `agent2@wacloud.test` | `Demo123!` |
| Customer | Daniel Brooks | `customer1@wacloud.test` | `Demo123!` |
| Customer | Sofia Mendoza | `customer2@wacloud.test` | `Demo123!` |

---

## REST API Endpoints

| Method | Route | Allowed Roles | Description |
|--------|-------|---------------|-------------|
| `POST` | `/api/auth/login` | Public | Authenticate & receive JWT bearer token |
| `GET` | `/api/auth/me` | Authenticated | Return current user profile |
| `POST` | `/api/auth/logout` | Authenticated | Stateless sign-out confirmation |
| `GET` | `/api/tickets` | Authenticated | Role-scoped list with filtering & pagination |
| `GET` | `/api/tickets/queue` | Agent, Admin | Unassigned queue |
| `GET` | `/api/tickets/assigned` | Agent, Admin | Tickets assigned to current user |
| `GET` | `/api/tickets/{id}` | Authenticated (scoped) | Ticket details & status history |
| `POST` | `/api/tickets` | Customer, Agent, Admin | Create new support ticket |
| `POST` | `/api/tickets/{id}/claim` | Agent | Atomic claim (`409` on conflict) |
| `PATCH` | `/api/tickets/{id}/status` | Agent, Admin | Validated status transition |
| `PATCH` | `/api/tickets/{id}/priority` | Agent, Admin | Change/escalate priority & recalculate SLA |
| `POST` | `/api/tickets/{id}/reopen` | Admin | Explicitly reopen `Closed`/`Resolved` ticket |
| `POST` | `/api/tickets/{id}/notes` | Agent, Admin | Attach timestamped call log / interaction note |
| `GET` | `/api/admin/agents` | Admin | List active agents |
| `PATCH` | `/api/admin/tickets/{id}/assign` | Admin | Assign, reassign, or unassign ticket |
| `GET` | `/api/admin/tickets/overdue` | Admin | Paginated overdue tickets |
| `GET` | `/api/admin/sla` | Admin | SLA compliance summary |
| `GET` | `/api/admin/audit-logs` | Admin | Read-only immutable audit log query |
| `GET` | `/health` | Public | API + SQL Server connectivity health check |

---

## Architectural Decisions, Assumptions & Production Rollout Plan

### Architectural Decisions
1. **Clean Architecture (4 projects):** Isolates domain rules (`TicketWorkflow`, entities) from EF Core, ASP.NET Core, and HTTP concerns, enabling fast unit/integration tests without a running SQL Server instance.
2. **Optimistic Concurrency (`RowVersion`):** Protects `ClaimTicket` against race conditions when two agents attempt to claim the same queued ticket simultaneously.
3. **Defense-in-Depth Audit Immutability:** `AuditLogs` has no write/delete API endpoints **and** `AppDbContext` blocks `Modified`/`Deleted` states in code. For SQL Server production, additionally revoke `UPDATE`/`DELETE` permissions on `dbo.AuditLogs` from the application database user.
4. **Zero Hardcoded Secrets:** `appsettings.json` contains empty placeholders; runtime values are supplied through User Secrets, environment variables, or cloud secret stores (Azure Key Vault / AWS Secrets Manager).

### Assumptions
- Ticket IDs use a human-friendly sequential format (`WC-1001`, `WC-1002`, ...) matching call center intake workflows.
- Reopening a `Closed` ticket resets the SLA window starting from the reopen timestamp to avoid immediate false-positive breaches.
- `VITE_USE_MOCK_API` allows immediate frontend preview even before SQL Server is started.

### High-Availability Production Improvements
1. **Distributed Locking for SLA Worker:** Use a distributed lock (SQL Server `sp_getapplock`, Hangfire, or Redis) or isolate the SLA worker as a singleton deployment so multiple API replicas do not evaluate the same ticket concurrently.
2. **Key & Token Management:** Store JWT signing keys in Azure Key Vault / AWS Secrets Manager, add short-lived access tokens with HttpOnly refresh tokens + revocation list, and enforce TLS 1.2+/HTTPS termination at the load balancer/reverse proxy.
3. **Database Resilience & Observability:** Configure automated SQL Server full/differential/log backups with point-in-time recovery, least-privilege DB roles (separate migration runner vs. runtime API login), and centralized observability (OpenTelemetry + Serilog + Seq/Application Insights + alerting on `/health` and SLA breach spikes).
4. **Concurrency-Safe Ticket Numbering:** Replace max-ID lookup with a SQL Server `SEQUENCE` object under high concurrent intake load.
5. **Expanded Automated Testing:** Add `WebApplicationFactory` end-to-end API tests against a containerized SQL Server instance in CI, plus Playwright/Cypress frontend tests and SAST/dependency scanning.
