# Hometown Hub – Digital Community Platform

> **"Stay Connected to Your Roots, Wherever You Are."**  
> Tagline: *"Your Roots. Your People. Your Community."*

Hometown Hub is a full-stack **MERN** hyperlocal digital community platform where residents and diaspora families from the same village, town, city, or district can connect, share updates, organize events, preserve cultural traditions, and moderate community spaces together.

---

## Table of Contents & Feature Index

- [Features](#features)
  - [Authentication, Security & RBAC](#authentication-security--rbac)
  - [Hometown Communities & Governance](#hometown-communities--governance)
  - [Social Feed & Content](#social-feed--content)
  - [Events & Capacity Protection](#events--capacity-protection)
  - [Role-Based Real-Time & Email Notifications](#role-based-real-time--email-notifications)
  - [Moderation, Reporting & Dashboards](#moderation-reporting--dashboards)
  - [UI/UX, Accessibility & Responsive Design](#uiux-accessibility--responsive-design)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Architecture & Database Relationships](#architecture--database-relationships)
- [Local Setup](#local-setup)
- [REST API Overview (`/api/v1`)](#rest-api-overview-apiv1)
- [Email Notifications Matrix](#email-notifications-matrix)
- [Testing & Linting](#testing--linting)
- [KPI Definitions](#kpi-definitions-live-mongodb-aggregations)
- [Deployment Guide (Render & Netlify)](#deployment-guide)
- [Security Checklist](#security-checklist)

---

## Features

### Authentication, Security & RBAC
- Register, login, logout, rotating SHA-256-hashed JWT refresh tokens in HTTP-only cookies, in-memory access tokens, bcrypt password hashing, forgot/reset password, email verification flow, granular privacy controls, and four roles (`USER`, `MODERATOR`, `COMMUNITY_ADMIN`, `SUPER_ADMIN`).

### Hometown Communities & Governance
- **Create / Request**: Role-aware flow (`Create Community` publishes immediately for `SUPER_ADMIN`; `Request Community` submits for approval for other roles) with duplicate-location detection.
- **Complete Fields**: Name, Type (`VILLAGE`, `TOWN`, `CITY`, `DISTRICT`, `REGIONAL`), City/Village, District, State, Country, **About / Description** (`1500`-char counter), Categories (multi-select), **Cover Banner** & **Community Emblem / Profile Image** uploads (click or drag-and-drop with `5MB`/type validation and live existing-image preview when editing), equal-height **Public / Private** & **Featured** (`SUPER_ADMIN`) toggle cards, and **Community Rules** editor (`0/20`).
- **Management & Governance**: Join/leave with confirmation modals, membership request approvals/rejections, member directory, **Make Admin / Remove Admin** (restricted to admins & `SUPER_ADMIN`, with sole-admin leave safeguard), **Make Mod / Remove Mod**, member removal (with real-time & email notification), **Edit Community** (`SUPER_ADMIN` unlocks type, location, country, and featured controls), and **Delete Community** (soft-delete/archive with confirmation modal from both **Manage Hub** and **Super Admin** dashboards).

### Social Feed & Content
- Dynamic **PostComposer** tailored to 8 post types (`GENERAL`, `ANNOUNCEMENT` restricted to privileged roles, `QUESTION`, `DISCUSSION`, `LOCAL_NEWS`, `CULTURAL`, `EVENT_UPDATE`, `INITIATIVE`), hashtags input with clickable `/search?q=<tag>` links, dynamic categories, and multi-image uploads (up to 5 photos).
- Atomic duplicate-safe likes, nested comments & replies, internal sharing, saved/bookmarked posts, pin/unpin, reporting, and feed/category/post-type filters.

### Events & Capacity Protection
- Create, edit, cancel, browse upcoming/past events, attendee lists honoring privacy settings, and **atomic race-condition-safe registration** preventing overbooking and duplicate RSVPs.

### Role-Based Real-Time & Email Notifications
- Global bottom-right floating quick-action dock (`FloatingActions`): theme toggle is always visible; the **notification bell is strictly hidden before login** and appears after login with a role-scoped feed (`ROLE_NOTIFICATION_TYPES`).
- `USER` & `MODERATOR` receive personal/community alerts (posts, comments, replies, likes, announcements, events, membership decisions, community approvals, moderator actions including removal & role promotions, report updates); `COMMUNITY_ADMIN` adds `MEMBERSHIP_REQUEST`; `SUPER_ADMIN` sees all notification types.
- Real-time Socket.IO user rooms, dropdown with role label, paginated `/notifications` inbox with allowed-type filter, plus dual-provider email alerts (**Nodemailer SMTP** locally, **Brevo REST API** in production) controlled in **Settings → Notification Preferences**.

### Moderation, Reporting & Dashboards
- Reporting for posts, comments, users, communities, and events; soft-hide moderation workflow (`Hide`, `Restore`, `Warn`, `Dismiss`, `Reopen`) with resolution status tracking.
- Separate **Moderator**, **Community Admin** (engagement breakdown restricted strictly to `SUPER_ADMIN`), and **Super Admin** dashboards with live MongoDB-powered KPIs & Recharts analytics (`usersByRole`, `communitiesByType`), All Posts / All Events tabs, user management, community approvals/editing/deletion, category management (**4 fixed scope colors**: `POST` sky, `COMMUNITY` emerald, `EVENT` orange, `GENERAL` violet), platform settings, and activity logs.

### UI/UX, Accessibility & Responsive Design
- Deep emerald-green & warm-orange brand identity with matching SVG favicon (`client/public/favicon.svg`), custom bundled editorial photography on **Landing**, **About Us**, and **How It Works** pages (`client/src/assets/`).
- Tailwind CSS v4 (via `@tailwindcss/vite`, no `tailwind.config.js`), collapsible/expandable responsive sidebar (`w-64` ↔ `w-20` rail + mobile drawer), instant scroll-to-top route navigation (`ScrollToTop`), light & dark themes, responsive layouts across mobile, tablet, and laptop (clean stacked community & event headers with overlapping emblems).
- Custom accessible UI controls replacing native browser elements (`CustomSelect`, `PasswordInput` with show/hide eye icon, `ToggleSwitch`, `FileDropzone` with drag-and-drop & `currentUrl` preview, `ConfirmModal`, `PromptModal`), edge-aware `Tooltip` (`top`, `bottom`, `left`, `right`, `top-start`, `top-end`, `bottom-start`, `bottom-end`, auto-hides on click), numbered pagination (`50` items/page default), and **newest-updated-first sorting** (`{ updatedAt: -1, createdAt: -1 }`) across all listings.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 6, JavaScript ES6+, Tailwind CSS v4, React Router 7, Redux Toolkit, TanStack Query, React Hook Form, Zod, Axios, Lucide React, Socket.IO Client, Recharts, React Hot Toast |
| **Backend** | Node.js (ESM, `>=20`), Express 5, MongoDB, Mongoose 8, JWT, bcryptjs, Zod, Socket.IO, Multer, Cloudinary, Nodemailer + Brevo API, Helmet, CORS, Express Rate Limit, Cookie Parser |
| **Testing** | Vitest, Supertest, MongoDB Memory Server, React Testing Library, ESLint |
| **Deployment** | Netlify (Frontend), Render (Backend), MongoDB Atlas (Database), Cloudinary (Images), Brevo (Production Email) |

---

## Project Structure

```text
hometown-hub/
├── client/
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── assets/              # Bundled About & How It Works photography
│   │   ├── components/          # cards/, common/ (Controls, UI, FloatingActions), layout/, modals/, notifications/, posts/
│   │   ├── constants/
│   │   ├── hooks/               # useCategories, useDebounce, useSocket, useTheme
│   │   ├── pages/               # public/, auth/, user/, community/, moderator/, admin/
│   │   ├── routes/              # AppRoutes (lazy routes, RBAC guards, ScrollToTop)
│   │   ├── services/            # api.js (in-memory token, FormData boundary handling), socket.js
│   │   ├── store/               # Redux Toolkit slices (auth, ui, notifications)
│   │   ├── styles/              # Tailwind v4 theme & tokens
│   │   ├── test/                # app.test.jsx (Vitest + RTL)
│   │   └── utils/
│   ├── .env.example
│   ├── netlify.toml
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/              # db.js, env.js, cloudinary.js
│   │   ├── constants/           # enums.js
│   │   ├── controllers/
│   │   ├── jobs/                # eventReminders.js
│   │   ├── middleware/          # auth, rbac, upload, validate, error handler
│   │   ├── models/              # 14 Mongoose models
│   │   ├── routes/              # /api/v1/*
│   │   ├── services/            # Business logic & role-based filtering
│   │   ├── sockets/             # Authenticated user rooms
│   │   ├── utils/               # email.js (SMTP + Brevo), pagination, seed.js, ApiError, ApiResponse
│   │   ├── validators/          # Zod schemas
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/                   # api.test.js (Vitest + Supertest + MongoDB Memory Server)
│   ├── .env.example
│   ├── render.yaml
│   └── package.json
└── README.md
```

---

## Architecture & Database Relationships

```mermaid
erDiagram
    USER ||--o{ COMMUNITY : creates
    USER ||--o{ COMMUNITY_MEMBERSHIP : joins
    COMMUNITY ||--o{ COMMUNITY_MEMBERSHIP : has
    USER ||--o{ POST : authors
    COMMUNITY ||--o{ POST : contains
    POST ||--o{ COMMENT : has
    COMMENT ||--o{ COMMENT : replies
    USER ||--o{ POST_LIKE : likes
    POST ||--o{ POST_LIKE : receives
    USER ||--o{ SAVED_POST : saves
    POST ||--o{ SAVED_POST : saved_in
    COMMUNITY ||--o{ EVENT : hosts
    EVENT ||--o{ EVENT_REGISTRATION : tracks
    USER ||--o{ NOTIFICATION : receives
    USER ||--o{ REPORT : submits
    USER ||--o{ ACTIVITY_LOG : logs
```

**Collections (14)**: `User`, `Community`, `CommunityMembership`, `Post`, `Comment`, `PostLike`, `SavedPost`, `Event`, `EventRegistration`, `Notification`, `Report`, `Category`, `PlatformSetting`, `ActivityLog`.

---

## Local Setup

### 1. Prerequisites
- Node.js `>= 20`
- MongoDB running locally (`mongodb://127.0.0.1:27017/hometown_hub`) **or** a MongoDB Atlas URI
- Cloudinary account (optional in local dev — falls back to inline data-URI previews if keys are empty; **required in production**)

### 2. Configure Environment Variables

**Backend** (`server/.env`):
```bash
cp server/.env.example server/.env
```
Key variables:
- `SERVER_URL`, `CLIENT_URL`, `CORS_ORIGINS`
- `MONGODB_URI`
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_FOLDER=hometown-hub`
- `EMAIL_PROVIDER` (`auto` | `smtp` | `brevo` | `console`), `EMAIL_FROM`, `EMAIL_FROM_NAME`
- Local SMTP: `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`
- Live Brevo: `BREVO_API_KEY`, `BREVO_API_URL`

> **Cloudinary Folder Note:** Uploads are written directly into `CLOUDINARY_FOLDER` (default `hometown-hub`, without appending subfolders) so folder-scoped Cloudinary API keys work without `403` permission errors.

**Frontend** (`client/.env`):
```bash
cp client/.env.example client/.env
```
Variables:
- `VITE_API_URL` (e.g. `http://localhost:5000/api/v1`)
- `VITE_SOCKET_URL` (e.g. `http://localhost:5000`)
- `VITE_APP_URL` (e.g. `http://localhost:5173`)
- `VITE_DEV_PROXY_TARGET` (e.g. `http://localhost:5000`)
- `VITE_APP_NAME=Hometown Hub`

### 3. Install Dependencies
```bash
cd server && npm install
cd ../client && npm install
```

### 4. Seed Sample Data (Development Only)
```bash
cd server
npm run seed
```
Seeds realistic idempotent data across all features: **9 users**, **11 communities** (including Chennai, Madurai, Coimbatore, Theni, Trichy, Kothaluthu Village, plus pending requests), **10 posts**, **6 events**, **3 saved posts**, **8 notifications**, **4 reports**, and **7 activity logs**.

Development accounts (password comes from `SEED_DEFAULT_PASSWORD` in `server/.env`):
- `SUPER_ADMIN`: `admin@hometownhub.com`
- `COMMUNITY_ADMIN`: `community@hometownhub.com`
- `MODERATOR`: `moderator@hometownhub.com`
- `USER`: `user@hometownhub.com`

> **Security Note:** Never run the seed script with default passwords in production.

### 5. Run Locally
```bash
# Terminal 1 – Backend API & Socket.IO (http://localhost:5000)
cd server
npm run dev

# Terminal 2 – Frontend Vite Dev Server (http://localhost:5173)
cd client
npm run dev
```

---

## REST API Overview (`/api/v1`)

All listing endpoints use numbered pagination defaulting to **`limit=50`** (max `100`) and sort newly created & updated records first (`{ updatedAt: -1, createdAt: -1 }`, keeping explicit sorts like `popular`, `name`, `active`, or `soonest` when requested, and keeping notifications ordered by `createdAt: -1`).

| Module | Routes |
|---|---|
| **Health** | `GET /health` |
| **Auth** | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `POST /auth/refresh`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `POST /auth/verify-email`, `GET /auth/me` |
| **Users** | `GET /users/me`, `PATCH /users/me`, `PATCH /users/me/password`, `PATCH /users/me/privacy`, `PATCH /users/me/notifications`, `POST /users/me/avatar`, `GET /users`, `GET /users/:id` |
| **Communities** | `GET /communities`, `GET /communities/recommendations`, `GET /communities/check-duplicate`, `POST /communities`, `GET /communities/:slug`, `PATCH /communities/:id`, `POST /communities/:id/media` (`coverImage`, `profileImage`), `DELETE /communities/:id` (soft-delete/archive), `POST /communities/:id/join`, `POST /communities/:id/leave`, `GET /communities/:id/members`, `GET /communities/:id/requests`, `PATCH /communities/:id/members/:membershipId` (approve/reject/remove, promote/demote `MEMBER` \| `MODERATOR` \| `ADMIN`), `GET /communities/:id/dashboard` |
| **Posts & Comments** | `GET /posts`, `GET /posts/feed`, `GET /posts/saved`, `POST /posts`, `GET /posts/:id`, `PATCH /posts/:id`, `DELETE /posts/:id`, `POST /posts/:id/like`, `POST /posts/:id/save`, `POST /posts/:id/share`, `PATCH /posts/:id/pin`, `PATCH /posts/:id/moderate`, `GET /posts/:id/comments`, `POST /posts/:id/comments`, `PATCH /comments/:id`, `DELETE /comments/:id`, `PATCH /comments/:id/moderate` |
| **Events** | `GET /events`, `GET /events/my`, `POST /events`, `GET /events/:id`, `PATCH /events/:id`, `DELETE /events/:id`, `POST /events/:id/register`, `DELETE /events/:id/register`, `GET /events/:id/attendees` |
| **Notifications** | `GET /notifications` (supports `?type=` & `?unreadOnly=`, returns `role` & `allowedTypes` in `meta`), `GET /notifications/unread-count`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`, `DELETE /notifications/:id` |
| **Reports** | `POST /reports`, `GET /reports`, `GET /reports/:id`, `PATCH /reports/:id` |
| **Search & Discovery** | `GET /search`, `GET /discover`, `GET /stats/public`, `GET /categories` |
| **Admin** | `GET /admin/dashboard`, `GET /admin/analytics` (includes `usersByRole` & `communitiesByType`), `GET /admin/users`, `PATCH /admin/users/:id/status`, `PATCH /admin/users/:id/role`, `GET /admin/communities`, `PATCH /admin/communities/:id/approval`, `PATCH /admin/communities/:id/staff`, `GET /admin/posts`, `GET /admin/events`, `GET /admin/reports`, `GET /admin/activity-logs`, `POST /admin/categories`, `PATCH /admin/categories/:id`, `DELETE /admin/categories/:id`, `GET /admin/settings`, `PATCH /admin/settings` |

---

## Email Notifications Matrix

- **Direct Account Emails** (always sent): Email verification on registration & Password reset link on forgot-password.
- **Role-Based Notification Emails** (subject `[Hometown Hub] <title>`, sent when recipient role allows the type and `notificationPreferences.email !== false` + matching category preference is enabled):
  - `MEMBERSHIP_REQUEST` → `SUPER_ADMIN` (new community awaiting approval) / `COMMUNITY_ADMIN` & `SUPER_ADMIN` (private community join request) — preference: `memberships`.
  - `COMMUNITY_APPROVED` / `COMMUNITY_REJECTED` → requester — always on unless global `email` disabled.
  - `MEMBERSHIP_APPROVED` / `MEMBERSHIP_REJECTED` → member — preference: `memberships`.
  - `COMMUNITY_ANNOUNCEMENT` → members (up to 100 per announcement) — preference: `announcements`.
  - `POST_LIKE` → post author — preference: `likes`.
  - `NEW_COMMENT` / `COMMENT_REPLY` → post / parent comment author — preference: `comments`.
  - `EVENT_REGISTRATION` / `UPCOMING_EVENT` → attendee — preference: `events`.
  - `MODERATOR_ACTION` → affected user (post moderated, warning, member **removed**, or promoted/demoted **Community Admin**) — always on unless global `email` disabled.
  - `REPORT_UPDATE` → reporter — always on unless global `email` disabled.

---

## Testing & Linting

```bash
# Backend lint & integration tests (9/9 passing – Vitest + Supertest + MongoDB Memory Server)
cd server && npm run lint && npm test

# Frontend lint & component tests (10/10 passing – Vitest + React Testing Library)
cd client && npm run lint && npm test

# Production build check (sourcemaps disabled)
cd client && npm run build
```

### What's Covered in Tests
- **Backend (`server/tests/api.test.js`)**: Health check, auth/duplicate registration/login, RBAC, community approval & duplicate detection, posts/likes/nested comments/saves, atomic event capacity & duplicate RSVP guard, role-scoped notifications & reports, email HTML escaping & transport dispatch, `SUPER_ADMIN`-only analytics & editing, newest-updated-first sorting, member removal notification, community admin promotion & sole-admin leave flow, and soft-delete community archiving.
- **Frontend (`client/src/test/app.test.jsx`)**: Login form, `CommunityCard`, `EventCard`, `EmptyState`, `PasswordInput` eye toggle, `CustomSelect`, `ToggleSwitch` & `ConfirmModal`, numbered `Pagination`, `Tooltip`, and `FloatingActions` (hidden notification bell before login, visible after login).

### Postman Testing Tips
1. Set a collection variable `baseUrl = http://localhost:5000/api/v1`.
2. Call `POST {{baseUrl}}/auth/login` — copy `data.accessToken` into your Bearer Token (or let Postman manage cookies automatically).
3. Test protected, community, media upload (`form-data` with `coverImage` / `profileImage`), event, report, notification, and admin endpoints directly.

---

## KPI Definitions (Live MongoDB Aggregations)

- **Daily Active Users (DAU)**: Non-deleted users with `lastActiveAt` in the last 24 hours.
- **Monthly Active Users (MAU)**: Non-deleted users with `lastActiveAt` in the last 30 days.
- **Engagement Rate**: `(totalLikes + totalComments + totalShares) / totalPosts`.
- **Avg Report Resolution Time**: Mean elapsed hours between `Report.createdAt` and `Report.resolvedAt`.

---

## Deployment Guide

### MongoDB Atlas
1. Create a free M0 cluster, add a database user, and whitelist `0.0.0.0/0` (or Render outbound IPs).
2. Copy the connection string into `MONGODB_URI`.

### Render (Backend)
1. Push the repository to GitHub and connect it to Render using `server/render.yaml`.
2. Set environment variables: `SERVER_URL`, `CLIENT_URL`, `CORS_ORIGINS`, `MONGODB_URI`, `EMAIL_PROVIDER=brevo`, `EMAIL_FROM`, `EMAIL_FROM_NAME`, `BREVO_API_KEY`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_FOLDER=hometown-hub`.
3. `COOKIE_SAME_SITE=none` and `COOKIE_SECURE=true` are pre-configured for cross-origin Netlify ↔ Render cookies.

### Email Setup (Local SMTP & Live Brevo)
- **Local / Development (`SMTP`)**: Set `EMAIL_PROVIDER=smtp` (or `auto`) plus `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`, and `EMAIL_FROM_NAME` in `server/.env` (works with Mailtrap, Mailpit, Ethereal, or Gmail App Passwords).
- **Live / Production (`Brevo`)**: Set `EMAIL_PROVIDER=brevo` (or `auto` with `NODE_ENV=production`), `BREVO_API_KEY`, `EMAIL_FROM` (verified sender in Brevo), and `EMAIL_FROM_NAME`.
- Users control email delivery via **Settings → Notification Preferences** (`notificationPreferences.email`).
- If neither `SMTP_HOST` nor `BREVO_API_KEY` is set, emails safely fall back to console logging in development/test.

### Netlify (Frontend)
1. Connect the repo with Base directory `client` (uses `client/netlify.toml`).
2. Set `VITE_API_URL=https://<your-render-api>.onrender.com/api/v1`, `VITE_SOCKET_URL=https://<your-render-api>.onrender.com`, and `VITE_APP_URL=https://<your-netlify-site>.netlify.app`.
3. SPA fallback redirects (`/* -> /index.html 200`) and security headers are included in `client/netlify.toml`.

---

## Security Checklist
- HTTP-only cookies & rotating SHA-256-hashed refresh tokens; access tokens held only in memory on the client.
- Passwords hashed with bcrypt (12 rounds).
- Express 5-compatible NoSQL injection sanitization (`$` / `.` / prototype key stripping).
- Helmet security headers, restricted CORS with credentials, global & auth rate limits.
- Zod validation on request bodies, params, and query strings.
- Role-based and resource-based RBAC enforced on every backend endpoint (including role-scoped notifications and admin assignment safeguards).
- Suspended accounts blocked immediately at authentication middleware level.
- Strict Multer MIME & extension allowlist + file size limits (`5MB`), direct `hometown-hub` Cloudinary folder uploads, and automatic `Content-Type` boundary handling for `FormData`.
- Escaped HTML email templates preventing XSS injection.
