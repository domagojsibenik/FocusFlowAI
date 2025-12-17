# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start development server (http://localhost:3000)
npm run build    # Build for production
npm run lint     # Run ESLint
npm run start    # Start production server
```

## Architecture

### Tech Stack
- **Framework**: Next.js 16 with App Router (React 19)
- **Styling**: Tailwind CSS 4 with shadcn/ui (new-york style)
- **Backend**: Supabase (auth, database, real-time subscriptions)
- **Forms**: react-hook-form with zod validation

### Project Structure

**Route Groups**:
- `src/app/(auth)/` - Authentication pages (login, signup, verify, onboarding) with dark theme layout
- `src/app/(dashboard)/` - Protected dashboard pages with sidebar layout
- `src/app/auth/callback/` - OAuth callback handler

**Supabase Integration** (`src/lib/supabase/`):
- `client.ts` - Browser client for client components
- `server.ts` - Server client for server components/actions
- `middleware.ts` - Session refresh and route protection logic
- `types.ts` - TypeScript types for database tables (Profile, Task)

**Authentication Flow**:
- Middleware (`src/middleware.ts`) handles session refresh and redirects
- Protected routes: `/dashboard`, `/calendar`, `/tasks`
- Auth routes redirect to dashboard if already authenticated
- New users must complete onboarding before accessing dashboard

**Database Schema** (`supabase/schema.sql`):
- `profiles` - Extends auth.users (id, email, full_name, avatar_url, auth_method, onboarding_completed)
- `tasks` - User tasks with scheduling (title, description, date, start_time, duration_minutes, priority 0-3, labels, is_scheduled, is_completed, color)
- RLS enabled on all tables - users can only access their own data

### Key Patterns

**Task Management**:
- `useTasks` hook (`src/hooks/use-tasks.ts`) provides CRUD operations with real-time Supabase subscriptions
- Tasks have random pastel colors assigned on creation
- Priority levels: 0=none, 1=!, 2=!!, 3=!!!

**UI Components**:
- shadcn/ui components in `src/components/ui/`
- Dashboard-specific components in `src/components/dashboard/`
- Add new shadcn components: `npx shadcn@latest add <component-name>`

### Environment Variables

Required in `.env.local`:
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```
