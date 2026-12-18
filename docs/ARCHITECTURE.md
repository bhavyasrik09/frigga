# DevTrack — System Architecture & Implementation Plan

**Project:** DevTrack – Developer Issue & Project Tracker  
**Assessment:** Frigga Cloud Labs – Software Developer Internship  
**Stack:** MERN (MongoDB Atlas, Express.js, React 18 + Vite, Node.js) + Tailwind CSS (JavaScript)

---

## 1. High-Level Architecture

DevTrack follows a decoupled client–server architecture:

- **Frontend (`client/`):** A Single Page Application (SPA) built with React 18, Vite, JavaScript, Tailwind CSS, React Router DOM, Axios, Lucide React, and Recharts. Deployed on **Vercel**.
- **Backend (`server/`):** A stateless REST API built with Node.js and Express.js using an **MVC-inspired layered structure** (`routes` → `validators` / `middleware` → `controllers` → `services` → `models`). Uses JWT authentication (`Bearer` token) and `bcryptjs` for password hashing. Deployed on **Render**.
- **Database:** Cloud-hosted **MongoDB Atlas** accessed through **Mongoose** ODM with schema validation and collection references (`ObjectId`).

```mermaid
flowchart LR
    Browser["React + Vite SPA (Vercel)"] -->|HTTPS REST + JWT| API["Node.js + Express API (Render)"]
    API -->|Mongoose ODM| DB["MongoDB Atlas"]
```

---

## 2. Folder Structure

```text
DevTrack/
├── client/
│   └── src/
│       ├── assets/        # Static images, logos, and global CSS
│       ├── components/    # Reusable UI components (modals, badges, cards, forms, charts)
│       ├── context/       # React Context providers (AuthContext, ThemeContext)
│       ├── hooks/         # Custom hooks (useAuth, useDebounce, useFetch)
│       ├── layouts/       # Page shells (AppLayout with sidebar/navbar, AuthLayout)
│       ├── pages/         # Route-level views (Dashboard, Projects, Tasks, Login, etc.)
│       ├── services/      # Axios instance, interceptors, and API service modules
│       └── utils/         # Formatters, status/priority constants, validation helpers
├── server/
│   ├── config/            # MongoDB connection, environment validation, CORS options
│   ├── controllers/       # HTTP request/response orchestration per resource
│   ├── middleware/        # JWT auth guard, role authorization, error & 404 handlers
│   ├── models/            # Mongoose schemas (User, Project, Task, Comment, Activity)
│   ├── routes/            # Express route definitions mounted under /api/*
│   ├── services/          # Reusable business logic (e.g., activity logging, stats queries)
│   ├── utils/             # Custom AppError class, asyncHandler, JWT & response helpers
│   └── validators/        # express-validator rules per route group
└── docs/
    └── ARCHITECTURE.md    # System architecture and feature scope specification
```

---

## 3. Application Modules

| Module | Responsibility |
| :--- | :--- |
| **Authentication & Profile** | User registration, login, password hashing, JWT issuance, current-user retrieval (`/me`), logout (client token clear + optional session state), and profile updates. |
| **User & Team Directory** | Listing active developers/members for project membership and task assignment, plus admin role/status management. |
| **Dashboard & Overview** | Aggregated KPI cards (open tasks, bugs, overdue items, project count), recent activity feed, and status/priority breakdown charts. |
| **Project Management** | Creating, viewing, updating, archiving/deleting projects; managing project keys (e.g., `DEV`), owners, and team members. |
| **Task & Issue Tracking** | Full CRUD for tasks and bug reports (`type`: `task` \| `bug` \| `feature`), priority (`low`, `medium`, `high`, `critical`), status (`todo`, `in_progress`, `in_review`, `done`), assignee, reporter, due date, and labels. |
| **Search & Filtering** | Querying tasks and projects by keyword, status, priority, type, assignee, and project with sorting (and pagination in Phase 2/extra scope). |
| **Comments** | Threaded discussion on tasks/issues with author attribution, edit/delete ownership checks, and timestamps. |
| **Activity History** | Automatic audit trail capturing key events (project created, task created, status changed, assignee updated, comment added) scoped to project and task. |

---

## 4. MongoDB Collections & Schema Plan

All collections use Mongoose timestamps (`createdAt`, `updatedAt`) and explicit schema validation.

