# EMSCV — Complete CV Form Management System

Full-stack CV Application & Admin Management System built with **React + Vite + Tailwind CSS**, **Node.js + Express**, and **Supabase (PostgreSQL, Auth, Realtime)**.

## Features
- **Public Google Forms-style Application Page (`/`)**: Light pink (`#FCE7E7`) background, English + Khmer bilingual labels, red `#FF0000` Submit button with loading state, client + server validation, and duplicate Applicant ID protection.
- **Automatic ID & Cambodia Timezone**: Concurrency-safe PostgreSQL sequence (`CV-2026-0001`, never reused) and automatic `Asia/Phnom_Penh` (`DD/MM/YYYY` and `HH:mm:ss`) timestamps preserved on edits.
- **Realtime Dark Purple Admin Dashboard (`/admin`)**: Instant Supabase Realtime notifications with sound toggle, live connection status, and 6 real-time KPI cards.
- **Application Management**: Search, filter (Gender, Play Time, Status, Date), sort, paginate, view, edit, approve/reject/under-review, delete, and individual PDF export.
- **Attendance Management**: Check-in, check-out, interview start/end, duration calculation, and duplicate check-in prevention.
- **Dynamic Form Builder**: Add/edit/reorder/delete custom questions with historical answer preservation.
- **Reports & Exports**: Daily, Weekly, and Monthly reports with PDF, Excel (`.xlsx`), and Print support.

## Local Development Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure Supabase**:
   - Create a new Supabase project.
   - Open the **SQL Editor** in Supabase and run `supabase/migrations/001_initial_schema.sql`.
   - Create an Admin user in **Authentication → Users** (e.g. `admin@example.com`).
   - Insert that user's UUID into `public.admin_users`:
     ```sql
     INSERT INTO public.admin_users (id, email, full_name, role)
     VALUES ('<USER-UUID-FROM-AUTH>', 'admin@example.com', 'Super Admin', 'super_admin');
     ```

3. **Environment Variables**:
   - Copy `.env.example` to `.env` and fill in your Supabase URL, Anon Key, and Service Role Key.

4. **Run Development Servers**:
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000/api/health`

## Production Deployment

### 1. Database (Supabase)
- Ensure `001_initial_schema.sql` has been executed and Realtime is enabled for `public.applications`.

### 2. Backend (Render)
- Create a new **Web Service** on Render connected to this repository.
- **Build Command**: `npm install`
- **Start Command**: `npm start`
- **Environment Variables**:
  - `NODE_ENV=production`
  - `PORT=5000`
  - `CLIENT_URL=https://your-vercel-app.vercel.app`
  - `SUPABASE_URL=...`
  - `SUPABASE_ANON_KEY=...`
  - `SUPABASE_SERVICE_ROLE_KEY=...`

### 3. Frontend (Vercel)
- Import this repository into Vercel.
- **Framework Preset**: Vite
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variables**:
  - `VITE_SUPABASE_URL=...`
  - `VITE_SUPABASE_ANON_KEY=...`
  - `VITE_API_URL=https://your-render-backend.onrender.com/api`
