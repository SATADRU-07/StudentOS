# StudentOS

**Your college. One workspace.**

StudentOS is an intelligent student productivity operating system combining academics, attendance, assignments, examination preparation, AI-powered studying, projects, internships, and personal productivity.

## Current Stage

**Phase 1 — Foundation**

This phase establishes the clean Next.js App Router architecture, TypeScript strict setup, Tailwind CSS v4 design tokens, StudentOS dark theme palette, reusable UI primitives, and an initial responsive workspace foundation with loading and empty-state patterns.

## Tech Stack

- **Framework:** Next.js 16 (App Router)
- **UI:** React 19, TypeScript, Tailwind CSS v4 (`@tailwindcss/turbopack`)
- **Icons & Motion:** Lucide React, Framer Motion
- **Utilities:** `clsx`, `tailwind-merge`

> Note: Tailwind CSS v4 uses CSS-first configuration via `@theme inline` in `app/globals.css` and `styles/tokens.css`, so a separate `tailwind.config.*` file is not required.

## Project Structure

```text
├── app/                # App Router layout, global CSS, loading & pages
├── components/
│   ├── ui/             # Reusable dark-themed primitives (Card, Badge, Button, Skeleton, EmptyState)
│   ├── layout/         # Workspace shell and structural navigation chrome
│   ├── dashboard/      # Introductory workspace placeholder & state views
│   └── shared/         # Shared brand marks and section headers
├── configuration/      # Typed app & environment configuration
├── hooks/              # Reusable React hooks
├── lib/                # Class utilities and core brand constants
├── public/             # Static assets & SVG brand marks
├── services/           # Data/service boundaries
├── styles/             # CSS design system variables, textures, scrollbars & animations
└── types/              # Shared TypeScript interfaces
```

## Local Development

```bash
npm install
npm run dev
```

Open [https://studentos-liard.vercel.app/]((https://studentos-liard.vercel.app/)) in your browser.

### Available Scripts

- `npm run dev` — Start the Next.js development server on port 3000
- `npm run build` — Create an optimized production build
- `npm run start` — Serve the production build
- `npm run lint` — Run ESLint checks
- `npm run typecheck` — Run TypeScript compiler type checks (`tsc --noEmit`)
