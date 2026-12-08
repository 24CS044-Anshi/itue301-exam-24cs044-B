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

## Publish the frontend on GitHub Pages

GitHub's file viewer does not run `frontend/index.html`. The included
`.github/workflows/deploy-frontend.yml` builds and publishes the frontend when the
repository is pushed to GitHub. A Render blueprint in `render.yaml` prepares the
backend service. Before the workflow can deploy a usable site:

1. Create a free MongoDB Atlas cluster and database user. Configure its network
   access for the Render service; for a demo with dynamic Render egress IPs, Atlas
   may require allowing `0.0.0.0/0`. Use a strong database password.
2. In Render, choose **New → Blueprint** and connect this repository. Enter the
   Atlas connection string for `MONGO_URI` when prompted. The blueprint generates
   `JWT_SECRET` and allows both GitHub Pages and local development via `CLIENT_URL`.
3. Seed the Atlas database once by setting the Atlas URI in the ignored local
   `backend/.env` and running `npm run seed` from `backend`. Never commit the URI.
4. Copy the Render service URL, append `/api/v1`, and save it as the GitHub
   repository Actions secret `VITE_API_URL` (for example,
   `https://medislot-api.onrender.com/api/v1`).
5. In repository **Settings → Pages**, set the source to **GitHub Actions**, then
   push the project to `main` or run the workflow manually.

After a successful workflow run, open the Pages URL shown in the deployment
environment. Client-side routes use a URL hash so refreshing a route works on
GitHub Pages. The URL will be `https://24CS044-Anshi.github.io/itue301-exam-24cs044-B/`.

## API endpoints (/api/v1)
| Method | Endpoint | Access |
|---|---|---|
| POST | /auth/register | Public |
| POST | /auth/login | Public |
| GET | /doctors | Public (cached 60s) |
| PATCH | /doctors/:id | Doctor |
| POST | /appointments | Patient |
| GET | /appointments/my | Patient |
| GET | /appointments/doctor | Doctor |
| PATCH | /appointments/:id/cancel | Owner only |
| PATCH | /appointments/:id/status | Doctor |

Booking a doctor/date/time slot that is already reserved returns `409 Conflict`. A
partial unique database index enforces this even when two patients submit the same
slot at nearly the same time; cancelling an appointment releases the slot.

## Richardson Maturity Model
**Level 2.** The API models resources as nouns (`/doctors`, `/appointments`) and uses the correct HTTP verbs (GET/POST/PATCH) with meaningful status codes (200, 201, 400, 401, 403, 404, 409, 500).
It does not reach Level 3 because responses carry no hypermedia links (HATEOAS) telling the client what it can do next.

## Task 2 - Bundle size
| Build | Main JS bundle (index-*.js) | Gzip |
|---|---|---|
| Before lazy loading (DoctorPanel imported normally) | 176.03 kB | 56.71 kB |
| After lazy loading (React.lazy + Suspense) | 174.47 kB | 56.76 kB |

After lazy loading, `DoctorPanel-j4HM9biW.js` is emitted separately at 2.86 kB
(1.16 kB gzip). The measurements are from `npm run build` on this project.

The sizes above were measured with `npm run build`, first using a normal DoctorPanel import and
then with `React.lazy`. The "after" build also lists the separate DoctorPanel chunk (screenshot
the build output if required for the report).

## Task 5(b) - Cache response times (GET /api/v1/doctors in Postman)
| Run | MISS (ms) | HIT (ms) |
|---|---|---|
| 1 | 20.2 | 9.0 |
| 2 | 11.8 | 12.5 |
| 3 | 23.9 | 4.1 |
| **Average** | **18.6** | **8.5** |

Interpretation: In these local runs, cache HITs averaged about 2.18x faster than MISSes because the doctor list was served from memory without a MongoDB query.

The timings were measured with Node.js `fetch` against the local API; each response was confirmed
by its `X-Cache` header (`MISS`, then `HIT`), and the doctor's original availability was restored.
Postman screenshots should still be captured for the report if required.

How to get 3 MISS: call GET /doctors, wait 60s (or call `PATCH /doctors/:id` as the doctor to clear the cache) and repeat.
HIT: call again immediately.

## Task 5(c) - Event-driven reminder (log evidence)
`POST /appointments` emits `appointment-booked` after saving; `listeners/reminderListener.js` simulates a 2-second SMS.
Actual local console output (the temporary 2099 test appointment was removed afterward):
```
[REMINDER] start 2026-12-08T09:55:49.361Z - MS1796723749340310 | Dr. Anita Sharma | 2099-12-30 09:00
[POST] [/api/v1/appointments] [201] [32.2 ms]
[REMINDER] done  2026-12-08T09:55:51.375Z - SMS sent for MS1796723749340310
```

The POST response was logged before the reminder completed. Capture the terminal output as a screenshot if required for the report.

## Task 5(d) - Scaling analysis (3 instances behind a load balancer)
- **node-cache** lives in each instance's own memory, so the 3 caches drift apart and `cache.del()` in `PATCH /doctors/:id` only clears the instance that handled it; the others keep serving stale availability for up to 60s. Replace it with a shared cache such as Redis (shared TTL and invalidation).
- **In-process EventEmitter** events exist only inside one process: if that instance crashes before the 2s reminder finishes it is lost, and nothing is shared or retried. Replace it with a durable message queue (BullMQ/Redis, RabbitMQ or SQS) consumed by a worker.
- **Slot clashes** are prevented by a partial unique database index on `{doctorId, date, timeSlot}` for non-cancelled appointments; a duplicate-key error maps to 409, including concurrent requests.
- The cache and reminder listener remain process-local, so a multi-instance deployment still needs shared state and durable messaging. The database now enforces slot uniqueness, so any instance can safely reject duplicate bookings.

## Report checklist ([RollNo]_SetB_Report.pdf)
1. MyAppointmentsPage with status badges + both filters
2. Postman: POST /appointments -> 201
3. Postman: 409 for a double-booked slot
4. Build output with separate DoctorPanel chunk + Network tab under Slow 3G
5. Postman headers: X-Cache MISS then HIT
6. Console log: POST response logged before `[REMINDER] done`
7. MongoDB Compass/Atlas: saved Appointment document
(Also include a screenshot of a Mongoose error mapped to JSON, e.g. duplicate email -> 409.)
