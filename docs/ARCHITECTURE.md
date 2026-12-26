# StudentOS Architecture Overview

StudentOS is a Next.js App Router application backed by Supabase for authentication and data persistence.

## Core Layers

- **App Router (`app/`)**: Server and client routes for onboarding, dashboard, timetable, and AI tools.
- **UI Components (`components/`)**: Reusable interface primitives and feature-specific views.
- **Services & Lib (`services/`, `lib/`)**: Supabase client/server/proxy helpers and API integrations.
- **State & Hooks (`context/`, `hooks/`)**: Client-side state management and custom React hooks.
