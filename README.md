# StudyBuddy

StudyBuddy is a web platform for university students to find people to study with.

In universities like KBTU, students can have the same courses but may not know each other. StudyBuddy helps students find study partners based on their courses and available time.

## Main Features

* Registration only with a KBTU email (`@kbtu.kz`, checked on the server), confirmed by a
  6-digit code
* Personal dashboard: first steps, upcoming sessions, suggested partners, requests, groups and chats
* Student profile: courses, study days, time of day, preferred format, interests and study style
* Find students with the same courses, ranked by courses, days and format
* Send and accept study requests
* Real-time chat with matched students, with full message history
* Study sessions: personal ones for yourself, or planned in a chat or a group; edit, cancel or delete
  them, get an email reminder 24 hours before and export them to a calendar (.ics)
* Study groups of 3–4 students per course: join requests, invitations from the group owner (with a
  list of suggested classmates and a shareable link), group chat and group sessions
* Forum for posts like "Looking for someone to prepare for the Database midterm": write, edit and
  delete posts, comment
* Light and dark theme; tabs at the top on desktop and a bottom tab bar on phones
* Pop-up notifications for new requests, accepted requests and messages
* Study partners from day one: every student gets five personal candidates whose courses, days
  and format adapt to their profile, from a very close fit to a loose one. They accept requests,
  answer in chats with scripted replies, accept or decline sessions, ask to join the student's
  groups and comment on their forum posts. Five community students run the starting groups and
  forum posts

## How it works

1. Create an account with your `@kbtu.kz` email and confirm it.
2. Add your courses and the days you can study.
3. Find students with similar courses and schedules, join a study group, or post on the forum.
4. Send a study request.
5. Chat, plan study sessions and prepare for exams together.

## Getting Started

### Option 1: everything in Docker

Requires Docker Desktop.

```bash
docker compose up --build
```

Open http://localhost:8080. The API docs are at http://localhost:8000/docs.
Database migrations run automatically when the backend container starts.

All emails (verification codes, session reminders) go to **Mailpit**, a local inbox at
http://localhost:8025. To send real emails, set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`,
`SMTP_PASSWORD` and `SMTP_STARTTLS=true` before `docker compose up`.

### Option 2: local development

PostgreSQL runs in Docker; the backend and frontend run on your machine with hot reload.

```bash
# 1. Database (exposed on port 5433 so it does not clash with a local PostgreSQL) and Mailpit
docker compose up -d db mailpit

# 2. Backend
cd backend
python -m venv venv
venv\Scripts\activate            # macOS/Linux: source venv/bin/activate
pip install -r requirements-dev.txt
alembic upgrade head
uvicorn app.main:app --reload

# 3. Frontend (in a second terminal)
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Vite proxies `/api` (including the WebSocket) to the backend.

**Server-run students.** Five KBTU students described in `backend/app/modules/bots/personas.py`
live in the same database as everyone else (`users.is_bot`), so the platform works from the first
real sign-up. The interface treats them like any other student. On every start the backend brings
them in line with that file without duplicates: it creates missing ones, updates their profiles,
adds the starting groups and forum posts that don't exist yet, and removes retired accounts nobody
real has talked to. They have no password and no confirmed email: nobody can sign in as them, and
no email (reminders included) is ever sent to them. They answer within a few seconds through the
regular services, and a new student gets an invitation from the best match about 10 seconds after
finishing the profile. Set `BOTS_ENABLED=false` to turn them off.

**Personal candidates.** Every real student also gets five candidates of their own
(`users.bot_owner_id`, `users.bot_slot`), adapted whenever they save their profile
(`bots/adaptation.py`, subscribed through `core/hooks.py`). The matching formula is untouched:
for each candidate type the module picks how many courses and days to share and whether the
format fits, so that the regular score lands in the type's range, and builds a profile with
exactly that overlap. For a student with four courses on Monday, Wednesday and Friday online:

| Type | Shares | Score |
| --- | --- | --- |
| 1 · high | all courses, all days, same format | 100 |
| 2 · strong | 3 courses, 2 days, same format | 75 |
| 3 · moderate | 2 courses, 2 days, other format | 50 |
| 4 · alternative | 1 course, 1 day | 35 |
| 5 · low | no course | not listed |

Candidates are only visible to their student: matching lists real students and the viewer's own
candidates, and a request to someone else's candidate gets 404, so two students never share one.
Saving the profile again adapts the same five people; their requests, chats and sessions stay.
One limit comes from the formula itself: with a single course, any shared course is already
worth 60, so the loosest candidates can't score lower than that (they stay ordered best first).

**Working alone.** Everything that does not need another person works for a single student, with
or without the server-run students: the dashboard, the profile, personal study sessions (with reminders and calendar
export), creating a group and writing in its chat, and forum posts and comments. Pages that need
other students (matches, requests, chats) show what to do next instead, such as copying an invite
link.

Copy `backend/.env.example` to `backend/.env`; it points email at Mailpit
(http://localhost:8025). Without `SMTP_HOST` the verification codes are printed to the backend log
instead. Set `SECRET_KEY` outside development. Only `@kbtu.kz` addresses can sign up
(`ALLOWED_EMAIL_DOMAINS`, exact domain, any letter case).

### Checks

```bash
# Backend: tests (SQLite, no database needed), lint, formatting, strict type check
cd backend
pytest
ruff check . && ruff format --check .
mypy app

