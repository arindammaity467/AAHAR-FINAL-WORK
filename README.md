# ĀAHĀR (আহার) — Luxury Fine Dining & Restaurant Management SaaS

An executive Restaurant Management System and Luxury Dining storefront engineered for **ĀAHĀR** in East Kolkata Township. Built with a **React 19 SPA frontend**, an **Express + Socket.IO backend**, persistent local JSON storage with optional MongoDB integration, **JWT role-based access control**, and a **Live 6-Stage Order Progress Tracker**.

---

## 🍽️ System Overview & Architecture

The application is cleanly divided into a **Frontend Client** and a **Backend Server**:

```
.
├── server/                   # Backend API, persistence and server entry points
│   ├── index.ts              # Express REST API + Socket.IO + Vite middleware
│   ├── start.ts              # Production startup
│   ├── mongo.ts              # Native MongoDB connection pooling, order schema sync, and stage timestamps
│   └── storage.ts            # Resilient local JSON data store, bcrypt auth, and audit activity logging
├── src/                      # Frontend Single-Page Application (React 19 + TypeScript + Tailwind CSS)
│   ├── assets/images/        # High-resolution dish photography and dining room visuals
│   ├── components/           # Modular UI components
│   │   ├── about/            # Story, chef philosophy, and table reservation panel
│   │   ├── admin/            # Dish edit/create modals and menu management controls
│   │   ├── layout/           # Global Navbar, Footer, and responsive mobile nav
│   │   ├── menu/             # Dish cards, tasting menu view, search, and category tabs
│   │   ├── order/            # Slide-out Cart Drawer and toast notifications
│   │   ├── orders/           # LiveOrderTracker (desktop timeline & mobile vertical stepper)
│   │   ├── reviews/          # Verified guest review submission form and review showcase
│   │   └── ui/               # Reusable atomic UI (Button, Card, Input, Badge, Modal, Select)
│   ├── context/              # Global React state management
│   │   ├── AuthContext.tsx   # JWT auth, user profile, and role-based permissions (Admin/Guest)
│   │   └── CartContext.tsx   # Real-time order bag, checkout calculations, and Socket.IO listener
│   ├── data/                 # Seed catalog and initial menu records
│   │   ├── seedCatalog.ts    # 21 seasonal dishes across 4 culinary courses (prices in INR ₹)
│   │   └── seedReviews.ts    # Initial verified guest tasting reviews
│   ├── layouts/              # Route shell layouts
│   ├── pages/                # High-level route views
│   │   ├── HomePage.tsx      # Editorial landing hero, featured courses, chef philosophy
│   │   ├── MenuPage.tsx      # Complete menu exploration with search, price, and dietary filters
│   │   ├── MenuDetailPage.tsx# Deep-dive tasting notes, wine pairings, and guest reviews
│   │   ├── OrderPage.tsx     # Guest checkout & Live Order Progress Tracker
│   │   ├── AboutPage.tsx     # Heritage story, location details, table booking & contact section
│   │   ├── AccountPage.tsx   # Guest member reservations and saved courses
│   │   ├── LoginPage.tsx     # Guest dining access
│   │   ├── RegisterPage.tsx  # Guest account creation
│   │   ├── AdminLoginPage.tsx# Authorized Executive Staff access
│   │   └── AdminDashboardPage.tsx # Executive Console: Menu Studio, Live Dispatch, Reservations, Audit
│   ├── types/                # Strict TypeScript domain interfaces and type definitions
│   │   └── index.ts          # OrderStage, CartItem, MenuItem, Reservation, Review, User
│   └── utils/                # Pure utility functions & automated unit tests
│       ├── apiClient.ts      # Fetch wrapper with Bearer token injection
│       ├── authHelpers.ts    # KPI aggregation and credential validators
│       ├── catalogHelpers.ts # Tasting pairings and menu filtering
│       ├── formatters.ts     # INR currency grouping (en-IN) and date formatters
│       ├── orderHelpers.ts   # GST, tips, stage progression, and receipt generation
│       ├── reservationHelpers.ts # Seating zones, Tuesday-Sunday scheduling, and seat caps
│       └── socket.ts         # Client-side Socket.IO singleton with reconnection guards
├── index.html                # HTML5 entry shell with SEO meta tags
├── render.yaml               # Render web service and environment configuration
├── package.json              # Dependencies and run scripts
├── package-lock.json         # Reproducible npm installs
├── tsconfig.json             # TypeScript configuration
└── vite.config.ts            # Vite bundler configuration
```

---

## ⚡ Live Order Progress Tracker (6 Exact Stages)

Every order placed at ĀAHĀR transitions through six verified stages:

| Stage # | Stage Name | Context Description |
|---|---|---|
| **1** | `Order placed` | Order received & recorded in kitchen queue |
| **2** | `Order accepted` | Head Chef verified order & allocated prep station |
| **3** | `Food is being prepared` | Embers ignited, pasta rolled & courses fired to order |
| **4** | `Food is packed` | Sealed in temperature-controlled luxury containers |
| **5** | `Out for delivery` | Valet courier en route across East Kolkata (or awaiting concierge pickup) |
| **6** | `Delivered` | Successfully delivered to address or served at table |

