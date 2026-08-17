# JeevanSetu — Offline-First Rural Healthcare & Emergency Response Network

> "Connecting Villagers to Care, Anytime, Anywhere."

JeevanSetu is a full-stack platform connecting villagers, ASHA workers, doctors/PHCs, ambulances, and
health administrators through one offline-first healthcare network. It combines a digital EHR,
offline-capable ASHA fieldwork, telemedicine, and a real-time Emergency SOS coordination system.

---

## 1. Project Overview

| Layer | What it does |
|---|---|
| **Patient Portal** | Low-literacy-friendly dashboard, EHR access, appointments, medicines, telemedicine, SOS |
| **ASHA Portal** | Offline-first patient registration, screening, voice-assisted notes, referrals, sync center |
| **Doctor/PHC Portal** | Patient queue, EHR review, prescriptions, telemedicine, referrals |
| **Ambulance Portal** | Live SOS dispatch receiver, status updates, navigation, ASHA coordination chat |
| **Admin Portal** | Rural Health Command Center — live charts, emergency oversight, audit log |

The core differentiators, implemented as real, working systems (not mockups):

1. **Emergency SOS** — one tap simultaneously alerts the assigned ASHA worker and the nearest
   available ambulance (neither waits on the other), with a server-authoritative state machine
   (`TRIGGERED → ... → RESOLVED`), live Socket.IO updates, GPS/fallback location, and a persisted
   ASHA↔ambulance coordination chat.
2. **Offline-First ASHA Workflow** — patient registration and EHR notes work with zero connectivity
   via IndexedDB (Dexie), queued as `SyncOperation`s, and pushed to MongoDB with optimistic-concurrency
   conflict detection once connectivity returns.

---

## 2. Architecture

```
jeevansetu/
├── client/       React + TypeScript + Vite + Tailwind (PWA, offline-first)
├── server/       Node + Express + TypeScript + MongoDB + Socket.IO
├── shared/       Canonical enums/constants shared by client & server (synced via scripts/sync-shared.js)
├── docker-compose.yml
└── .env.example
```

**Tech stack**: React 18, TypeScript, Vite, Tailwind, TanStack Query, Zustand, Dexie.js, Socket.IO,
React Hook Form, Zod, Recharts, Leaflet — Node/Express/TypeScript, Mongoose/MongoDB, JWT, bcrypt,
Helmet, rate-limiting, Winston logging.

### Provider/Adapter architecture for external services
No external credentials are required to run the full application. Each optional integration is
built behind an interface with a working Demo implementation:

- **AIProvider** (`server/src/services/ai.provider.ts`) — `DemoAIProvider` does rule-based structured
  extraction from voice/text notes (symptoms, conditions, risk flag). Swap in `ExternalAIProvider`
  once `AI_API_KEY` is configured — the interface doesn't change.
- **NotificationProvider** (`server/src/services/notification.service.ts`) — persists to MongoDB and
  pushes live via Socket.IO. An SMS/push provider can be added behind the same function signature.
- **MapProvider** — emergency location uses the browser Geolocation API + OpenStreetMap/Leaflet
  (no API key required). `MAP_API_KEY` is reserved for a future premium provider.
- **TelemedicineProvider** — real WebRTC peer connections with Socket.IO signaling
  (`server/src/sockets/index.ts`, `client/src/hooks/useWebRTC.ts`). Falls back to a chat-only "Demo
  Consultation" if camera/mic access is unavailable or no peer connects — this is never disguised as
  a live call.
- **ABDM/ABHA interoperability** — explicitly **not** implemented against a real ABDM sandbox in this
  build. The consent model (`Consent`, `AuditLog`) is designed to be ABDM-compatible, and any such
  integration should be clearly labeled "ABDM Integration — Demo Mode" until a real sandbox
  credential is wired in.

---

## 3. Installation

### Prerequisites
- Node.js 20+
- MongoDB (local, Docker, or Atlas)
- npm 10+

### Setup

