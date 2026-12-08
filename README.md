# MediSlot - Clinic Appointment Booking System
ITUE301 Open-Book Practical Examination (Set B) | React (Vite) + Express.js + MongoDB (Mongoose)

## Folder structure
```
backend/   Express API (server.js, routes/, middleware/, models/, events/, listeners/, cache/, seed.js)
frontend/  React + Vite app (src/pages, src/components, src/context)
```

## MongoDB setup
1. Install MongoDB locally (or create a free MongoDB Atlas cluster and copy its connection string).
2. Put the URI in `backend/.env` as `MONGO_URI` (see `.env.example`).
3. Seed data: `cd backend && npm run seed`
   (creates 4 doctors, one with `isAvailable:false`, plus users below).

| Role    | Email                 | Password     |
|---------|-----------------------|--------------|
| patient | patient@medislot.com  | Patient@123  |
| doctor  | doctor@medislot.com   | Doctor@123   |
| admin   | admin@medislot.com    | Admin@123    |

(Doctor/admin accounts are created directly in the DB; `/auth/register` always creates a `patient`.)

## Run the backend
```bash
cd backend
cp .env.example .env     # then edit MONGO_URI and JWT_SECRET
npm install
npm run seed
npm start                # or: node server.js   ->  http://localhost:5000
```

## Run the frontend
```bash
cd frontend
cp .env.example .env     # VITE_API_URL=http://localhost:5000/api/v1
npm install
npm run dev              # http://localhost:5173
```

## API endpoints (/api/v1)
| Method | Endpoint | Access |
|---|---|---|
| POST | /auth/register | Public |
| POST | /auth/login | Public |
| GET | /doctors | Public (cached 60s) |
| PATCH | /doctors/:id | Doctor |
| POST | /appointments | Patient |
| GET | /appointments/my | Patient |
| PATCH | /appointments/:id/cancel | Owner only |
| PATCH | /appointments/:id/status | Doctor |

## Richardson Maturity Model
**Level 2.** The API models resources as nouns (`/doctors`, `/appointments`) and uses the correct HTTP verbs (GET/POST/PATCH) with meaningful status codes (200, 201, 400, 401, 403, 404, 409, 500).
It does not reach Level 3 because responses carry no hypermedia links (HATEOAS) telling the client what it can do next.

## Task 2 - Bundle size (fill from `npm run build`)
| Build | Main JS bundle (index-*.js) | Gzip |
|---|---|---|
| Before lazy loading (DoctorPanel imported normally) | ___ kB | ___ kB |
| After lazy loading (React.lazy + Suspense) | ___ kB | ___ kB |

How to measure: run `npm run build` once with `import DoctorPanel from './pages/DoctorPanel.jsx'` in `App.jsx`,
note the size, then switch back to `lazy(() => import(...))`, build again and note the new size.
The "after" build output also lists a separate `DoctorPanel-*.js` chunk (screenshot this).

## Task 5(b) - Cache response times (GET /api/v1/doctors in Postman)
| Run | MISS (ms) | HIT (ms) |
|---|---|---|
| 1 | ___ | ___ |
| 2 | ___ | ___ |
| 3 | ___ | ___ |
| **Average** | ___ | ___ |

Interpretation: _(one sentence, e.g. "HIT responses are served from memory without a MongoDB round trip, so they were about N times faster than MISS responses.")_

How to get 3 MISS: call GET /doctors, wait 60s (or call `PATCH /doctors/:id` as the doctor to clear the cache) and repeat.
HIT: call again immediately.

## Task 5(c) - Event-driven reminder (log evidence)
`POST /appointments` emits `appointment-booked` after saving; `listeners/reminderListener.js` simulates a 2-second SMS.
Expected console order:
```
[REMINDER] start 2026-12-08T...            <- listener starts in background
[POST] [/api/v1/appointments] [201] [35.2 ms]   <- response already sent
[REMINDER] done  2026-12-08T...            <- ~2s later
```
(Screenshot the real output from your terminal.)

## Task 5(d) - Scaling analysis (3 instances behind a load balancer)
- **node-cache** lives in each instance's own memory, so the 3 caches drift apart and `cache.del()` in `PATCH /doctors/:id` only clears the instance that handled it; the others keep serving stale availability for up to 60s. Replace it with a shared cache such as Redis (shared TTL and invalidation).
- **In-process EventEmitter** events exist only inside one process: if that instance crashes before the 2s reminder finishes it is lost, and nothing is shared or retried. Replace it with a durable message queue (BullMQ/Redis, RabbitMQ or SQS) consumed by a worker.
- **Slot-clash check** (`findOne` then `create`) is a check-then-insert race: two patients hitting different instances at the same moment both pass the check and both get 201. Enforce it in the database with a unique (partial) index on `{doctorId, date, timeSlot}` for non-cancelled appointments and map the duplicate-key error to 409.
- All three problems come from keeping state inside a single process; a stateless service keeps state in shared stores (DB, Redis, queue), so any instance can serve any request and instances can be added or removed freely.

## Report checklist ([RollNo]_SetB_Report.pdf)
1. MyAppointmentsPage with status badges + both filters
2. Postman: POST /appointments -> 201
3. Postman: 409 for a double-booked slot
4. Build output with separate DoctorPanel chunk + Network tab under Slow 3G
5. Postman headers: X-Cache MISS then HIT
6. Console log: POST response logged before `[REMINDER] done`
7. MongoDB Compass/Atlas: saved Appointment document
(Also include a screenshot of a Mongoose error mapped to JSON, e.g. duplicate email -> 409.)
