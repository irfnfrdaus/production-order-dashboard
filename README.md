# Production Order Dashboard

A dashboard for manufacturing managers to view, create and update production orders, built as a module for SuDu AI's ERP platform.

**Stack:** Vue 3, Pinia, Vite · Node.js, Express 5 · SQLite · Vitest

| Requirement | Status |
| --- | --- |
| List, create and update orders | Done, with summary cards, status filter and pagination |
| Validation and error handling | Done, on the client and the server |
| Responsive and accessible UI | Done |
| Backend and frontend tests | Done, 36 backend and 12 frontend |
| Optional: JWT authentication | Done |
| Optional: priority score | Done, rule-based mock |
| Optional: live deployment | Not deployed. [Deployment steps](#deployment) are included |

## Setup

Requires Node.js 22.13 or later. SQLite is built into Node, so there is no database to install.

```bash
npm install
npm run seed   # optional: adds 12 sample orders
npm run dev
```

Open http://localhost:5173 and sign in with the demo username and password in [`backend/.env.example`](backend/.env.example). No configuration is needed for local use. To change a setting, copy that file to `backend/.env`.

| Command | Purpose |
| --- | --- |
| `npm run dev` | API on port 3000 and the dashboard on port 5173, both with live reload |
| `npm test` | All backend and frontend tests |
| `npm run lint` / `npm run format` | Check the code with ESLint and Prettier / fix formatting |
| `npm run build` then `npm start` | Production mode: one process serves both on port 3000 |

## How this supports SuDu AI's goal

*For non-technical readers.*

SuDu AI aims to automate 80% of routine operations, and automation has to start with one reliable record of the work. Today, a manager might piece together what is due, what has started and what is late from spreadsheets, messages and calls. This dashboard puts that in one place. It checks new orders for mistakes as they are entered, flags late ones, and gives each order a priority score so managers can see what may need attention first. It does not reach 80% by itself: people still create orders and update their status. What it provides is the clean, consistent information that later automation depends on, such as creating orders from sales, scheduling machines, or warning a manager before a deadline is missed.

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[Vue components] --> Store[Pinia stores] --> Client[API client]
  end
  Client -- "REST + JWT" --> Routes
  subgraph API [Express API]
    Routes[Routes<br/>validation] --> Service[Service<br/>business rules] --> Repo[Repository<br/>SQL]
  end
  Repo --> DB[(SQLite)]
```

```
backend/src/
  auth/      sign-in, token checks
  orders/    routes, schemas, service, repository, workflow, priority score
  db/        schema.sql, connection, seed data
  shared/    errors, validation helper, dates
frontend/src/
  api/       the only code that calls fetch
  stores/    Pinia: auth and orders
  components/
```

Each backend layer has one job. Routes handle HTTP, the service holds business rules, and the repository holds every order query the API makes. Code is grouped by feature, so `orders/` can be lifted out as a unit.

### API

All `/api/orders` endpoints need an `Authorization: Bearer <token>` header.

| Endpoint | Purpose | Success | Errors |
| --- | --- | --- | --- |
| `POST /api/auth/login` | Exchange a username and password for a token | 200 | 400, 401, 429 |
| `GET /api/orders` | List orders. Optional query: `status`, `page`, `pageSize` (default 10, at most 100) | 200 | 400, 401 |
| `GET /api/orders/summary` | Count orders by status, plus how many are overdue | 200 | 401 |
| `POST /api/orders` | Create an order from `productName`, `quantity`, `dueDate` | 201 | 400, 401 |
| `PATCH /api/orders/:id` | Change `status` | 200 | 400, 401, 404, 409 |
| `GET /api/health` | Health check for hosting platforms | 200 | |

Errors share one format. `details` appears only for validation errors:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request contains invalid data.",
    "details": [{ "field": "quantity", "message": "Quantity must be at least 1." }]
  }
}
```

### Order workflow

```mermaid
stateDiagram-v2
  direction LR
  [*] --> Pending
  Pending --> InProgress: Start
  InProgress --> Pending: Move to pending
  InProgress --> Completed: Complete
  Completed --> [*]
  InProgress: In Progress
```

The API rejects any other change with a 409. An update succeeds only if the order still has the status the server just checked, so two overlapping requests cannot silently overwrite each other.

### Priority score

A number from 0 to 100: 70% from how close the due date is (within 30 days) and 30% from quantity (up to 5,000 units). The due date counts for more because late orders hurt a factory more. Completed orders score 0. It is a transparent rule, not machine learning. It lives in one pure function, [`priorityScore.js`](backend/src/orders/priorityScore.js), which a trained model could replace. The score changes daily, so it is calculated on read and not stored. For that reason the list is not yet sortable by priority.

## Technical choices

| Choice | Why | Trade-off |
| --- | --- | --- |
| SQLite (Node's built-in `node:sqlite`) | Nothing to install or compile, and real SQL constraints and indexes | One writer and one machine, and Node 22 prints an "experimental" warning. PostgreSQL is the next step |
| Express 5 | Familiar and small, and handles async errors itself | Less built-in structure than NestJS |
| Zod | Declares validation rules in one place and reports all invalid fields together | One more dependency |
| Pinia | The official Vue store, simpler than Vuex | None significant here |
| Vitest | One test runner for both halves, with a Jest-compatible API and native ES modules | |
| Plain JavaScript | Fits the time limit | TypeScript would suit a larger team, starting with types shared from the Zod schemas |
| Plain CSS | One screen does not justify a UI library | A shared design system would replace it |

`jsonwebtoken`, `helmet` and `express-rate-limit` cover tokens, security headers and login throttling. `supertest`, Vue Test Utils, `concurrently`, ESLint and Prettier are used only in development.

**Accessibility:** every field has a label, and errors are linked to their field and move focus to the first problem. Status changes are announced to screen readers. Everything works by keyboard, and focus is not lost when an update removes the button that was used. Status and lateness are always written in words, never shown by colour alone.

## Testing strategy

Effort goes where a mistake would cost the most: business rules and the API contract.

- **API tests** send real HTTP requests to the full app with an in-memory SQLite database. This covers routing, validation, rules and SQL together, with no mocks to drift from reality. Each test gets its own database and a fixed "today".
- **Unit tests** cover logic that is hard to reach through the API: the priority score, and two people updating an order at once.
- **Frontend tests** cover what users see (rows, allowed actions, form errors) and one easily missed bug: a slow response overwriting a newer one.

**Not covered:** automated end-to-end browser tests and automated accessibility checks. Playwright and axe would be the next additions, run in CI.

## Scalability

### In place now

- The list is always paginated, so response size stays constant as orders grow.
- Both sort orders have a matching index. In a local check with 100,000 orders, the database work for the first, filtered and last pages each took under 4 ms.
- The API keeps no session state, so several copies can run behind a load balancer. This needs a shared database, and shared storage for the login limiter.
- Repository methods are asynchronous, so PostgreSQL can replace SQLite without changing the service layer.

### Next steps, in order of need

1. **PostgreSQL** with connection pooling and versioned migrations, once more than one API instance is needed.
2. **Load balancing** across API instances, with Redis holding the login limits.
3. **Cursor pagination**, because `OFFSET` slows down on very deep pages. The total count would become an estimate or be cached.
4. **Caching** in Redis for the summary figures, which are recounted on every request, and other data read far more than it changes. The order list changes often and is already fast, so it is a poor first candidate.
5. **Read replicas and archiving** of old completed orders.

### Moving to microservices

I would keep one deployable application until a separate team or a different scaling need justifies the cost of splitting it. When that happens:

```mermaid
flowchart LR
  Web[Dashboard] --> GW[API gateway<br/>auth, rate limits]
  GW --> Orders[Order service] --> ODB[(Orders DB)]
  GW --> Identity[Identity service]
  Orders -- "OrderCreated<br/>OrderStatusChanged" --> Bus{{Message broker}}
  Bus --> Scheduling[Scheduling / MES]
  Bus --> Priority[AI priority service]
  Bus --> Notify[Notifications]
```

- **Order service:** `orders/` becomes its own service with its own database. No other service reads its tables.
- **Events:** other services react to published events, so a scheduling outage does not stop order entry. An outbox table saves each event in the same transaction as the order, so none are lost.
- **Reliability:** brokers can deliver an event twice, so consumers must ignore repeats. `POST /api/orders` would accept an idempotency key so retries do not create duplicate orders.
- **Operations:** request IDs passed between services, structured logs, tracing and per-service health checks.

## Assumptions and limitations

- One factory and one role. The single demo user comes from configuration. A real deployment would use the company's identity provider, with roles and an audit trail of who changed what.
- Order IDs are sequential numbers, displayed as `PO-00001`.
- Quantity is a whole number from 1 to 1,000,000, with no unit of measure.
- Due dates are calendar dates without a time. They can be today but not in the past, judged in the factory's time zone (`FACTORY_TIMEZONE`).
- Completed is final. Orders cannot be edited or deleted, since the brief asks only for status updates.
- The list shows active orders first, by due date, so finished work never buries current work.
- The token is kept in `sessionStorage`, which is simple but readable by any script on the page. An `HttpOnly` cookie would be safer in production.
- The list does not update live when someone else makes a change.

## Deployment

Not deployed yet. One Node service runs everything, for example on Render:

- **Build:** `npm install --include=dev && npm run build`
- **Start:** `npm start`
- **Environment:** `NODE_ENV=production`, `JWT_SECRET`, `AUTH_PASSWORD`, `TRUST_PROXY_HOPS=1`, `FACTORY_TIMEZONE`

The server will not start in production without its own `JWT_SECRET` and `AUTH_PASSWORD`. SQLite needs a persistent disk: without one, orders are lost on every redeploy.

## AI Usage Log

### Author's decisions

- **Priority formula:** set the weights to 70% due date and 30% quantity, because late orders hurt a factory more. A small order due tomorrow now outranks a very large one due in two weeks. With the original 60/40 weights it did not.
- **Quality review:** asked whether the code was readable, manageable and scalable before the first commit. The review led to three fixes, two new tests, and the ESLint and Prettier setup.
- **Design:** rejected the original black and white look as too dull and asked for a more professional one, then for a logo and more visual interest. This led to the current design and the summary cards.
- **Running it:** ran the app locally with `npm run dev` and opened the dashboard.
- **Project setup:** chose where the project lives and created the GitHub repository.

### How AI was used

Claude Code (Claude Opus 5.6), Anthropic's coding agent, wrote the code, tests and documentation, including this README, under the author's direction. The author has not edited the code by hand.

Claude Code made these design decisions, which the brief did not specify:

- the layered backend, and the Pending → In Progress → Completed workflow with 409 responses
- Zod, Vitest and Node's built-in SQLite
- the priority formula and its original 60/40 weights
- serving the API and dashboard from one process

It also tested and reviewed its own work, and fixed the problems it found:

- An invalid due date returned two error messages. A failing test exposed it.
- Sorting only by due date put old completed orders at the top of the list. Active orders now come first.
- A naming clash in the order form would have stopped focus moving to the first error in production builds. A Vue warning in the server log exposed it.
- The first database library, `better-sqlite3`, failed to install on a machine without C++ build tools. Testing a clean install exposed it, and Node's built-in SQLite replaced it.
- The quantity was misaligned in the mobile layout.

The last three came from the quality review the author asked for:

- Completing an order by keyboard lost the user's place on the page.
- A slow response arriving after sign-out could put order data back in memory.
- The current date was recalculated for every order in the list.

### Prompts and responses

Prompts are quoted exactly, except that a friend's name is removed from one. The responses were mostly changes to this repository, so they are summarised. Prompts that only asked to commit or push, and conversation that did not change the project, are not listed.

<details>
<summary><strong>Show the prompts, by stage</strong></summary>

#### 1. First version

| Goal | Exact prompt | Response |
| --- | --- | --- |
| Build the project from the brief | "i need your help with this." followed by the full assessment brief, pasted unchanged | The first version of the application, tests and README |
| Keep it apart from other work | "wait, don't use this folder, create a new folder in the local disk E" | Moved the project to its own folder |

#### 2. Quality review

| Goal | Exact prompt | Response |
| --- | --- | --- |
| Check the code before the first commit | "yes i want you to set up the git for me? but have you check whether all the code is like human written code? and is it readable? manageable? scalable? and so on?" | Reviewed its own code, fixed the three problems listed above, added ESLint and Prettier, and made the first commit |

#### 3. Design

| Goal | Exact prompt | Response |
| --- | --- | --- |
| Replace a look that felt dull | "or maybe we can change a bit with the css of the dashboard, because it seems to dull with only black and white, why don't make it more professional looks and prettier" | A blue palette, a colour for each status, and priority bars coloured by level |
| Give it more character | "maybe you can make it more interesting and add some logo or what? because it looks basic" | A logo, a factory illustration on the sign-in page, and summary cards backed by a new `GET /api/orders/summary` endpoint |

#### 4. Business rule

| Goal | Exact prompt | Response |
| --- | --- | --- |
| Make due dates matter more | "i choose 0.7 and 0.3 because late orders hurt more" | Claude Code had suggested reviewing the 60/40 split, with 70/30 as an example. The author chose 70/30 and gave the reason, and Claude Code made the edit |

#### 5. GitHub and this log

| Goal | Exact prompt | Response |
| --- | --- | --- |
| Commit under the right account | "the git setup should be in my profile instead? irfnfrdaus because i'm [name]'s friends maybe i'll setup the github later at the end of the process" | Confirmed that commits used the author's account |
| Publish the project | "https://github.com/irfnfrdaus?tab=repositories this is my link for repos", then "done creating the repo" | Pushed the project to the new repository |
| Complete this log | "i don't understand this part can you just do it by yourself" | Wrote the account of the author's part from the session's history |
| Make this log clearer | "Reorganise the log", then "make it look better with the AI prompter" | Put the author's decisions first, as Claude Code had suggested, and set the prompts out in these tables |

</details>
