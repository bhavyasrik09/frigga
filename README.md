# DevTrack — Developer Issue & Project Tracker

**Assessment:** Frigga Cloud Labs – Software Developer Internship  
**Stack:** MERN (MongoDB Atlas, Express.js, React 18 + Vite, Node.js) + Tailwind CSS v4 (JavaScript)

DevTrack is a full-stack SaaS-style developer issue and project tracking application built with an MVC-layered REST API, JWT authentication, role-based authorization, drag-and-drop Kanban workflow, interactive analytics charts, threaded task comments, and automated audit activity logging.

---

## Key Features

- **Authentication & Authorization:** User registration and login with `bcryptjs` password hashing (`cost: 12`), `HS256` JWT authentication, protected frontend/backend routes, and role-based permissions (`admin`, `manager`, `developer`).
- **Project Management:** Full Project CRUD with unique uppercase keys (e.g., `DTRK`), team member management (add by user or email, remove non-owners), search by name/key, status filtering (`active`, `completed`, `archived`), and pagination.
- **Task & Bug Tracking:** Create, edit, assign (membership-validated), transition status (`todo`, `in_progress`, `in_review`, `done`), prioritize (`low`, `medium`, `high`, `critical`), search by key/title, filter, and paginate tasks. Includes sequential key generation (`DTRK-101`, `DTRK-102`) and a dedicated **Bug Report** form capturing environment and reproduction steps (`type: "bug"`).
- **Kanban Board:** Four-column drag-and-drop board powered by `@dnd-kit/core` and `@dnd-kit/sortable` with optimistic updates, automatic state restoration on API failure, and project/priority filters.
- **Dashboard & Analytics:** MongoDB `$facet` aggregations powering live KPI cards, Recharts status & priority distribution charts, assigned tasks, recent projects, and recent workspace activity.
- **Comments & Activity History:** Task discussion threads with author/manager/admin moderation, plus automated, paginated audit trails for project, task, assignment, priority, status, and comment events.
- **Security & UI Polish:** Helmet security headers, strict CORS allowlist, `express-rate-limit` on auth/API routes, NoSQL `$`/`.` operator sanitization, global toast notifications, responsive mobile/tablet/desktop layout, and persistent Light/Dark mode.

---

## Technology Stack

### Frontend (`client/`)
- React 18 (`^18.3.1`) + Vite (`^8.4.4`) + JavaScript
- Tailwind CSS v4 (`@tailwindcss/vite`)
- React Router DOM (`^7.18.8`)
- Axios (`^1.22.0`)
- Lucide React (`^1.94.0`)
- Recharts (`^3.11.3`)
- `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`
- Playwright (`@playwright/test`) for End-to-End testing

### Backend (`server/`)
- Node.js + Express.js (`^5.3.0`)
- MongoDB Atlas + Mongoose (`^9.13.6`)
- `jsonwebtoken` + `bcryptjs`
- `express-validator` + `express-rate-limit`
- `helmet`, `cors`, `morgan`, `dotenv`
- Jest + Supertest + `mongodb-memory-server` for isolated API testing

---

## Architecture Overview

DevTrack uses a decoupled client–server architecture with an MVC-organized Express backend:

```text
DevTrack/
├── client/                  # React + Vite SPA (Vercel)
│   ├── e2e/                 # Playwright E2E specs & isolated test backend harness
│   └── src/
│       ├── components/      # Reusable UI primitives, Kanban, modals, nav, route guards
│       ├── context/         # AuthContext, ThemeContext, ToastContext
│       ├── hooks/           # useAuth, useDebounce, useTheme, useToast
│       ├── layouts/         # AppLayout & AuthLayout
│       ├── pages/           # Dashboard, Projects, Tasks, Kanban, BugReport, Team, Activity, Profile
│       ├── services/        # Axios instance + modular API service clients
│       └── utils/           # Constants & browser tokenStorage helper
├── server/                  # Node.js + Express REST API (Render)
│   ├── config/              # env, corsOptions, MongoDB connection
│   ├── controllers/         # MVC HTTP controllers
│   ├── middleware/          # auth, role, rateLimit, sanitize, validate, notFound, error
│   ├── models/              # User, Project, Task, Comment, Activity
│   ├── routes/              # /api/* Express routers
│   ├── services/            # Automated activity logger
│   ├── tests/               # Jest + Supertest isolated integration suites
│   ├── utils/               # AppError, asyncHandler, jwt, projectAccess
│   └── validators/          # express-validator schemas
└── docs/
    ├── ARCHITECTURE.md      # Full system & schema design
    ├── SECURITY.md          # Security & validation audit report
    └── TESTING.md           # Jest & Playwright test reports
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/SECURITY.md](docs/SECURITY.md) for complete technical specifications.

---

## Local Setup Instructions

### Prerequisites
- Node.js LTS (v20+ or v22+)
- npm
- MongoDB Atlas cluster (or local MongoDB URI)

### 1. Clone the Repository
```bash
git clone https://github.com/bhavyasrik09/frigga.git
cd frigga/DevTrack
```

### 2. Configure Backend (`server/`)
```bash
cd server
npm install
cp .env.example .env
```
Edit `server/.env` with your local/Atlas values (never commit `.env`):
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/devtrack?retryWrites=true&w=majority
JWT_SECRET=<your_random_32+_char_secret>
JWT_EXPIRES_IN=7d
```
Verify database connectivity and start the API server:
```bash
npm run test:db
npm run dev
```

### 3. Configure Frontend (`client/`)
```bash
cd ../client
npm install
cp .env.example .env
```
Confirm `client/.env`:
```env
VITE_API_BASE_URL=http://localhost:5000/api
```
Start the Vite development server:
```bash
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## API Documentation

Base URL: `/api` — Protected routes require header `Authorization: Bearer <token>`.

### Health & Authentication
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server and MongoDB connection status |
| `POST` | `/api/auth/register` | Public (Rate-limited) | Register user (`developer` default), return safe user + JWT |
| `POST` | `/api/auth/login` | Public (Rate-limited) | Authenticate user, return safe user + JWT |
| `GET` | `/api/auth/me` | Protected | Get currently authenticated user profile |

### Users & Dashboard
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users` | Protected | List team directory (`?search=`) without sensitive fields |
| `GET` | `/api/dashboard/stats` | Protected | Aggregated project, task, bug, distribution, and recent activity stats |

### Projects
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/projects` | Protected | Create project (`owner` auto-assigned) |
| `GET` | `/api/projects` | Protected | List accessible projects (`?page=&limit=&search=&status=`) |
| `GET` | `/api/projects/:id` | Member / Owner / Admin | Get project details & task counts |
| `PUT` | `/api/projects/:id` | Owner / Admin | Update project metadata or timeline |
| `DELETE` | `/api/projects/:id` | Owner / Admin | Delete project and cascade cleanup tasks/comments/activities |
| `POST` | `/api/projects/:id/members` | Owner / Admin | Add member by `userId` or `email` |
| `DELETE` | `/api/projects/:id/members/:userId` | Owner / Admin | Remove non-owner member |
| `GET` | `/api/projects/:projectId/tasks` | Member / Owner / Admin | List tasks belonging to a project |
| `GET` | `/api/projects/:id/activities` | Member / Owner / Admin | Paginated project activity history |

### Tasks, Bugs, Comments & Activity
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/tasks` | Project Member / Admin | Create task or bug (`type`: `task` \| `bug` \| `feature`) |
| `GET` | `/api/tasks` | Protected | Filterable/paginated tasks (`?project=&type=&status=&priority=&assignedTo=&search=`) |
| `GET` | `/api/tasks/:id` | Project Member / Admin | Get full task/bug details |
| `PUT` | `/api/tasks/:id` | Creator / Manager / Owner / Admin | Update task details & log field activities |
| `PATCH` | `/api/tasks/:id/status` | Creator / Assignee / Manager / Owner / Admin | Update workflow status |
| `DELETE` | `/api/tasks/:id` | Creator / Manager / Owner / Admin | Delete task and associated comments |
| `POST` | `/api/tasks/:id/comments` | Project Member / Admin | Add comment to task |
| `GET` | `/api/tasks/:id/comments` | Project Member / Admin | List task comments chronologically |
| `DELETE` | `/api/comments/:id` | Author / Manager / Owner / Admin | Delete/moderate comment |
| `GET` | `/api/tasks/:id/activities` | Project Member / Admin | Paginated task activity history |
| `GET` | `/api/activities` | Protected | Paginated workspace activity feed |

