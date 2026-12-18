# Code0 Usage

This log records Code0 activities from the session output supplied by the
project owner, plus follow-up checks. Code0-reported results are distinguished
from checks independently rerun in this assistant session.

## Code0 Setup

- Code0 initially reported that GitHub Copilot CLI was missing or unavailable
  on `PATH`.
- The CLI was installed with npm and `copilot --version` returned
  `GitHub Copilot CLI 1.0.128`. The setup instructions included signing in
  before retrying Code0; no credentials or tokens are recorded here.

## Activity 1 – Backend Security and Code Quality Review

- **Task:** Review the task-management controller for input validation, error
  handling, authorization, MongoDB query safety, and maintainability.
- **Review findings:**
  - Task creators and assignees may still modify tasks after being removed
    from the project, while task reads require project access. Decide whether
    project removal revokes access and apply that policy consistently.
  - Update validation is weaker than create validation: label elements are
    not constrained to strings/lengths, and update due dates accept a broader
    range of inputs than the create route.
  - Pagination limits page size but not page number, allowing very large
    MongoDB skips.
  - Task and comment deletion use separate concurrent writes and can leave
    partial results if one operation fails.
  - Activity logging failures are swallowed and logged; decide whether the
    audit trail must be guaranteed, and use a durable strategy if required.
- **Existing safeguards noted:** Authenticated routes, an explicit write-field
  allowlist, project/assignee checks, fixed-field list filters, validation of
  enum and ID filters, and escaped search terms.
- **Maintainability recommendation:** Reuse the shared project-access helper
  rather than duplicating authorization logic in the task controller.
- **Outcome:** Code0 reported review recommendations only. No source files
  were changed and no tests were run for this review. The project-removal
  authorization policy remained a product decision.
- **Attribution:** This activity is documented from the Code0 output supplied
  by the project owner.

## Activity 2 – Authorization and Permission Verification

- **Task:** Trace task access permissions and verify what removed project
  members can do. This was a review-only activity; no files were changed.
- **Issues reproduced in an isolated in-memory API probe:** A removed task
  creator received `403` for reading, but `200` for updating, changing status,
  and deleting their task. A removed assignee received `403` for reading but
  `200` for changing task status. Project-scoped task listing returned `403`;
  a non-member's status change returned `403`.
- **Review conclusion:** Task reads and project-scoped lists enforce current
  project access, but creator and assignee exceptions on task writes do not.
  The recommended policy is to require current project access for
  non-admin task operations while preserving existing owner, manager,
  creator, and assignee permissions for current project participants.
- **Adjacent comment caveat reported by Code0:** Comment authors can delete
  their own comments without a current project-membership check.
- **Tests reported by Code0:** `npm test -- --runTestsByPath
  tests/tasks.test.js` passed (1 suite, 3 tests), and
  `npm test -- --runTestsByPath tests/projects.test.js
  tests/commentsAndActivity.test.js` passed (2 suites, 5 tests). Its
  disposable in-memory probe found the removed creator could read with `403`,
  update with `200`, and delete with `200`; the removed assignee could read
  with `403` and change status with `200`.
- **Independent follow-up checks:** The combined backend run passed 3 suites
  and 8 tests. Additional disposable probes confirmed the removed creator's
  status update also returned `200`, while project-scoped task listing and a
  non-member's status change returned `403`.
- **Outcome:** Policy recommendation only; no implementation or added tests.
- **Attribution:** The review and split test runs are from the supplied Code0
  output; combined tests and additional probes were run in a follow-up
  assistant session.

## Activity 3 – Frontend Code Review, Functional Testing, Bug Fixing and End-to-End Verification

- **Scope:** Frontend review and testing only, following the explicit
  instruction not to change application code. No defects were fixed.
- **Areas reviewed:** React routing and protected routes; login, registration,
  token storage, and API error handling; dashboard; project and task forms and
  pages; Kanban drag-and-drop; bug reporting; comments and activity; search,
  filters, pagination; loading/empty/error states; and responsive layout
  patterns.
- **Findings reported by Code0:**
  - The default E2E run could not reach its test backend because the frontend
    and test server used different API endpoints. Code0 reported that a
    temporary process-level API endpoint override allowed the test to pass.
  - Session hydration clears the stored token after any `/auth/me` failure,
    including transient network/server failures.
  - Project-loading failures in task and bug forms, and activity/notification
    failures, can appear as empty data rather than explicit errors.
  - Kanban and task/project selectors load a maximum of 50 records.
  - Browser-readable token storage carries an XSS exposure risk.
  - The production bundle exceeded Vite's 500 kB advisory threshold.
- **Code0-reported tests and checks:** The build passed with a roughly 868 kB
  minified JavaScript chunk warning. The default Playwright run failed at
  registration due to the API endpoint mismatch; a rerun with a temporary
  endpoint override passed (1 test). A separate isolated browser check moved
  a task from To Do to In Progress and confirmed the status persisted after
  reload. No source files were modified.
- **Independent follow-up checks:** `npm run build` passed with an 867.88 kB
  JavaScript chunk warning. `npm run test:e2e` passed 1 Chromium test (17.5 s)
  in this session without source changes. The test covered registration,
  login/logout and protected-route behavior, dashboard, project creation and
  membership, task creation/assignment, bug reporting, status update, search,
  comments, and activity display. The successful run did not exercise
  Kanban drag-and-drop.
- **Additional code-review findings:** A task-status failure on the project
  details page replaces the page with a project-load error; task activity
  loading errors appear as an empty timeline; and Kanban cards remain
  draggable even when the user may not change their status.
- **Coverage limitations:** No frontend unit-test script or unit-test files
  were present. Existing E2E coverage does not exercise project/task editing
  or deletion, actual type/status filter changes, pagination, or a mobile
  viewport. Findings were not fixed or given dedicated defect tests.
- **Outcome:** Review and verification only. No application source files or
  tests were modified; no commit or push was made.
- **How Code0 assisted:** Per the supplied session transcript, Code0 inspected
  the frontend architecture and flows, reviewed the test/API configuration,
  ran the build and E2E test, used a temporary runtime endpoint override to
  run E2E, and performed a separate Kanban persistence check. Its output
  included findings and verification results; it did not implement fixes.