# Frontend: unit and component tests (Vitest + Testing Library), lint, type check and build
cd frontend
npm test
npm run lint && npm run build
```

The backend tests run on SQLite by default. Row-lock tests for simultaneous requests (two students
accepting the last group spot, crossing study requests) need PostgreSQL: point
`TEST_DATABASE_URL` at an empty database, e.g.
`TEST_DATABASE_URL=postgresql+asyncpg://studybuddy:studybuddy@localhost:5433/studybuddy_test pytest`.

## Run on your own computer (public link)

No hosting account needed: the project runs in Docker on your computer and a free SSH tunnel
([serveo.net](https://serveo.net)) gives it a public `https://…serveousercontent.com` address.

**What runs what.** The tunnel does not start anything: it only forwards internet traffic to
`http://localhost:8080`. The application itself is `docker compose`:

| Part | Started by | Where |
| --- | --- | --- |
| PostgreSQL database | docker compose | `localhost:5433` |
| Backend (FastAPI) | docker compose | `localhost:8000` |
| Frontend + `/api` proxy (nginx) | docker compose | `localhost:8080`, the tunnel points here |
| Mail catcher (Mailpit) | docker compose | `localhost:8025`, only on this computer |
| Public address | the tunnel (`ssh`) | `https://…serveousercontent.com` |

**First time**

1. Install Docker Desktop and start it. The OpenSSH client is built into Windows 10/11.
2. Create a file named `.env` next to `docker-compose.yml` (git ignores it). A random secret key
   is required because the site is public:

   ```powershell
   $key = [Convert]::ToBase64String((1..48 | ForEach-Object { Get-Random -Maximum 256 }) -as [byte[]])
   "SECRET_KEY=$key" | Set-Content .env
   ```

3. Optional but needed if other people must receive their verification code by email (without it
   codes only appear in Mailpit, http://localhost:8025). Add the mail account to `.env`; for Gmail
   create an app password at https://myaccount.google.com/apppasswords (needs 2-step
   verification):

   ```
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_STARTTLS=true
   SMTP_USERNAME=you@gmail.com
   SMTP_PASSWORD=<16-character app password>
   SMTP_FROM=StudyBuddy <you@gmail.com>
   ```

**Every time**

```powershell
.\scripts\public-tunnel.ps1
```

The script starts `docker compose up -d` if StudyBuddy is not running, waits until it answers,
opens the tunnel and prints `Public address: https://…`. Send that address to people. Close the
tunnel with `.\scripts\public-tunnel.ps1 -Stop`; `docker compose down` stops the application.
The first time, build the images with `docker compose up -d --build`.

**A fixed address.** Without registration the address is random and changes whenever the tunnel
restarts. To keep a name:

1. Create a key for the tunnel: `ssh-keygen -t ed25519 -N '""' -f $env:USERPROFILE\.ssh\serveo_studybuddy`
2. Run `.\scripts\public-tunnel.ps1`. It opens the tunnel with a random name and prints a
   `https://console.serveo.net/ssh/keys?add=…` link: open it once and sign in with Google or GitHub
   to attach the key to your account.
3. Close the tunnel (`-Stop`) and run the script again: the address is now `https://studybuddy.serveousercontent.com` (the default name; create it
   first at https://console.serveo.net, or pass another one with `-Name my-name`).

**Good to know**

- It works only while the computer is on, awake and online. If the address stops answering, run
  the script again.
- First-time visitors see a one-click warning page of the tunnel service.
- The tunnel service can read the traffic: don't reuse real passwords on it. For a permanent site
  use the [free hosting setup](#deployment-free-tier) below.
- Cloudflare Tunnel is not used because it needs outbound port 7844, which some networks block;
  `localhost.run` works but is throttled to a few KB/s on its free plan.

## Deployment (free tier)

| Part | Service |
| --- | --- |
| Frontend | Vercel |
| Backend | Render (Docker) |
| Database | Neon (PostgreSQL) |

Push the repository to GitHub first; all three services deploy from it.

1. **Neon** — create a project (region: Frankfurt). Copy the **direct** connection string, not the
   `-pooler` one, e.g. `postgresql://user:pass@ep-xxx.eu-central-1.aws.neon.tech/neondb?sslmode=require`.
   The backend converts it for its async driver by itself.
2. **Resend** — free email API (Render's free plan blocks SMTP ports). Create an API key at
   [resend.com](https://resend.com) and verify the domain you send from.
3. **Render** — New → Blueprint → choose the repository. `render.yaml` creates the `studybuddy-api`
   service with `APP_ENV=production`. Fill in `DATABASE_URL` (from Neon), `RESEND_API_KEY` and
   `SMTP_FROM` (e.g. `StudyBuddy <no-reply@your.domain>`); leave `CORS_ORIGINS` and `APP_URL` for
   step 5. Migrations run on every start. Check `https://studybuddy-api.onrender.com/api/health`:
   it answers `{"status": "ok", "database": "ok"}` only when the database is reachable.
4. **Vercel** — Add New → Project → the repository, **Root Directory: `frontend`** (Vite is
   detected). Add the environment variable
   `VITE_API_URL=https://studybuddy-api.onrender.com/api` and deploy.
5. Back in Render, set `CORS_ORIGINS` and `APP_URL` to the Vercel address
   (e.g. `https://studybuddy.vercel.app`) and save; the service restarts.

**Alternative: your own computer** with a public link: see
[Run on your own computer](#run-on-your-own-computer-public-link).

Things to know about the free plans:

- The Render service sleeps after 15 minutes without traffic; the first request then takes about a
  minute. Open the site a minute before showing it.
- With `APP_ENV=production` the backend refuses to start when students could not receive their
  verification code (`EMAIL_BACKEND=console`, or `resend` without a key) or when `SECRET_KEY` is
  the default; the error is in Render → Logs. An SMTP provider that accepts port 2525 (e.g. Brevo)
  works too: `EMAIL_BACKEND=smtp`, `SMTP_HOST`, `SMTP_PORT=2525`, `SMTP_USERNAME`,
  `SMTP_PASSWORD`, `SMTP_STARTTLS=true`. For a private demo without email set
  `EMAIL_VERIFICATION_REQUIRED=false` instead.
- Sign-in and sign-up are rate-limited per account and per client address (in process memory,
  which matches the single backend process).
- Session reminders and the server-run students' replies happen only while the backend is awake.

## Architecture

**Frontend:** React + TypeScript + Vite, organised with Feature-Sliced Design.

| Layer | Contents |
| --- | --- |
| `app` | providers, routing and guards, WebSocket event handling, global styles and themes |
| `pages` | auth, email verification, onboarding / edit profile, dashboard, matches, requests, chats, groups, forum, sessions, profile |
| `widgets` | sidebar, phone header and tab bar, onboarding header, dashboard, profile wizard, match list, request list, chat list and window, group list and page, forum feed and post, session list, reminder banner |
| `features` | sign in / sign up, verify email, log out, theme toggle, profile wizard steps, invite classmates, send / answer a request, send a message, plan / edit / delete / answer a session, add to calendar, create / join / manage a group, write / edit / comment / delete forum posts |
| `entities` | viewer, profile, course, match, study request, connection (chat messages), study session, group, forum post |
| `shared` | HTTP and WebSocket clients, UI kit, date and theme helpers, routes |

The UI follows the StudyBuddy Figma design system and uses CSS Modules with its tokens in
`app/styles/index.css`: ink on warm paper with one electric lime accent (match scores, counters and
the primary action in dark mode), Space Grotesk for headings and Inter for text, radii of 10 / 12 /
16 / 22 px and a lime focus ring. Dark mode is designed separately: lime becomes the primary colour.
Icons come from [lucide-react](https://lucide.dev), notifications from
[Sonner](https://sonner.emilkowal.ski); small transitions are plain CSS animations.

Every page is loaded in its own chunk the first time its route opens (`app/routing/router.tsx`),
and React, React Router and the other libraries are split into separate chunks
(`vite.config.ts`) that stay cached in the browser across deploys.

Server data is cached with TanStack Query; WebSocket events invalidate or update that cache.

**Backend:** FastAPI with one module per domain in `backend/app/modules`
(`auth`, `users`, `profiles`, `matching`, `study_requests`, `chat`, `study_sessions`, `groups`,
`forum`, `realtime`, `bots`).
Each module follows the same layers:

| File | Responsibility |
| --- | --- |
| `router.py` | HTTP only: parse the request, call the service, return the schema |
| `service.py` | business rules; raises domain errors from `app/common/exceptions.py` |
| `repository.py` | all database queries of the module |
| `schemas.py` / `models.py` | Pydantic validation / SQLAlchemy tables |

Services never import FastAPI; a single handler in `app/main.py` turns domain errors into
`{"detail": ...}` responses. Modules talk to each other through services, never through another
module's repository. PostgreSQL is accessed with async SQLAlchemy; the schema is managed with Alembic.

On the frontend, API calls live in `entities/*/api`, and mutations with their cache updates live in
`features/*/model` hooks, so components only render and handle input.

**Matching** is rule-based and scores candidates out of 100: 60 points for shared courses,
30 for common study days and 10 for a compatible study format (in person / online / either).
Only students who share at least one course are suggested.

**Group matching:** the Groups page lists groups for your courses that still have free spots,
with the days on which you and every member can study; groups with more common days come first.

**Group invitations:** the owner of a group opens *Invite*, picks a classmate who takes the group's
course (the list comes from the regular matching) or copies the group link. The student sees the
invitation on the Groups page and in a notification, and accepts or declines; the owner can
withdraw it. Rules mirror join requests: one open invitation per student, a declined one can't
be repeated, a student who already asked to join is answered through the request, the group size
(3–4) and ten groups per student are enforced when answering, under a row lock. The student's
personal candidates accept on their own and say hello in the group chat.

**Email:** a 6-digit code (valid 15 minutes, 5 attempts, a new one at most once a minute)
confirms the university email; the app is locked until then. A background task checks every minute
and emails each participant once when a confirmed session starts within 24 hours.

**Server-run students:** `modules/bots` keeps their personas, an idempotent sync step and a
background loop. The loop only reads what waits for an answer (`bots/repository.py`) and acts
through the other modules' services, so they follow the same rules (matching score, request and
group workflows) and send the same realtime events as real students. Replies are rule-based
(`bots/replies.py`): greetings, agreeing on a course with a concrete day and time, politely
declining a course they don't take, materials, schedule, help; a session on a day they are not
free is declined with their available days. They answer only the last message of a student, once,
and never each other, so conversations can't loop. The first invitation comes from the type-2
candidate, so the best fit stays free for the student's own request.

**Realtime:** each signed-in browser keeps one WebSocket open to `/api/ws`. The server pushes
`request.*`, `message.created`, `session.updated`, `group.updated` and `forum.updated` events.
Connections and the reminder task live in the backend process, so it runs as a single worker.

## Project Goal

Our goal is to make it easier for students to find study partners and prepare for midterms, finals, and other university tasks together.

## Team 13

* Abdizhalel Arkazhan
* Yerdaly Yeskendir
* Nurlan Yersultan
* Narikbay Azamat
