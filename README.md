# LeadPilot – AI-Powered Sales & Lead Management SaaS

**Company:** Softwallet Innovative Technologies Private Limited.

LeadPilot is a production-oriented, multi-tenant CRM SaaS platform engineered with a robust MERN stack architecture. It empowers organizations to manage leads, sales pipelines, tasks, proposals, customer accounts, and real-time analytics with complete data isolation and secure RBAC.

---

## Architecture & Project Structure

- **`/backend`**: Node.js, Express.js (MVC pattern), MongoDB / Mongoose, Socket.io, BullMQ, Redis, JWT Authentication, and multi-tenant organization isolation.
- **`/frontend`**: React.js, Vite, Tailwind CSS, Redux Toolkit, React Router, Recharts, and Lucide React.

---

## Database Foundation (Mongoose Models)

1. **Organization**: Multi-tenant workspace entities with custom slugs, subscription tiers (`free`, `pro`, `enterprise`), and activation status.
2. **User**: Role-Based Access Control (`owner`, `admin`, `manager`, `sales_rep`), secure password hashing (`bcryptjs`), and organization scoping (`organizationId`).
3. **SubscriptionPlan**: Tier definitions with feature flags and usage limits (users, storage, leads).
4. **Subscription**: Billing association linking organizations to subscription plans with status and renewal tracking.

---

## Setup & Getting Started

### Prerequisites
- Node.js (v18+)
- MongoDB (running locally or URI connection string)
- Redis (optional, for background queue worker via BullMQ)

### Environment Variables
Configure the environment files based on `.env.example`:

1. **Backend (`/backend/.env`)**:
   ```env
   PORT=5000
   NODE_ENV=development
   MONGODB_URI=mongodb://localhost:27017/leadpilot
   JWT_SECRET=supersecretjwtkeyleadpilot123456
   JWT_EXPIRE=7d
   FRONTEND_URL=http://localhost:5173
   ```

2. **Frontend (`/frontend/.env`)**:
   ```env
   VITE_API_URL=http://localhost:5000/api/v1
   VITE_SOCKET_URL=http://localhost:5000
   ```

---

## Development Commands

Run the frontend and backend in separate terminal windows:

### Backend Development Server
```bash
cd backend
npm install --legacy-peer-deps
npm run dev
```

### Frontend Development Server
```bash
cd frontend
npm install
npm run dev
```

### Production Build
- **Frontend Build**:
  ```bash
  cd frontend
  npm run build
  ```
- **Backend Verification**:
  ```bash
  cd backend
  node -c src/server.js
  ```

