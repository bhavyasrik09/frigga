# DevTrack — Screenshot & Demo Capture Checklist

Save captured screenshots inside this folder (`docs/screenshots/`) using the filenames below, then link them in the root `README.md` under **Screenshots**.

## Demo Data Setup (Separate `devtrack_demo` Database)

1. Ensure `MONGODB_URI` is configured in `DevTrack/server/.env`.
2. Run the demo seed script (writes strictly to the isolated `devtrack_demo` database, never touching `devtrack`):
   ```powershell
   cd B:\frigga\DevTrack\server
   npm run seed:demo
   ```
3. Temporarily point `server/.env` `MONGODB_URI` database path to `/devtrack_demo` while capturing screenshots, then switch back when done.
4. Fictional demo accounts created by the seeder (no real personal info):
   - `alex.rivera@devtrack-demo.example` (`admin`)
   - `maya.lin@devtrack-demo.example` (`manager`)
   - `jordan.patel@devtrack-demo.example` (`developer`)
   - `samira.chen@devtrack-demo.example` (`developer`)
   - Default demo password: `DemoUser123!` (or `DEMO_USER_PASSWORD` env override)

---

## Manual Screenshot Checklist

| # | Filename | Route | What to Capture | Captured |
| :- | :--- | :--- | :--- | :-: |
| 1 | `01-login.png` | `/login` | Split SaaS layout, clean white card, email/password fields, light theme. | [ ] |
| 2 | `02-dashboard.png` | `/dashboard` | 5 KPI cards, Status BarChart, Priority PieChart, My Assigned Tasks, Recent Projects, Recent Activity. | [ ] |
| 3 | `03-projects-list.png` | `/projects` | Project cards grid with progress bars, search bar, status filter, and pagination. | [ ] |
| 4 | `04-project-details.png` | `/projects/:id` | Project header, timeline, task summary, project tasks table, and member management panel. | [ ] |
| 5 | `05-tasks-list.png` | `/tasks` | Task table with keys (`DTRK-101`), Type/Priority badges, inline Status dropdown, and multi-filters. | [ ] |
| 6 | `06-kanban-board.png` | `/kanban` | 4 columns (`To Do`, `In Progress`, `In Review`, `Done`) populated with cards and filters. | [ ] |
| 7 | `07-bug-report.png` | `/bug-report` | Dedicated Bug Report form (`type="bug"`) with severity, environment, and reproduction steps. | [ ] |
| 8 | `08-task-details-comments-activity.png` | `/tasks/:id` | Task/Bug details, discussion comments with delete buttons, and Activity Timeline. | [ ] |
| 9 | `09-dark-mode-dashboard.png` *(optional)* | `/dashboard` | Dashboard toggled to Dark Mode to demonstrate theme persistence and contrast. | [ ] |

