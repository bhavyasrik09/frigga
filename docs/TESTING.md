# DevTrack — Automated Testing & End-to-End Report

**Scope:** Backend API Testing (Jest + Supertest) & Frontend End-to-End Testing (Playwright)  
**Test Database Strategy:** Ephemeral, isolated `mongodb-memory-server` instances (never connects to MongoDB Atlas or uses production credentials).

---

## 1. Test Environment Isolation

| Layer | Production / Dev | Automated Test Environment |
| :--- | :--- | :--- |
| **Database** | MongoDB Atlas (`MONGODB_URI`) | Isolated `mongodb-memory-server` (`NODE_ENV=test`) |
| **Backend URL** | `http://localhost:5000` | Supertest in-process (`server/tests`) or `http://127.0.0.1:5055` (`client/e2e/testBackendServer.cjs`) |
| **Frontend URL** | `http://localhost:5173` | `http://127.0.0.1:5174` (`vite --mode test` via `client/.env.test`) |
| **JWT Secret** | Random secret in `server/.env` | Test-only dummy secret in `envSetup.js` / `testBackendServer.cjs` |
| **Rate Limiter** | Active (`20` auth / `300` API per 15m) | Skipped automatically when `NODE_ENV=test` unless `ENABLE_TEST_RATE_LIMIT=true` |

---

## 2. Backend Testing (Jest + Supertest)

