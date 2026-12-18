# DevTrack — Deployment Guide (MongoDB Atlas, Render, Vercel)

This guide explains how to deploy DevTrack to production without committing secrets or hardcoding `localhost` URLs.

---

## 1. Database Setup — MongoDB Atlas

1. Log in to **MongoDB Atlas** and open your cluster (`Cluster0`).
2. Under **Security → Database Access**, confirm your database user has `readWrite` permissions on the `devtrack` database.
3. Under **Security → Network Access**, add `0.0.0.0/0` (or Render's published outbound IPs) so Render can connect to Atlas.
4. Copy your SRV connection string:
   ```text
   mongodb+srv://<username>:<password>@<cluster-url>/devtrack?retryWrites=true&w=majority
   ```

---

## 2. Backend Deployment — Render (`DevTrack/server`)

### Configuration Summary
- **Root Directory:** `server`
- **Build Command:** `npm install`
- **Start Command:** `npm start` (executes `node server.js`)
- **Health Check Path:** `/api/health`
- **Blueprint:** [render.yaml](file:///B:/frigga/DevTrack/render.yaml) is included at the repo root if you deploy via Render Blueprint.

### Step-by-Step Procedure
1. Push your latest code to GitHub (`https://github.com/bhavyasrik09/frigga`).
2. In **Render**, click **New → Web Service** and connect your GitHub repository.
3. Set **Root Directory** to `server` (or `DevTrack/server` if connecting the parent folder; this repository's root is `DevTrack/`).
4. Set **Build Command** to `npm install` and **Start Command** to `npm start`.
5. Add these **Environment Variables** in Render:
   | Key | Value |
   | :--- | :--- |
   | `NODE_ENV` | `production` |
   | `MONGODB_URI` | Your MongoDB Atlas connection string (`/devtrack`) |
   | `JWT_SECRET` | Strong random secret (at least 32 characters) |
   | `JWT_EXPIRES_IN` | `7d` |
   | `CLIENT_URL` | Your deployed Vercel URL (e.g., `https://devtrack.vercel.app`) — no trailing slash needed (normalized automatically) |
6. Deploy and verify `https://<your-render-service>.onrender.com/api/health` returns `HTTP 200` with `"database": "connected"` and `"environment": "production"`.

---

## 3. Frontend Deployment — Vercel (`DevTrack/client`)

### Configuration Summary
- **Root Directory:** `client`
- **Framework Preset:** `Vite`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **SPA Fallback:** [client/vercel.json](file:///B:/frigga/DevTrack/client/vercel.json) rewrites all routes (`/(.*)`) to `/index.html` so React Router paths (`/dashboard`, `/projects/:id`, `/tasks/:id`, `/kanban`) reload cleanly.
- **No Hardcoded Localhost:** [client/src/services/api.js](file:///B:/frigga/DevTrack/client/src/services/api.js) reads `VITE_API_BASE_URL` in production builds without falling back to `localhost`.

### Step-by-Step Procedure
1. In **Vercel**, click **Add New → Project** and import `bhavyasrik09/frigga`.
2. Set **Root Directory** to `client`.
3. Confirm **Framework Preset** is **Vite**, **Build Command** is `npm run build`, and **Output Directory** is `dist`.
4. Under **Environment Variables**, add:
   | Key | Value |
   | :--- | :--- |
   | `VITE_API_BASE_URL` | `https://<your-render-service>.onrender.com/api` |
5. Click **Deploy**.
6. Copy the generated Vercel URL (e.g., `https://devtrack-xxx.vercel.app`), update `CLIENT_URL` in Render to match that exact origin, and redeploy/restart Render if needed.

---

## 4. Post-Deployment Verification Checklist

1. **Backend Health:** `GET https://<render-url>/api/health` → `200 OK` (`database: "connected"`).
2. **SPA Routing:** Open `/login`, `/register`, and `/dashboard` directly in the browser and refresh the page (confirm no Vercel `404`).
3. **Authentication & CORS:** Register a new account and log in on the Vercel URL; confirm no CORS errors in Browser DevTools Network/Console.
4. **Core CRUD:** Create a project, create a task, report a bug, drag a card on `/kanban`, post a comment, and reload to verify MongoDB Atlas persistence.
5. **Responsive Layout:** Test desktop (`1280px+`) and mobile (`375px`) viewports in Browser DevTools.