```bash
git clone <your-repo-url> jeevansetu
cd jeevansetu
cp .env.example .env       # edit values as needed
npm install --workspaces
npm run sync-shared        # copies /shared into server/src/shared and client/src/shared
```

### Environment variables (`.env`)

```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/jeevansetu
JWT_SECRET=change_this_dev_secret_before_deploying
JWT_REFRESH_SECRET=change_this_dev_refresh_secret_before_deploying
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173

MAP_API_KEY=
AI_API_KEY=
SMS_API_KEY=

VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

`MAP_API_KEY`, `AI_API_KEY`, and `SMS_API_KEY` can be left blank — the application runs fully on
Demo providers without them.

### MongoDB setup

**Option A — Docker (recommended for a quick start):**
```bash
docker compose up -d mongodb
```

**Option B — local MongoDB install:** point `MONGODB_URI` at your local instance.

**Option C — MongoDB Atlas:** create a free cluster, whitelist your IP, and set
`MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/jeevansetu`.

### Seed the database

```bash
npm run seed
```

This creates the 5 demo accounts and a realistic patient set, including the **Ramesh Kumar** emergency
demo scenario patient (see §8).

---

## 4. Development

```bash
npm run dev
```

This runs `sync-shared` then starts the server (`:5000`) and client (`:5173`) concurrently. Visit
`http://localhost:5173`.

Run each independently:
```bash
npm run dev --workspace=server
npm run dev --workspace=client
```

---

## 5. Production Build

```bash
npm run build
npm run start          # serves the compiled server from server/dist
```

The client build output lives in `client/dist` — serve it with any static host (see §7). Backend
CORS is configured from `CLIENT_URL`; set it to your deployed frontend origin in production.

---

## 6. Docker

```bash
docker compose up --build
```

Brings up MongoDB, the compiled server (`:5000`), and the client (`:5173`) together. Override
environment variables via a `.env` file in the project root — `docker-compose.yml` reads
`JWT_SECRET`, `JWT_REFRESH_SECRET`, and `CLIENT_URL` from the environment.

---

## 7. Production Deployment Guide

JeevanSetu uses a decoupled client-server architecture. For a production-ready, secure, and resilient deployment, follow the guidelines below.

### 7.1 Production Architecture & Hosting Recommendation
```mermaid
graph TD
  User(Villager / ASHA / Doctor / Responder) -->|HTTPS + WebSockets| CDN[Frontend CDN / Vercel / Netlify]
  User -->|REST API + WebSockets| LB[Load Balancer / Reverse Proxy]
  LB -->|Node HTTP Cluster| Backend[Production Node Server]
  Backend -->|Mongoose SSL/TLS| DB[MongoDB Atlas Managed Cluster]
```

* **Frontend**: Deploy `client/dist` static assets to a Content Delivery Network (CDN) with SPA routing fallback support (e.g. Vercel, Netlify, Cloudflare Pages, AWS S3 + CloudFront).
* **Backend**: Host the Express server on a containerized service or platform-as-a-service (e.g. Render, Railway, AWS ECS, Fly.io, or a VPS with PM2) that supports raw WebSockets and sticky sessions if scaled horizontally.
* **Database**: Provision a managed MongoDB cluster (e.g., MongoDB Atlas Shared/Dedicated tier) with IP Whitelisting, encryption-at-rest, and TLS/SSL enabled.

---

### 7.2 Database Setup & Security
1. **Managed Service**: Deploy a replica set cluster on MongoDB Atlas.
2. **Network Security (IP Access List)**:
   - Configure your database network access list to allow connections **only** from the backend host's static outbound IPs.
   - Do **NOT** allow `0.0.0.0/0` access in a live production environment.
3. **TLS/SSL Encryption**:
   - Mongoose connects over TLS automatically by default on Atlas connection strings (`mongodb+srv://...`).
   - If using custom connection strings, ensure `ssl=true` is set as a query parameter.
4. **Clean DB Seeding**:
   - You can seed standard static medical metadata manually, but do **NOT** run `npm run seed` in production as it contains hard-coded demo credentials. Register authorized staff accounts manually or via an admin console.