### 4.1 `users` (`User`)
| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `name` | `String` | Required, trimmed, 2–80 chars |
| `email` | `String` | Required, unique, lowercase, valid email |
| `password` | `String` | Required, min 6 chars, hashed via `bcryptjs`, `select: false` |
| `role` | `String` | Enum: `['admin', 'lead', 'developer']`, default `'developer'` |
| `jobTitle` | `String` | Optional (e.g., `"Backend Developer"`) |
| `avatarColor` | `String` | Optional hex/Tailwind token for initials avatar |
| `isActive` | `Boolean` | Default `true` |

### 4.2 `projects` (`Project`)
| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `name` | `String` | Required, trimmed, 2–100 chars |
| `key` | `String` | Required, uppercase, unique, 2–10 chars (e.g., `DTRK`) |
| `description` | `String` | Optional, max 1000 chars |
| `status` | `String` | Enum: `['active', 'on_hold', 'completed', 'archived']`, default `'active'` |
| `owner` | `ObjectId` | Ref `User`, required |
| `members` | `[ObjectId]` | Array of refs to `User` |

### 4.3 `tasks` (`Task`)
| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `issueKey` | `String` | Unique readable ID generated from project key (e.g., `DTRK-12`) |
| `title` | `String` | Required, trimmed, 3–160 chars |
| `description` | `String` | Optional, max 5000 chars |
| `type` | `String` | Enum: `['task', 'bug', 'feature']`, default `'task'` |
| `status` | `String` | Enum: `['todo', 'in_progress', 'in_review', 'done']`, default `'todo'` |
| `priority` | `String` | Enum: `['low', 'medium', 'high', 'critical']`, default `'medium'` |
| `project` | `ObjectId` | Ref `Project`, required, indexed |
| `assignee` | `ObjectId` | Ref `User`, nullable |
| `reporter` | `ObjectId` | Ref `User`, required |
| `dueDate` | `Date` | Optional |
| `tags` | `[String]` | Optional normalized string labels |
| `environment` | `String` | Optional bug metadata (e.g., browser/OS/API env) |
| `stepsToReproduce` | `String` | Optional bug-reporting detail |

### 4.4 `comments` (`Comment`)
| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `task` | `ObjectId` | Ref `Task`, required, indexed |
| `author` | `ObjectId` | Ref `User`, required |
| `body` | `String` | Required, trimmed, 1–2000 chars |
| `isEdited` | `Boolean` | Default `false` |

### 4.5 `activities` (`Activity`)
| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `project` | `ObjectId` | Ref `Project`, required, indexed |
| `task` | `ObjectId` | Ref `Task`, optional (nullable for project-level actions) |
| `actor` | `ObjectId` | Ref `User`, required |
| `action` | `String` | Enum (e.g., `project_created`, `task_created`, `status_changed`, `priority_changed`, `assigned`, `comment_added`, `task_deleted`) |
| `summary` | `String` | Human-readable event message |
| `metadata` | `Mixed` | Optional `{ field, from, to }` snapshot |

### Collection Relationships

```mermaid
erDiagram
    USER ||--o{ PROJECT : owns
    USER }o--o{ PROJECT : "member of"
    PROJECT ||--o{ TASK : contains
    USER ||--o{ TASK : reports
    USER ||--o{ TASK : "assigned to"
    TASK ||--o{ COMMENT : has
    USER ||--o{ COMMENT : writes
    PROJECT ||--o{ ACTIVITY : logs
    TASK ||--o{ ACTIVITY : tracks
    USER ||--o{ ACTIVITY : triggers
```

---

## 5. REST API Endpoint Plan

Base prefix: `/api/v1` (or `/api` — standardized under `/api`). All protected routes require `Authorization: Bearer <token>`.

### Health & Auth
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server & database connectivity check |
| `POST` | `/api/auth/register` | Public | Register user, hash password, return user + JWT |
| `POST` | `/api/auth/login` | Public | Authenticate credentials, return user + JWT |
| `GET` | `/api/auth/me` | Authenticated | Get currently logged-in user profile |
| `POST` | `/api/auth/logout` | Authenticated | Acknowledge client logout (stateless JWT) |

### Users
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users` | Authenticated | List active team members (for assignment & project teams) |
| `PATCH` | `/api/users/me` | Authenticated | Update own name or job title |
| `PATCH` | `/api/users/:id/role` | `admin` | Update a user's role or active status |

### Dashboard
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/dashboard/summary` | Authenticated | Counts by status, priority, type, overdue tasks, project stats, recent activities |

