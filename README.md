# DevTrack — Developer Issue & Project Tracker

**Assessment:** Frigga Cloud Labs – Software Developer Internship  
**Stack:** MERN (MongoDB Atlas, Express.js, React 18 + Vite, Node.js) + Tailwind CSS v4 (JavaScript)

DevTrack is a full-stack SaaS-style developer issue and project tracking application built with an MVC-layered REST API, JWT authentication, role-based authorization, drag-and-drop Kanban workflow, interactive analytics charts, threaded task comments, and automated audit activity logging.

---

## Problem Statement

Early-stage engineering teams and student developer squads often coordinate tasks, bug reports, and project ownership across fragmented spreadsheets or chat threads. Without structured issue keys, reproducible bug metadata, membership-scoped permissions, and automated audit logs, defects are easily lost or reassigned without traceability. DevTrack solves this by unifying project workspaces, sequential issue tracking, Kanban status transitions, threaded discussions, and live analytics in a single role-aware web application.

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

## Screenshots

Add screenshots from your deployed or local instance here before final submission:

- `Dashboard (Light & Dark Mode)` — *Add screenshot after deployment*
- `Projects & Member Management` — *Add screenshot after deployment*
- `Kanban Board` — *Add screenshot after deployment*
- `Task Details, Comments & Activity Timeline` — *Add screenshot after deployment*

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

## Application Architecture

DevTrack uses a decoupled client–server architecture:
- **Client (`client/`):** React SPA communicating over HTTPS/REST using Axios with Bearer JWT headers and automatic `401` session handling.
- **Server (`server/`):** Express REST API structured around MVC layers (`routes` → `validators` / `middleware` → `controllers` → `services` → `models`) with centralized error handling (`AppError`, `asyncHandler`, `errorMiddleware`).
- **Database:** MongoDB Atlas accessed via Mongoose ODM with schema validation, collection references, and `$facet` aggregation pipelines.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/SECURITY.md](docs/SECURITY.md) for full details.

---

## Folder Structure

```text
DevTrack/
├── client/                  # React + Vite SPA (Vercel)
│   ├── e2e/                 # Playwright E2E specs & isolated test backend harness
│   ├── vercel.json          # SPA rewrite rules for React Router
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

---

## MongoDB Schema Overview

All collections use Mongoose `timestamps` (`createdAt`, `updatedAt`) and explicit schema validation:

| Collection | Model | Key Fields & References |
| :--- | :--- | :--- |
| `users` | `User` | `name`, `email` (unique), `password` (`bcryptjs`, `select: false`), `role` (`admin` \| `manager` \| `developer`), `avatar` |
| `projects` | `Project` | `name`, `description`, `key` (unique uppercase), `owner` (`ObjectId -> User`), `members` (`[ObjectId -> User]`), `status` (`active` \| `completed` \| `archived`), `startDate`, `dueDate`, `taskCounter` (`select: false`) |
| `tasks` | `Task` | `title`, `description`, `taskKey` (unique, e.g. `DTRK-101`), `project` (`ObjectId -> Project`), `createdBy` (`ObjectId -> User`), `assignedTo` (`ObjectId -> User`), `type` (`task` \| `bug` \| `feature`), `priority` (`low` \| `medium` \| `high` \| `critical`), `status` (`todo` \| `in_progress` \| `in_review` \| `done`), `dueDate`, `labels`, `stepsToReproduce`, `environment` |
| `comments` | `Comment` | `task` (`ObjectId -> Task`), `author` (`ObjectId -> User`), `content` |
| `activities` | `Activity` | `project` (`ObjectId -> Project`), `task` (`ObjectId -> Task`, optional), `user` (`ObjectId -> User`), `action`, `description` |

---

## API Endpoint Overview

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

## Installation & Setup Instructions

### Prerequisites
- Node.js LTS (v20+ or v22+)
- npm
- MongoDB Atlas cluster (or local MongoDB URI)

### 1. Clone the Repository
```bash
git clone https://github.com/bhavyasrik09/frigga.git
cd frigga/DevTrack
```

### 2. Install Dependencies
```bash
# Backend dependencies
cd server
npm install

# Frontend dependencies
cd ../client
npm install
```

### 3. Environment Variable Instructions

Never commit `.env` files to Git. Copy the provided `.env.example` templates and fill in your values:

**Backend (`DevTrack/server/.env` from `server/.env.example`):**
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/devtrack?retryWrites=true&w=majority&appName=DevTrack
JWT_SECRET=<strong_random_secret_min_32_chars>
JWT_EXPIRES_IN=7d
```

**Frontend (`DevTrack/client/.env` from `client/.env.example`):**
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

### 4. How to Run Backend
```bash
cd DevTrack/server
npm run test:db   # Optional: verify MongoDB Atlas connection
npm run dev       # Development server with nodemon on http://localhost:5000
# or: npm start   # Production Node server
```

### 5. How to Run Frontend
```bash
cd DevTrack/client
npm run dev       # Vite dev server on http://localhost:5173
# or: npm run build
```

---

## Testing Instructions & Actual Results

All automated tests run against isolated `mongodb-memory-server` instances and never touch production MongoDB Atlas or real credentials. See [docs/TESTING.md](docs/TESTING.md) for full details.