---

### 7.3 Required Environment Variables Reference

#### Backend Services (`server/.env`)
| Key | Type | Description |
| :--- | :--- | :--- |
| `NODE_ENV` | `production` | Enforces production configurations, disables stack traces in API errors. |
| `PORT` | `5000` | Port for the Express server to bind to. |
| `MONGODB_URI` | `mongodb+srv://...` | Secure connection string to MongoDB Atlas. |
| `JWT_SECRET` | Cryptographic String | Strong, unique key for signing short-lived Access Tokens. |
| `JWT_REFRESH_SECRET` | Cryptographic String | Strong, unique key for signing Refresh Tokens. |
| `CLIENT_URL` | URL | Exact URL of the deployed frontend CDN (used for CORS mapping). |

#### Frontend Assets (`client/.env`)
| Key | Type | Description |
| :--- | :--- | :--- |
| `VITE_API_URL` | URL | Deployed backend API base path (e.g. `https://api.jeevansetu.in/api`). |
| `VITE_SOCKET_URL` | URL | Deployed backend root path (e.g. `https://api.jeevansetu.in`). |

---

### 7.4 Deployment Steps

#### Step 1: Build & Deploy Backend API
1. Provision your cloud host (e.g., Render Web Service).
2. Configure all **Backend Environment Variables** in the host's settings panel.
3. Set the build and start scripts:
   - **Build Command**: `npm install && npm run build --workspace=server`
   - **Start Command**: `npm run start --workspace=server`
4. Verify server logs to confirm connection to MongoDB.

#### Step 2: Build & Deploy Frontend Client
1. Configure your frontend CDN host (e.g. Vercel).
2. Register the frontend environment variables: `VITE_API_URL` and `VITE_SOCKET_URL` pointed at the backend URL from Step 1.
3. Set the build and output directories:
   - **Build Command**: `npm run build --workspace=client`
   - **Output Directory**: `client/dist`
4. Set up SPA fallback rules (e.g., creating a `vercel.json` or configuring rewrite rules on your provider so all requests rewrite to `/index.html`).

#### Step 3: HTTPS & WebSockets Validation
1. **HTTPS Enforcement**: Ensure both frontend and backend are served exclusively over SSL/TLS. Non-HTTPS browser contexts will disable the **Web Geolocation API** and **WebRTC/Telemedicine** camera access.
2. **WebSocket Keep-Alives**: Ensure your reverse proxy (e.g. Nginx, Cloudflare) is configured to handle WebSocket upgrade headers and does not drop long-lived socket connections after inactivity.

---

---

## 8. Demo Accounts & Emergency Scenario

All demo accounts share the password **`Demo@1234`**:

| Role | Email |
|---|---|
| Patient (Ramesh Kumar) | `patient@jeevansetu.demo` |
| ASHA (Sunita Devi) | `asha@jeevansetu.demo` |
| Doctor (Dr. Anil Mohapatra) | `doctor@jeevansetu.demo` |
| Ambulance (Bikash Rana) | `ambulance@jeevansetu.demo` |
| Admin | `admin@jeevansetu.demo` |

**To demo the full emergency flow:**
1. Log in as the **Patient** (Ramesh Kumar) and tap **EMERGENCY SOS** → confirm.
2. Open a second browser/incognito session, log in as **ASHA** — the active emergency appears
   instantly on the dashboard (Socket.IO push) with GPS/registered-address location.
3. Open a third session as **Ambulance** — the dispatch alert also appears instantly (simultaneous
   notification, not sequential).
4. Walk the emergency through its states (Acknowledge → En Route → Reached → Arrived → Picked Up →
   Hospital Notified → Hospital Reached → Resolved) from either the ASHA or ambulance screen, and
   watch the **Patient**'s live tracking page update in real time via `/emergency/:id`.
5. Use the coordination chat on that same page to send messages between ASHA and ambulance.