### Projects
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/projects` | Authenticated | List accessible projects (supports `search`, `status`) |
| `POST` | `/api/projects` | `admin`, `lead` | Create a new project & log activity |
| `GET` | `/api/projects/:id` | Project member / `admin` | Get single project details + summary counts |
| `PUT` | `/api/projects/:id` | Project owner / `admin` | Update project metadata or members |
| `DELETE` | `/api/projects/:id` | Project owner / `admin` | Delete (or archive) project and cascade cleanup |

### Tasks & Issues
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/tasks` | Authenticated | Filterable list (`project`, `status`, `priority`, `type`, `assignee`, `search`, `sort`, `page`, `limit`) |
| `POST` | `/api/tasks` | Project member / `admin` | Create task or bug report & log activity |
| `GET` | `/api/tasks/:id` | Project member / `admin` | Get full task details |
| `PUT` | `/api/tasks/:id` | Project member / `admin` | Update task fields (title, description, priority, status, assignee, dueDate) & log diffs |
| `PATCH` | `/api/tasks/:id/status` | Project member / `admin` | Quick status transition (used by list actions & Kanban board) |
| `DELETE` | `/api/tasks/:id` | Reporter / Project owner / `admin` | Delete task, its comments, and log activity |

### Comments & Activity
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/tasks/:taskId/comments` | Project member / `admin` | List comments on a task (chronological) |
| `POST` | `/api/tasks/:taskId/comments` | Project member / `admin` | Add comment to a task & log `comment_added` |
| `PUT` | `/api/comments/:id` | Comment author | Edit own comment |
| `DELETE` | `/api/comments/:id` | Comment author / `admin` | Delete comment |
| `GET` | `/api/activities` | Authenticated | Recent activity feed (filterable by `project`, `task`, `limit`) |

---

## 6. User Roles & Permissions

DevTrack uses three clear roles suitable for a real-world engineering workflow:

| Capability | `admin` | `lead` | `developer` |
| :--- | :---: | :---: | :---: |
| Register / Login / Update own profile | Yes | Yes | Yes |
| View dashboard & assigned/accessible projects | Yes (All) | Yes (Member/Owned) | Yes (Member/Owned) |
| Create projects | Yes | Yes | No |
| Edit / Delete projects & manage members | Yes (All) | Yes (Owned only) | No |
| Create tasks & report bugs in member projects | Yes | Yes | Yes |
| Update task status, priority, assignee | Yes | Yes | Yes (Within member projects) |
| Delete tasks | Yes | Yes (In owned projects / own reports) | Own reported tasks only |
| Add comments & edit/delete own comments | Yes | Yes | Yes |
| Manage user roles / deactivate accounts | Yes | No | No |

> **Note:** On self-registration, users default to `developer` (with optional team demo seeding or role assignment via `admin` so internship evaluators can test all roles safely without privilege escalation during signup).

---

## 7. Frontend Routing Plan (`react-router-dom`)

| Path | Layout | Guard | Page Component | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `/login` | `AuthLayout` | `PublicOnlyRoute` | `LoginPage` | Sign in with email & password |
| `/register` | `AuthLayout` | `PublicOnlyRoute` | `RegisterPage` | Create a new developer account |
| `/` | — | — | Redirect | Redirects to `/dashboard` (if authed) or `/login` |
| `/dashboard` | `AppLayout` | `ProtectedRoute` | `DashboardPage` | KPI cards, charts, my tasks, recent activity |
| `/projects` | `AppLayout` | `ProtectedRoute` | `ProjectsPage` | Searchable project list & create project modal |
| `/projects/:id` | `AppLayout` | `ProtectedRoute` | `ProjectDetailPage` | Project tasks, bug reports, board/list toggle, activity |
| `/tasks` | `AppLayout` | `ProtectedRoute` | `TasksPage` | Global cross-project issue tracker with search & filters |
| `/tasks/:id` | `AppLayout` | `ProtectedRoute` | `TaskDetailPage` | Full issue details, status/priority/assignee controls, comments, task activity |
| `/activity` | `AppLayout` | `ProtectedRoute` | `ActivityPage` | Chronological workspace audit log |
| `/profile` | `AppLayout` | `ProtectedRoute` | `ProfilePage` | Account details, role badge, profile settings |
| `*` | `AppLayout` / Minimal | Public | `NotFoundPage` | Clean 404 page with navigation back to dashboard |

---

## 8. Error Handling Strategy

### Backend Error Handling
1. **Standardized Response Envelope:**
   - Success: `{ "success": true, "message": "...", "data": ... }`
   - Error: `{ "success": false, "message": "...", "errors": [...] }` (with `stack` included **only** when `NODE_ENV === 'development'`).
2. **Custom `AppError` & `asyncHandler`:**
   - Controllers wrap async logic in `asyncHandler` so rejected promises pass directly to Express's central error middleware (`next(err)`).
   - Operational errors throw `new AppError(message, statusCode)`.
3. **Validation & Mongoose Normalization:**
   - `express-validator` middleware checks request bodies/params/queries and returns `400 Bad Request` with field-level `{ field, message }` items before reaching controllers.
   - Central error middleware normalizes:
     - Mongoose `CastError` (invalid `ObjectId`) → `400 Bad Request`
     - Mongoose `ValidationError` → `400 Bad Request`
     - MongoDB duplicate key (`code === 11000`, e.g., duplicate email or project key) → `409 Conflict`
     - JWT `JsonWebTokenError` / `TokenExpiredError` → `401 Unauthorized`
4. **404 Fallback:** Unmatched `/api/*` routes hit a `notFound` middleware returning `404 Not Found`.

### Frontend Error Handling
1. **Axios Interceptor:**
   - Automatically attaches `Authorization: Bearer <token>` on outgoing requests.
   - Inspects error responses: on `401 Unauthorized` (expired/invalid token), clears stored auth state and redirects to `/login`.
   - Extracts human-readable `message` and `errors` into a normalized error object.
2. **UI Feedback Layers:**
   - **Form-level / inline validation:** Field messages displayed under inputs on submit or server `400` validation errors.
   - **Page-level states:** Explicit loading skeletons, empty states, and retryable error banners for data fetches.
   - **Action feedback:** Lightweight toast/alert banners for create/update/delete confirmations and failures.

---

## 9. Environment Variable Requirements

Secrets are never committed to Git (`.env` is listed in `.gitignore`). Only `.env.example` templates are tracked.

### Backend (`server/.env`)
| Variable | Required | Example / Description |
| :--- | :---: | :--- |
| `PORT` | Yes | `5000` |
| `NODE_ENV` | Yes | `development` or `production` |
| `MONGODB_URI` | Yes | MongoDB Atlas connection string (`mongodb+srv://...`) |
| `JWT_SECRET` | Yes | Strong random signing secret (min 32 chars) |
| `JWT_EXPIRES_IN` | Yes | `7d` |
| `CLIENT_URL` | Yes | Frontend origin for CORS (e.g., `http://localhost:5173` or Vercel URL) |

### Frontend (`client/.env`)
| Variable | Required | Example / Description |
| :--- | :---: | :--- |
| `VITE_API_BASE_URL` | Yes | Backend API base URL (e.g., `http://localhost:5000/api` or Render URL) |

---

## 10. Feature Scope & Delivery Roadmap (Step 1.2)

### Core Features — Mandatory
- [ ] **Authentication:** Register, Login, Logout (JWT + protected routes)
- [ ] **Dashboard:** Statistics and overview (open/done counts, bugs, recent activity)
- [ ] **Project management:** CRUD + team members
- [ ] **Task management:** CRUD
- [ ] **Bug/issue reporting:** Dedicated `bug` type with environment & reproduction steps
- [ ] **Task assignment:** Assign/reassign tasks to project members
- [ ] **Priority management:** `low`, `medium`, `high`, `critical`
- [ ] **Status management:** `todo`, `in_progress`, `in_review`, `done`
- [ ] **Search and filtering:** Keyword search + filter by project, status, priority, type, assignee
- [ ] **Comments:** Task discussion threads
- [ ] **Activity history:** Automated audit trail on project & task mutations
- [ ] **Responsive design:** Mobile, tablet, and desktop layouts with Tailwind CSS
- [ ] **Validation and error handling:** Client + server (`express-validator`, Mongoose, centralized error middleware)

### Extra Features — After Core Completion
- [ ] **Kanban board with drag and drop** (status column transitions)
- [ ] **Charts and analytics** (Recharts breakdowns by status, priority, and workload)
- [ ] **Dark mode** (Tailwind class-based theme toggle)
- [ ] **Pagination** (server-driven page/limit controls on tasks & activity lists)
- [ ] **Notifications** (in-app notifications for task assignments and comments)

