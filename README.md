# TaskFlow Pro — Advanced Project Management Platform

TaskFlow Pro is a full-stack, real-time SaaS project management platform inspired by Linear, Asana, Trello, and Jira. Built with the **MERN stack + Socket.io**, it features a premium dark glassmorphic interface with purple, blue, and cyan accents, Framer Motion animations, interactive Kanban drag-and-drop, nested comment threads, live presence indicators, analytics dashboards, calendar planning, and role-based security.

---

## Tech Stack

### Frontend
- **React 18** + **Vite 5**
- **Tailwind CSS 3** (custom glassmorphism, glow effects, dark/light theme tokens)
- **Framer Motion** (page transitions, modals, drag feedback, animated stat cards)
- **React Router DOM 6** (protected routes & clean nested routing)
- **Recharts** (area, bar, and donut productivity charts)
- **Socket.io Client** (live updates, comments, notifications, online presence)
- **Axios** (interceptors & centralized error handling)
- **Lucide React** (modern icon system)

### Backend
- **Node.js** + **Express.js 4**
- **MongoDB** + **Mongoose 8** (7 relational schemas with proper indexes)
- **Socket.io 4** (JWT-authenticated real-time rooms & presence tracking)
- **JWT** + **bcryptjs** (secure authentication, password hashing, reset tokens)
- **Multer** (validated profile picture & task attachment uploads)
- **Helmet**, **CORS**, **express-rate-limit**, **Morgan**, **Nodemailer**

---

## Project Architecture

```text
taskflow-pro/
├── package.json              # Root scripts (install:all, dev, seed, build)
├── server/
│   ├── server.js             # Express + HTTP + Socket.io bootstrap
│   ├── .env.example          # Environment variable template
│   ├── config/db.js          # Mongoose connection helper
│   ├── models/               # User, Project, TeamMembership, Task, Comment, Notification, ActivityLog
│   ├── middleware/           # JWT auth, role/project guards, errorHandler, Multer uploads
│   ├── utils/                # token, activityLogger, notificationService, projectProgress, emailService
│   ├── controllers/          # auth, user, project, task, comment, notification, dashboard, team, search
│   ├── routes/               # RESTful API routes under /api/*
│   ├── socket/socketHandler.js
│   └── seed/seed.js          # Demo data seeder (5 users, 4 projects, 24 tasks, comments, notifications)
└── client/
    ├── .env.example
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    └── src/
        ├── services/         # api.js (Axios) & socket.js
        ├── context/          # Auth, Theme, Socket, Toast, Notification
        ├── utils/            # constants, formatters, validators
        ├── components/
        │   ├── ui/           # Button, Card, Modal, Input, Badge, Avatar, Skeleton, GlobalSearchModal, etc.
        │   ├── layout/       # AppLayout, Sidebar, Topbar
        │   ├── projects/     # ProjectCard, ProjectModal
        │   ├── tasks/        # KanbanBoard, TaskCard, TaskListView, TaskModal, CreateTaskModal
        │   └── team/         # InviteMemberModal
        └── pages/            # All 13 complete pages
```

---

## Quick Start & Installation

### Prerequisites
- **Node.js** v18+ and **npm** v9+
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) OR a free **MongoDB Atlas** cluster URI

### 1. Install Dependencies
```bash
cd taskflow-pro
npm run install:all
```

### 2. Configure Environment Variables
Copy the example env files:
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```
(On Windows PowerShell: `Copy-Item server\.env.example server\.env` and `Copy-Item client\.env.example client\.env`)

Update `server/.env` with your `MONGO_URI` and a strong `JWT_SECRET`.

### 3. Seed Demo Data
Populate 5 users, 4 projects, 24 tasks across all Kanban columns, threaded comments, notifications, and activity logs:
```bash
npm run seed
```
To wipe existing data and re-seed fresh:
```bash
npm run seed:reset
```

### 4. Start Development Servers
Runs both the Express + Socket.io backend (`http://localhost:5000`) and the React frontend (`http://localhost:5173`):
```bash
npm run dev
```

Or run them separately in two terminals:
```bash
npm run server
npm run client
```

---

## Demo Accounts

All seeded accounts share the same password: **`Password123!`**