**To demo offline-first ASHA workflow:**
1. Log in as **ASHA**, go to Patients → Register.
2. Turn off your network connection (devtools → Network → Offline, or airplane mode).
3. Register a new patient — it saves instantly to IndexedDB and shows in "Saved offline (not yet
   synced)".
4. Go to **Sync Center** — the operation shows as `PENDING`.
5. Turn connectivity back on and hit **Sync Now** (or just wait — sync triggers automatically on the
   `online` event) — the operation becomes `SYNCED` and a real Patient + HealthRecord document now
   exists in MongoDB.

---

## 9. API Overview

All endpoints are under `/api`. Every protected route requires `Authorization: Bearer <accessToken>`
and is authorized server-side by role (see `server/src/middleware/auth.ts`) — the frontend's route
guards are a UX convenience only, never the source of truth.

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `/login`, `/logout`, `/refresh`, `/forgot-password`, `GET /auth/me` |
| Patients | `GET/POST /patients`, `GET/PATCH /patients/:id` |
| EHR | `GET /patients/:patientId/ehr`, `POST /patients/:patientId/ehr/events` |
| Emergencies | `GET/POST /emergencies`, `GET /emergencies/:id`, `PATCH /emergencies/:id/status`, `POST/GET /emergencies/:id/messages` |
| Ambulances | `GET /ambulances`, `PATCH /ambulances/:id/status`, `PATCH /ambulances/:id/location` |
| Referrals | `GET/POST /referrals`, `PATCH /referrals/:id` |
| Sync | `POST /sync`, `GET /sync/pending` |
| AI | `POST /ai/extract`, `POST /ai/summarize` |
| Notifications | `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all` |
| Tasks | `GET/POST /tasks`, `PATCH /tasks/:id` |
| Consent | `GET/POST /consent`, `PATCH /consent/:id` |
| Audit | `GET /audit` (admin only) |
| Clinical | `/appointments`, `/consultations`, `/prescriptions`, `/screenings/:patientId`, `/hospitals` |

Error responses follow: `{ "success": false, "message": "...", "code": "ERROR_CODE" }`. Validation
errors (Zod) return HTTP 422 with a per-field `errors` array. Stack traces are never returned in
production.

---

## 10. Socket.IO Overview

Connections authenticate via `socket.handshake.auth.token` (the same JWT as REST). On connect, a
socket joins `user:<id>` and `role:<ROLE>` rooms automatically.

| Event | Direction | Purpose |
|---|---|---|
| `emergency:join` / `emergency:leave` | client→server | Join/leave an authorized emergency room |
| `emergency:created` / `emergency:updated` | server→client | Live emergency state |
| `emergency:chat` | both | ASHA↔ambulance coordination chat |
| `ambulance:dispatched` | server→role:AMBULANCE | New dispatch alert |
| `asha:location` / `ambulance:location` | both | Live location updates |
| `notification:new` | server→user | Real-time notification push |
| `telemedicine:join/offer/answer/ice-candidate/chat` | both | WebRTC signaling relay + chat |

---

## 11. Offline Architecture

- **IndexedDB (Dexie)** stores `patients`, `healthEvents`, and a `syncQueue` — see
  `client/src/offline/db.ts`.
- A **service worker** (`client/public/service-worker.js`) caches only the static app shell. It
  explicitly never intercepts `/api/*` or `/socket.io/*` traffic, so healthcare data is never cached
  indiscriminately by the PWA layer — offline persistence is deliberately confined to the
  user-controlled IndexedDB store.
- **Sync** (`client/src/offline/sync.ts`) batches queued operations and POSTs them to `/api/sync`.
  The server applies each operation against real MongoDB documents (`server/src/controllers/sync.controller.ts`),
  is **idempotent** per `operationId` (safe to retry), and surfaces `CONFLICT` when a record changed
  server-side since the offline edit was queued (optimistic concurrency via a `version` field).

---

## 12. Security Notes

- Passwords are hashed with bcrypt (cost 12); JWTs are short-lived (15m) with a longer-lived refresh
  token, itself stored server-side only as a bcrypt hash.