---

## Testing Instructions

All automated tests run against isolated `mongodb-memory-server` instances and never touch production MongoDB Atlas or real credentials.

### Backend Unit & Integration Tests (Jest + Supertest)
```bash
cd DevTrack/server
npm test
```

### Frontend End-to-End Tests (Playwright)
```bash
cd DevTrack/client
npx playwright install chromium   # first time only
npm run test:e2e
```
Full test coverage matrices and observed results are documented in [docs/TESTING.md](docs/TESTING.md).

---

## Deployment Instructions

### 1. Database (MongoDB Atlas)
1. Create an **M0** cluster and database user in MongoDB Atlas.
2. Allow Render outbound IPs (or `0.0.0.0/0` with strong database user credentials) in **Network Access**.

### 2. Backend (Render)
1. Create a **Web Service** pointing to `DevTrack/server`.
2. **Build Command:** `npm install`
3. **Start Command:** `npm start`
4. Set environment variables in Render Dashboard:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your_atlas_uri>`
   - `JWT_SECRET=<strong_random_secret>`
   - `JWT_EXPIRES_IN=7d`
   - `CLIENT_URL=https://<your-vercel-app>.vercel.app`

### 3. Frontend (Vercel)
1. Import the repository in Vercel and set **Root Directory** to `DevTrack/client`.
2. **Framework Preset:** `Vite` (`npm run build`, output `dist`).
3. [client/vercel.json](client/vercel.json) is included to rewrite SPA routes to `/index.html`.
4. Set environment variable in Vercel:
   - `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api`

---

## Screenshots

Add screenshots from your deployed or local instance here before final submission:

- `Dashboard (Light & Dark Mode)` — *Add screenshot after deployment*
- `Projects & Member Management` — *Add screenshot after deployment*
- `Kanban Board` — *Add screenshot after deployment*
- `Task Details, Comments & Activity Timeline` — *Add screenshot after deployment*

---

## Code0 Development Activities

> **Assessment Note (Frigga Cloud Labs):** This assessment requires documenting actual interactions using the **Code0** (`frigga.code0`) VS Code extension alongside AI-assisted workflow steps.
>
> - **Verified Tooling:** `frigga.code0` is installed in VS Code on the development machine.
> - **Developer Log:** Record your Code0 prompts, code reviews, refactoring suggestions, and verification notes directly below as you interact with Code0 in VS Code:
>   - `[Date / Time]` — *Add your Code0 session summary and screenshots/notes here.*

---

## Known Limitations

1. **Browser-Accessible Token Storage:** JWTs are stored in `localStorage` / `sessionStorage` to support cross-origin Vercel + Render deployment with `Authorization: Bearer` headers; single-origin deployments should migrate to `HttpOnly; Secure; SameSite=Strict` cookies.
2. **Stateless JWT Logout:** Signing out clears the token immediately on the client, but server-side token blocklisting/refresh-token rotation is not yet implemented.
3. **In-Memory Rate Limiting:** `express-rate-limit` stores counters in memory (suitable for a single Render instance; horizontal scaling requires Redis).
4. **In-App Notifications & Email:** Notifications reflect the live recent activity feed in the Topbar; email verification, password reset, and WebSocket push notifications are out of scope for this assessment.