### Backend Unit & Integration Tests (Jest + Supertest)
```bash
cd DevTrack/server
npm test
```
**Actual Observed Result:** `4 test suites passed, 14 tests passed, 0 failed` (`25.318 s`):
- `tests/auth.test.js`: 6/6 passed (`6.537 s`)
- `tests/projects.test.js`: 4/4 passed (`5.148 s`)
- `tests/tasks.test.js`: 3/3 passed (`9.969 s`)
- `tests/commentsAndActivity.test.js`: 1/1 passed (`1.654 s`)

### Frontend End-to-End Tests (Playwright + Chromium)
```bash
cd DevTrack/client
npx playwright install chromium   # first time only
npm run test:e2e
```
**Actual Observed Result:** `1 passed (11/11 workflows verified), 0 failed` (`14.1 s` total; spec runtime `7.0 s`) covering registration, login, dashboard loading, project creation, task creation, bug reporting, task assignment, task status update, search/filters, comment submission, and logout.

### Frontend Production Build
```bash
cd DevTrack/client
npm run build
```
**Actual Observed Result:** Built cleanly in `1.52 s` (`dist/index.html`, CSS `57.05 kB`, JS `867.74 kB`, 0 errors).

---

## Code0 Development Experience

> **Note:** Populate each activity below using your **actual** Code0 (`frigga.code0`) VS Code extension sessions before final assessment submission.

### Activity 1 — Express API Route & Controller Refinement
- **Development task:** *[Describe the Express route/controller task worked on with Code0]*
- **How Code0 assisted:** *[Describe what you asked Code0 and what it suggested or generated]*
- **What I independently verified:** *[Describe how you tested or reviewed the suggestion]*
- **Improvements or corrections made:** *[Describe any edits or fixes you applied]*
- **Final outcome:** *[Summarize the verified result]*

### Activity 2 — Mongoose Schemas & Validation Logic
- **Development task:** *[Describe the schema/validation task worked on with Code0]*
- **How Code0 assisted:** *[Describe what you asked Code0 and what it suggested or generated]*
- **What I independently verified:** *[Describe how you tested or reviewed the suggestion]*
- **Improvements or corrections made:** *[Describe any edits or fixes you applied]*
- **Final outcome:** *[Summarize the verified result]*

### Activity 3 — Reusable React UI Components
- **Development task:** *[Describe the React component task worked on with Code0]*
- **How Code0 assisted:** *[Describe what you asked Code0 and what it suggested or generated]*
- **What I independently verified:** *[Describe how you tested or reviewed the suggestion]*
- **Improvements or corrections made:** *[Describe any edits or fixes you applied]*
- **Final outcome:** *[Summarize the verified result]*

### Activity 4 — Debugging Authentication or API Integration
- **Development task:** *[Describe the debugging task worked on with Code0]*
- **How Code0 assisted:** *[Describe what you asked Code0 and what it suggested or generated]*
- **What I independently verified:** *[Describe how you tested or reviewed the suggestion]*
- **Improvements or corrections made:** *[Describe any edits or fixes you applied]*
- **Final outcome:** *[Summarize the verified result]*

### Activity 5 — Generating or Improving Automated Test Cases
- **Development task:** *[Describe the Jest/Supertest or Playwright testing task worked on with Code0]*
- **How Code0 assisted:** *[Describe what you asked Code0 and what it suggested or generated]*
- **What I independently verified:** *[Describe how you tested or reviewed the suggestion]*
- **Improvements or corrections made:** *[Describe any edits or fixes you applied]*
- **Final outcome:** *[Summarize the verified result]*

### Code0 Verification & Outcomes
- **Overall verification summary:** *[Summarize how Code0 outputs were verified via Postman, `npm test`, `npm run test:e2e`, and manual UI review.]*
- **Key lessons & outcomes:** *[Summarize where Code0 accelerated development and where manual engineering review caught edge cases.]*

---

## Known Limitations

1. **Browser-Accessible Token Storage:** JWTs are stored in `localStorage` / `sessionStorage` to support cross-origin Vercel + Render deployment with `Authorization: Bearer` headers; single-origin deployments should migrate to `HttpOnly; Secure; SameSite=Strict` cookies.
2. **Stateless JWT Logout:** Signing out clears the token immediately on the client, but server-side token blocklisting/refresh-token rotation is not yet implemented.
3. **In-Memory Rate Limiting:** `express-rate-limit` uses an in-memory store (suitable for a single Render instance; horizontal scaling requires Redis).
4. **In-App Notifications & Email:** Notifications reflect the live recent activity feed in the Topbar; email verification, forgot-password flows, and WebSocket push notifications are out of scope for this assessment.

---

## Deployment

### MongoDB Atlas
1. Create an **M0** cluster and database user in MongoDB Atlas.
2. Allow Render outbound IPs (or `0.0.0.0/0` with strong credentials) in **Network Access**.

### Backend (Render)
1. Create a **Web Service** pointing to `DevTrack/server`.
2. **Build Command:** `npm install`
3. **Start Command:** `npm start`
4. Set environment variables: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN=7d`, `CLIENT_URL`.

### Frontend (Vercel)
1. Import the repository in Vercel with **Root Directory** set to `DevTrack/client`.
2. **Framework Preset:** `Vite` (`npm run build`, output `dist`).
3. [client/vercel.json](client/vercel.json) handles SPA route rewrites.
4. Set `VITE_API_BASE_URL` to your Render API URL (`https://<service>.onrender.com/api`).

### Deployment Links
- **GitHub Repository:** https://github.com/bhavyasrik09/frigga
- **Frontend (Vercel):** *Add deployed URL once live*
- **Backend (Render):** *Add deployed URL once live*