- All authorization is enforced server-side (`authorize(...)` middleware) — role checks in the React
  router are UX only.
- Helmet, CORS (locked to `CLIENT_URL`), and rate limiting (auth endpoints: 30/15min; general API:
  300/min) are enabled by default.
- Every sensitive action (record view/create/update, consent changes, emergency access, referrals,
  prescriptions) is written to `AuditLog`.
- No passwords, JWTs, API keys, or medical record text are ever written to logs (`server/src/utils/logger.ts`).
- Optimistic-concurrency (`version` field) prevents silent overwrites on conflicting offline edits.

---

## 13. Testing

```bash
npm run test --workspace=server
```

Tests use `mongodb-memory-server` for full isolation (no shared state, no need for a running
MongoDB instance) — `server/src/test/setup.ts` spins up and tears down an in-memory instance per
run. **Note:** `mongodb-memory-server` downloads a real `mongod` binary on first run; this requires
outbound internet access to `fastdl.mongodb.org` (or `MONGOMS_SYSTEM_BINARY` pointed at a locally
installed `mongod`). In network-restricted sandboxes this download may fail — the tests will run
normally in a typical dev environment or CI.

Covered: registration/login/RBAC, patient CRUD + cross-ASHA access isolation, optimistic-concurrency
conflict detection, EHR event creation, the full emergency state machine (including invalid-transition
rejection and the coordination chat), offline sync (including idempotent replay), and consent
grant/revoke.

---

## 14. Known Limitations

This is a working, coherent full-stack build, not a finished commercial product. Being direct about
what's thin:

- **AI features are rule-based demo extraction**, not a real NLP/LLM model. The interface
  (`AIProvider`) is designed so a real model can be swapped in without touching calling code.
- **Telemedicine WebRTC** uses only a public STUN server — no TURN server is configured, so calls may
  fail to connect across restrictive NATs/firewalls. A production deployment should add a TURN
  provider.
- **ABDM/ABHA integration is not implemented against a real sandbox** — the consent/audit model is
  designed to be compatible with it, but nothing here talks to a real ABDM endpoint.
- **Speech-to-text** relies on the browser's Web Speech API where available, with a typed-text "Demo
  Voice Mode" fallback elsewhere (notably: not supported in Firefox).
- **The admin analytics dashboard** computes its charts client-side from list endpoints rather than
  dedicated aggregation endpoints — fine at demo data volumes, not optimized for scale.
- **SMS/push notifications** are Demo Mode only (persisted + Socket.IO push); no real SMS gateway is
  wired in (`SMS_API_KEY` is reserved for this).
- **Multilingual coverage** (English/Hindi/Odia) covers primary navigation and the SOS flow; not
  every string in every screen has been translated yet.
- **Automated tests** could not be executed inside the sandbox this was built in (no internet access
  to fetch the `mongod` test binary) — they are written and will run in a normal environment, but
  have not been observed passing end-to-end. Both the client and server **do** build and type-check
  successfully.
- **No CI pipeline** is included; `npm run test`/`npm run build` are designed to be CI-ready but
  nothing runs them automatically yet.

---

## 15. Future Integration Points

- Swap `DemoAIProvider` → a real hosted LLM/NLP service for note extraction and summarization.
- Add a TURN server for reliable WebRTC connectivity in the field.
- Wire an ABDM sandbox credential for real ABHA-linked record sharing.
- Add an SMS/USSD channel for SOS confirmation on feature phones (via `SMSProvider`).
- Move admin analytics to dedicated aggregation endpoints (MongoDB aggregation pipelines) as data
  volume grows.
- Add push notifications (web push / FCM) as an additional `NotificationProvider` implementation.

---

## 16. NPM Scripts Reference

**Root:** `npm run dev` · `build` · `start` · `seed` · `lint` · `test` · `sync-shared`
**Server:** `npm run dev` · `build` · `start` · `seed` · `test`
**Client:** `npm run dev` · `build` · `preview`
