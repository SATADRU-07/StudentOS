# StudentOS Supabase Setup

## 1. Environment Variables
Copy `.env.example` to `.env.local` in the project root and populate:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-only, never exposed to client code)

## 2. Apply Database Migrations
Run the SQL migrations in order inside your Supabase SQL Editor (or via `supabase db push` if linked with the Supabase CLI):
1. `supabase/migrations/0001_initial_schema.sql`
2. `supabase/migrations/0002_rls_and_storage.sql`

## 3. Configure Auth Redirect URLs
In **Supabase Dashboard → Authentication → URL Configuration**:
- Site URL: `http://localhost:3000`
- Redirect URLs:
  - `http://localhost:3000/auth/callback`
  - `http://localhost:3000/reset-password`

If enabling Google OAuth, configure your Google Client ID/Secret in **Authentication → Providers → Google** and set `NEXT_PUBLIC_SUPABASE_GOOGLE_ENABLED=true` in `.env.local`.