### Setup & Configuration
- **Config:** [server/jest.config.js](file:///B:/frigga/DevTrack/server/jest.config.js)
- **Env Setup:** [server/tests/envSetup.js](file:///B:/frigga/DevTrack/server/tests/envSetup.js)
- **DB Lifecycle:** [server/tests/dbSetup.js](file:///B:/frigga/DevTrack/server/tests/dbSetup.js) starts `MongoMemoryServer`, passes `runtimeAdapters: { os }` for Mongoose 9 / Node VM compatibility, clears all collections after every test (`afterEach`), and drops/stops the server on completion (`afterAll`).
- **Helpers:** [server/tests/testHelpers.js](file:///B:/frigga/DevTrack/server/tests/testHelpers.js)

### How to Run
```powershell
cd B:\frigga\DevTrack\server
npm test
```

### Backend Test Coverage & Observed Results
**Command:** `npm test` (`jest --runInBand`)  
**Result:** **4 test suites passed, 14 tests passed, 0 failed** (`23.457 s`)

| Suite | Covered Requirements | Result |
| :--- | :--- | :--- |
| [auth.test.js](file:///B:/frigga/DevTrack/server/tests/auth.test.js) | (1) User registration (`201`, password excluded), (2) Valid login (`200`), (3) Invalid login (`401`), (4) Duplicate email (`409`), (5) Protected route `/api/auth/me` (`401` on missing/invalid/expired JWT, `200` on valid JWT), (16a) Invalid auth payloads (`400`) | **6 / 6 Passed** (`7.12 s`) |
| [projects.test.js](file:///B:/frigga/DevTrack/server/tests/projects.test.js) | (6) Project creation + key normalization + duplicate key (`409`), (7) List, search, status filter, pagination, single fetch, (8–9) Owner update/delete + (15) Non-owner/outsider `403`, (16b) Invalid payload & invalid MongoId (`400`) | **4 / 4 Passed** |
| [tasks.test.js](file:///B:/frigga/DevTrack/server/tests/tasks.test.js) | (10 & 13) Task creation & bug reporting (`stepsToReproduce`, `environment`, sequential keys `DEV-101`/`DEV-102`) + non-member assignment `400`, (11 & 15) Status transitions (`200` assignee, `403` outsider/non-creator `PUT`), (12 & 16c) Multi-filter query & validation (`400`) | **3 / 3 Passed** (`7.493 s`) |
| [commentsAndActivity.test.js](file:///B:/frigga/DevTrack/server/tests/commentsAndActivity.test.js) | (14 & 15) Comment creation (`201`), empty comment (`400`), outsider block (`403`), owner/manager moderation (`200`), automatic `Activity` logging (`task_created`, `comment_added`), and isolated `/api/dashboard/stats` counts | **1 / 1 Passed** (`1.896 s`) |

---

## 3. Frontend End-to-End Testing Report (Playwright)

### Setup & Configuration
- **Config:** [client/playwright.config.js](file:///B:/frigga/DevTrack/client/playwright.config.js)
- **Isolated Backend Harness:** [client/e2e/testBackendServer.cjs](file:///B:/frigga/DevTrack/client/e2e/testBackendServer.cjs)
- **Test Environment:** [client/.env.test](file:///B:/frigga/DevTrack/client/.env.test) (`VITE_API_BASE_URL=http://127.0.0.1:5055/api`)
- **E2E Suite:** [client/e2e/devtrack.spec.js](file:///B:/frigga/DevTrack/client/e2e/devtrack.spec.js)

### How to Run
```powershell
cd B:\frigga\DevTrack\client
npm run test:e2e
```

### End-to-End Workflow Matrix & Observed Results
**Command:** `npm run test:e2e` (`playwright test` on Chromium)  
**Result:** **1 passed (11/11 workflows verified), 0 failed** (`13.2 s` total; spec runtime `6.4 s`)

| # | Workflow | Verification Steps Executed in Chromium | Status |
| :- | :--- | :--- | :--- |
| 1 | **Registration** | Registered `E2E Developer` and `E2E Lead` via `/register` with client validation and redirect to `/dashboard`. | Passed |
| 2 | **Login** | Signed out to `/login`, authenticated `E2E Lead`, and verified redirect to `/dashboard`. | Passed |
| 3 | **Dashboard Loading** | Verified all 5 statistics cards (`Total Projects`, `Total Tasks`, `Completed Tasks`, `Open Bugs`, `Critical Issues`) render. | Passed |
| 4 | **Project Creation** | Created `Playwright E2E Project` (`E2EP`) via modal, opened Project Details, and added `E2E Developer` as a project member. | Passed |
| 5 | **Task Creation** | Created `Implement E2E task workflow` (`E2EP-101`) inside `E2EP` via `TaskFormModal`. | Passed |
| 6 | **Bug Reporting** | Submitted `Login spinner alignment glitch` (`E2EP-102`) on `/bug-report` with `type="bug"`, `critical` priority, environment, and reproduction steps. | Passed |
| 7 | **Task Assignment** | Assigned `E2E Developer` during task & bug creation and verified membership-gated dropdown options. | Passed |
| 8 | **Task Status Update** | Transitioned `E2EP-102` status from `To Do` to `In Progress` on Task Details and confirmed badge update. | Passed |
| 9 | **Search & Filters** | Searched `E2EP-102` on `/tasks`, confirmed `E2EP-101` filtered out, and restored list via `Clear all filters`. | Passed |
| 10 | **Comment Submission** | Posted comment on `E2EP-101` and verified both comment rendering and automatic `Commented on E2EP-101` entry in Activity Timeline. | Passed |
| 11 | **Logout & Route Guard** | Clicked `Sign Out`, confirmed redirect to `/login`, and verified direct navigation to `/dashboard` redirects back to `/login`. | Passed |

### Issues Found & Resolved During Test Setup
1. **Mongoose 9 + Jest VM Context (`Missing required sub-document 'driver'`):** Inside Jest's VM context, `mongodb` driver's default dynamic `import('os')` failed without `--experimental-vm-modules`, causing `makeClientMetadata` to fall back to `{}`. Fixed cleanly in `server/tests/dbSetup.js` and `client/e2e/testBackendServer.cjs` by passing `runtimeAdapters: { os }` to `mongoose.connect()`.
2. **E2E Binary Path Reuse:** Configured `MONGOMS_DOWNLOAD_DIR` in `client/e2e/testBackendServer.cjs` to point to `server/node_modules/.cache/mongodb-memory-server` so E2E runs reuse the cached MongoDB binary without re-downloading.
3. **Strict Playwright Locator Scoping:** Disambiguated form inputs (`/^Password/i` vs `"Show password"` toggle), modal buttons (`getByRole('dialog')`), and sidebar navigation links (`getByLabel('Sidebar navigation')`) in `client/e2e/devtrack.spec.js`.