| Role    | Name          | Email                  | Title                  |
|---------|---------------|------------------------|------------------------|
| Admin   | Aarav Mehta   | `admin@taskflow.pro`   | VP of Engineering      |
| Manager | Sophia Chen   | `sophia@taskflow.pro`  | Senior Product Manager |
| Member  | Liam O'Connor | `liam@taskflow.pro`    | Lead UI/UX Designer    |
| Member  | Priya Nair    | `priya@taskflow.pro`   | Full-Stack Developer   |
| Member  | Marcus Rivera | `marcus@taskflow.pro`  | QA & DevOps Engineer   |

*(The Login page also includes one-click quick-fill buttons for testing real-time collaboration across two different browser tabs!)*

---

## Pages Included

1. **Landing Page** (`/`) — Hero, animated product preview, feature grid, workflow overview, CTA
2. **Login Page** (`/login`) — JWT login, forgot password modal (with dev reset link fallback), demo quick-fill
3. **Registration Page** (`/register`) — Validation & live password strength meter
4. **Reset Password Page** (`/reset-password/:token`) — Secure token-based password reset
5. **Main Dashboard** (`/dashboard`) — Animated KPI cards, Recharts productivity/status/priority charts, project progress, upcoming deadlines, overdue alerts, live activity feed
6. **Projects Page** (`/projects`) — Grid & list view, search, filters, create/edit/delete
7. **Project Details Page** (`/projects/:id`) — Overview metrics, Kanban/List/Calendar view switcher, team members & manager management, activity timeline
8. **Kanban Task Board** (`/kanban`) — 4-column drag-and-drop board (To Do, In Progress, Under Review, Completed), filters, search, sorting, real-time sync
9. **Calendar Page** (`/calendar`) — Monthly interactive calendar showing task & project deadlines
10. **Team Members Page** (`/team`) — Directory with live online/offline indicators, workload stats, invite flow, member profile modal
11. **Notifications Page** (`/notifications`) — Unread/read filters, mark read/all, clear read, deep links
12. **User Profile Page** (`/profile`) — Avatar upload, editable profile, personal stats, assigned tasks, password change
13. **Settings Page** (`/settings`) — Dark/light theme toggle, compact mode, default view, notification preferences

---

## Key REST API Endpoints

| Group         | Endpoints |
|---------------|-----------|
| Auth          | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password/:token`, `PUT /api/auth/change-password` |
| Users         | `GET /api/users`, `GET /api/users/:id`, `PUT /api/users/profile`, `POST /api/users/avatar`, `PUT /api/users/settings`, `PUT /api/users/:id/role` |
| Projects      | `GET /api/projects`, `POST /api/projects`, `GET /api/projects/:id`, `PUT /api/projects/:id`, `DELETE /api/projects/:id`, `POST /api/projects/:id/members`, `DELETE /api/projects/:id/members/:userId`, `GET /api/projects/:id/activities` |
| Tasks         | `GET /api/tasks`, `POST /api/tasks`, `GET /api/tasks/:id`, `PUT /api/tasks/:id`, `DELETE /api/tasks/:id`, `PATCH /api/tasks/:id/move`, `POST /api/tasks/:id/attachments`, `DELETE /api/tasks/:id/attachments/:attachmentId` |
| Comments      | `GET /api/comments/task/:taskId`, `POST /api/comments/task/:taskId`, `PUT /api/comments/:id`, `DELETE /api/comments/:id` |
| Notifications | `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`, `DELETE /api/notifications/:id`, `DELETE /api/notifications/clear-read` |
| Dashboard     | `GET /api/dashboard` |
| Team          | `GET /api/team`, `POST /api/team/invite` |
| Search        | `GET /api/search?q=...` |

---

## Real-Time Socket.io Events

- `users:online` / `user:presence` — Live online/offline presence indicators
- `task:created`, `task:updated`, `task:moved`, `task:deleted` — Instant Kanban & list sync
- `project:created`, `project:updated`, `project:deleted`, `project:progress` — Live progress bars & project updates
- `comment:new`, `comment:updated`, `comment:deleted`, `comment:typing` — Real-time task conversations
- `notification:new` — Animated popup alerts & badge updates
- `activity:new` / `project:activity` — Live activity timelines
