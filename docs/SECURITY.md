# DevTrack — Security & Validation Audit

**Scope:** Backend (`server/`) and Frontend (`client/`)  
**Status:** Audited & Hardened (Phase 10, Step 10.1)

---

## 1. Audited Security & Validation Controls

| # | Area | Implementation | Status |
| :- | :--- | :--- | :--- |
| 1 | **Authentication Middleware** | `protect` (`server/middleware/authMiddleware.js`) enforces `Authorization: Bearer <token>`, verifies JWT signature & expiry, validates `mongoose.isValidObjectId(decoded.id)`, and confirms the user still exists in MongoDB. | Verified |
| 2 | **Role-Based Authorization** | `authorize(...roles)` (`server/middleware/roleMiddleware.js`) plus resource-level authorization via `hasProjectAccess` and `isProjectManagerOrAdmin` (`server/utils/projectAccess.js`). Self-registration always defaults to `developer` (role field ignored from request body). | Verified |
| 3 | **Password Hashing** | `bcryptjs` with `salt` cost `12` in `User` `pre('save')` hook (`server/models/User.js`) and constant-time `comparePassword` check on login. | Verified |
| 4 | **JWT Handling** | `server/utils/jwt.js` signs and verifies tokens with explicit `HS256` algorithm (`algorithms: ['HS256']`) to prevent algorithm confusion. Requires `JWT_SECRET` from environment config (no hardcoded fallback secret). | Verified |
| 5 | **MongoDB Injection Prevention** | `sanitizeMiddleware` (`server/middleware/sanitizeMiddleware.js`) recursively strips keys starting with `$` or containing `.` from `req.body`, `req.query`, and `req.params` before routes execute. Search queries escape RegExp metacharacters. | Verified |
| 6 | **Input Validation & Sanitization** | `express-validator` schemas (`authValidator.js`, `projectValidator.js`, `taskValidator.js`, `commentValidator.js`, `userRoutes.js`) plus `validateRequest` middleware and Mongoose schema constraints (`enum`, `minlength`, `maxlength`, regex). JSON payloads capped at `100kb`. | Verified |
| 7 | **CORS Configuration** | `server/config/corsOptions.js` validates `Origin` against the `CLIENT_URL` allowlist (`http://localhost:5173` in dev, Vercel domain in production). Disallowed origins receive `403`. | Verified |
| 8 | **Auth Rate Limiting** | `express-rate-limit` (`server/middleware/rateLimitMiddleware.js`): `authRateLimiter` caps `/api/auth/login` and `/api/auth/register` at `20` requests per 15 minutes per IP; `apiRateLimiter` caps `/api` at `300` requests per 15 minutes. `app.set('trust proxy', 1)` enabled for proxy IP resolution. | Verified |
| 9 | **Helmet Configuration** | `helmet()` applied globally in `server/app.js` alongside `app.disable('x-powered-by')` to set defensive HTTP security headers. | Verified |
| 10 | **Sensitive Data Exposure** | `User.password` uses `select: false` and `toJSON`/`toObject` transform removal. `Project.taskCounter` uses `select: false`. All `.populate()` calls explicitly select `'name email role avatar'`. Generic `"Invalid email or password."` error prevents login email enumeration. | Verified |
| 11 | **Project Ownership & Membership** | Non-admin users can only view/create/modify inside projects where they are `owner` or in `members`. Task `assignedTo` rejects non-members (`400`). Project updates/deletes/member changes require `owner` or `admin` (`403`), and owner removal is blocked (`400`). | Verified |
| 12 | **Error Handling** | Centralized `AppError`, `asyncHandler`, `notFoundMiddleware`, and `errorMiddleware`. Production mode (`NODE_ENV=production`) omits stack traces and masks internal `500` error messages. | Verified |
| 13 | **Environment Variables** | `.env` files are excluded via `.gitignore`. `.env.example` contains placeholder values only. Missing `MONGODB_URI` aborts startup; missing `JWT_SECRET` throws `500`. | Verified |
| 14 | **Unauthorized Resource Access** | Unauthenticated requests return `401`; unauthorized cross-project or cross-user project/task/comment/activity requests return `403`. | Verified |

---

## 2. Issues Identified & Fixed During Audit

1. **Added NoSQL Key Sanitization:** Introduced `sanitizeMiddleware.js` to strip `$` and `.` keys across `req.body`, `req.query`, and `req.params` (compatible with Express 5 read-only getters).
2. **Added Rate Limiting:** Installed `express-rate-limit` and applied `authRateLimiter` (20 req/15m) on `/api/auth/login` and `/api/auth/register` plus `apiRateLimiter` (300 req/15m) on `/api`.
3. **Hardened JWT Verification:** Restricted `jwt.verify` in `utils/jwt.js` to `algorithms: ['HS256']` and added `mongoose.isValidObjectId(decoded.id)` validation in `authMiddleware.js`.
4. **Tightened Payload & Header Hardening:** Reduced JSON/URL-encoded body limit to `100kb`, disabled `x-powered-by`, enabled `trust proxy`, and masked unexpected `500` messages in production inside `errorMiddleware.js`.
5. **Validated `/api/users` Query & Hid Internal Counter:** Added length validation to `GET /api/users?search=...` and marked `Project.taskCounter` `select: false`.

---

## 3. Remaining Limitations & Production Recommendations

1. **Browser-Accessible Token Storage:** The React SPA stores JWTs in `localStorage` or `sessionStorage` to support cross-origin Vercel (frontend) + Render (backend) deployment with Bearer authentication. While React JSX escaping mitigates XSS, any successful XSS payload could read browser storage. For single-origin production deployments behind a shared domain/proxy, migrating to `HttpOnly; Secure; SameSite=Strict` cookies is recommended.
2. **Stateless JWT Revocation:** JWTs remain valid until `JWT_EXPIRES_IN` expires; logging out clears the client token immediately, but server-side token revocation/refresh-token rotation is not yet implemented.
3. **In-Memory Rate Limiter Store:** `express-rate-limit` uses the default in-memory store, which is sufficient for a single Render instance. Multi-instance horizontal scaling would require a shared Redis store.
4. **Email Verification & Password Reset:** Account registration does not send email verification or provide forgot-password reset links yet.

