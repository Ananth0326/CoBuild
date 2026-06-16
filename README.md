# CoBuild - Real-Time Collaborative Project Workspace

CoBuild is a high-fidelity collaboration platform designed for developers, founders, and hackathon teams. It serves as an active builder matchmaking hub and real-time workspace featuring project discovery, candidate screening, real-time WebSockets communication, protected file sharing, and builder reputation metrics.

---

## 🚀 Key Architectural Features

### 1. Workspace Project Switcher
An elegant dropdown selector next to the project title in the workspace header lets leads and collaborators switch workspaces instantly. Selecting another project swaps out the active team members, file directory, chat room, and project roadmap dynamically without causing full page reloads.

### 2. Global Activity Tracking (`last_active_at`)
* Every authenticated API request updates the user's `last_active_at` timestamp globally via a FastAPI dependency layer.
* Activity is also logged dynamically when users send real-time WebSocket chat messages or upload project assets.
* Provides a global audit log of member activity rather than room-isolated tracking.

### 3. "Mark Ghosted" Inactivity Rules
* Leads can only mark team members as **Ghosted** if the member has been globally inactive for **7 or more consecutive days** (`now - user.last_active_at >= 7 days`).
* Ghosting is strictly locked on both the frontend and backend if a user has a pending **Release Request** to prevent malicious administrative actions.

### 4. Protected Workspace Files
* Shared chat files are stored in a secure, private `uploads/` directory on the server instead of public static folders.
* Attachments are served via the authenticated endpoint `GET /api/v1/chat/{project_id}/files/{filename}`.
* Requests are rejected with a `403 Forbidden` error if the user is not an active team member or the project lead.

### 5. Builder Reputation Engine
* Builder profiles display a dynamic **Reliability Score** (radial progress wheel) computed automatically as:
  $$\text{Reliability (\%)} = \frac{\text{Completed Projects} + \text{Released Projects}}{\text{Completed Projects} + \text{Released Projects} + \text{Ghosted Projects}} \times 100$$
* Statistics auto-increment when projects complete (for all active members and the lead), or when a lead confirms a release/ghosting, broadcasting instantaneous updates via WebSockets.

---

## 🛠 Tech Stack

* **Backend**: FastAPI, PostgreSQL, SQLAlchemy (ORM), Alembic (migrations), WebSockets, PyJWT, Uvicorn.
* **Frontend**: React, TypeScript, Axios, TailwindCSS (for base setup) / Vanilla CSS transitions.
* **Deployment**: Docker, Docker Compose.

---

## 📂 Core Database Schema & Models

* **User (`users`)**: Authenticated account profile. Tracks email, full name, GitHub metadata, and global activity (`last_active_at`).
* **Profile (`profiles`)**: Enriched biography details, manual skills list, location metadata, and accountability counters (`completed_projects`, `released_projects`, `ghosted_projects`).
* **Project (`projects`)**: Shared team projects. Tracks description, tech stack, required roles, completion progress percentage, and recruitment status.
* **TeamMembership (`team_memberships`)**: Links users to projects they are working on (states: `working`, `release_requested`, `ghosted`, `released`, `completed`).
* **JoinRequest (`join_requests`)**: Applications submitted by candidates to join projects. Tracks status (`pending`, `accepted`, `rejected`, `withdrawn`) and feedback comments.
* **ChatMessage (`chat_messages`)**: Real-time room messages log. Links to message text or private uploads attachment schemas.

---

## 🔧 Local Development & Deployment

### Run with Docker Compose (Recommended)
Launch the entire multi-container stack (PostgreSQL database, FastAPI backend, and React build server) with one command:
```powershell
docker compose up -d --build
```
* **Frontend Port**: `http://localhost:4173`
* **Backend Port**: `http://localhost:8000`

---

### Run Manually

#### 1. Setup Backend
Copy `.env.example` to `.env` and configure settings:
```ini
DATABASE_URL=postgresql://cobuild_user:cobuild_pass@localhost:5432/cobuild
SECRET_KEY=your-secret-jwt-signing-key
FRONTEND_URL=http://localhost:4173
```
Install dependencies and run the server:
```powershell
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

#### 2. Setup Frontend
Install Node packages and run the dev server:
```powershell
cd frontend
npm install
npm run dev
```
By default, the Vite development proxy maps routing calls to `http://localhost:8000`.