### Features:
- **Authenticated Socket.IO Updates**: Order tracking rooms require the owning guest account; staff updates arrive only in the Admin Console and the matching guest's live tracker.
- **Dual Responsive Layout**:
  - **Desktop**: Horizontal glowing timeline with connecting progress bars, step circles, active pulse LED, and live timestamps.
  - **Mobile**: Vertical glowing stepper with stage-by-stage guide lines, badges, and contextual descriptions.
- **MongoDB Timestamp Synchronization**: Each completed stage records an immutable ISO timestamp stored in `stageTimestamps` in the database.
- **Admin Control**: Direct `<select>` dropdown to jump to any stage or single-click progression via **"Advance to [Next Stage]"**, with stage filter tabs.

---

## 🔒 Security & Authentication

- **JWT Tokens**: Secure, stateless authentication with role-based authorization (`Admin` vs `User`).
- **Bcrypt Password Hashing**: Passwords stored using 10 rounds of bcrypt salt hashing.
- **Clean Input Validation**: Rigorous validation on checkout (Indian mobile regex, Kolkata delivery addresses), table reservations (Monday dining room closure guards), and dish editing.
- **Private Order Access**: Full order history is available only in the Admin Console. Guest accounts can track the order they just placed, but cannot load historical orders or another guest's tracking details.
- **Admin-Only Console**: An authenticated administrator is routed exclusively to `/admin`; the storefront, guest navigation, cart, and public pages are not rendered for staff sessions.
- **Account-Owned Reservations**: Guest reservation lists and cancellation are tied to the authenticated account ID; legacy reservations without an account owner are managed by staff only.

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js** >= 22.12.0
- **npm** >= 9.0.0

### 2. Environment Configuration
Copy the example environment file:
```bash
cp .env.example .env
```

The server loads `.env` from the folder containing `package.json`; if it is absent, it checks that folder's parent. Values already supplied by the shell or hosting platform (including Render) take precedence over `.env`.

For local development, setting both `ADMIN_EMAIL` and `ADMIN_PASSWORD` lets you use those values to sign in to the staff portal without changing existing local database users. If these variables are blank, the development seed accounts remain available. Production must use a unique JWT secret and administrator credentials; never deploy sample credentials.
```env
PORT=3000
JWT_SECRET=<at-least-32-random-characters>
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=<at-least-12-characters>
MONGODB_URI=<optional-mongodb-connection-string>
```

### 3. Install Dependencies
```bash
npm ci
```

### 4. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to view the application.

### 5. Run Unit Test Suite
```bash
npm test
```
*(All 33 automated tests pass with 0 failures)*.

### 6. Production Build & Start
```bash
npm run build
npm start
```

The production server serves the built frontend and API on `PORT` (defaults to `3000`). Render supplies this port automatically.

### Deploy the frontend to Netlify

Netlify builds and publishes the Vite frontend only. It does not start the Express API or Socket.IO server. Use the full-stack deployment below when hosting the frontend and backend together.

Production and Deploy Preview builds leave `PORT`, `ADMIN_NAME`, `ADMIN_PASSWORD`, and `MONGODB_DB_NAME` empty. These settings belong to the Express server and should be configured on the backend host, not supplied to the frontend build. Netlify secrets scanning remains enabled.

### Deploy to Render
1. Push this project to a GitHub repository.
2. In Render, choose **New → Blueprint**, connect the repository, and apply `render.yaml`.
3. In the Render service's environment settings, provide `ADMIN_EMAIL` and `ADMIN_PASSWORD` (at least 12 characters). Render generates the `JWT_SECRET` automatically.
4. Deploy the service and wait for its `/api/health` check to pass. The service runs the production build and starts the Express, API, and Socket.IO server together.

The Blueprint uses a **paid Render Starter web service** and attaches a 1 GB persistent disk at the app's `data/` directory. The disk keeps the JSON database and local image uploads across restarts and deploys. This app uses local JSON storage as its primary data store; MongoDB and Cloudinary are optional integrations. A service with an attached disk runs as one instance and cannot be horizontally scaled.

Keep all credentials in Render's environment settings—never commit them to the repository. The Render Blueprint prompts for the administrator credentials and optional service integrations instead of storing their values in source control.

---

Development-only demo accounts are seeded for local testing. Configured production administrator credentials are used when the data store is first created; changing the environment values later does not reset an existing JSON or MongoDB account. Production demo credentials are not enabled.

---

## 📍 Restaurant & Contact Details

- **Brand**: **ĀAHĀR** (Luxury Fine Dining & Hospitality Operations)
- **Address**: 307, R.R. Plot Housing Society, Sector H, East Kolkata Township, Kolkata, West Bengal 700107, India
- **Phone / Concierge**: `+91 9002856984`
- **Email**: `maityarindam467@gmail.com`
- **Instagram**: [https://www.instagram.com/sherlock_ari](https://www.instagram.com/sherlock_ari?lqvp=MXJlMzRjMGs4ZndhcA==)
- **LinkedIn**: [https://www.linkedin.com/in/arindam-maity-467-](https://www.linkedin.com/in/arindam-maity-467-)
- **Hours**: Tuesday – Sunday · 5:30 PM – 11:00 PM (Monday Closed)
