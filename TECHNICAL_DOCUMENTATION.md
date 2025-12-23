# Planir.ai - Technical Documentation

> **Purpose**: This document provides complete system documentation for developers joining the project. It covers database schema, authentication flows, AI integration, frontend architecture, and critical data flows.

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Database Architecture](#2-database-architecture)
3. [Backend & Logic Layer](#3-backend--logic-layer)
4. [Frontend Architecture](#4-frontend-architecture)
5. [Critical Data Flows](#5-critical-data-flows)
6. [Configuration & Setup](#6-configuration--setup)
7. [Security Model](#7-security-model)
8. [Development Workflow](#8-development-workflow)

---

## 1. System Overview

### 1.1 High-Level Architecture

```mermaid
graph TB
    subgraph "Client Browser"
        UI[Next.js 16 Frontend<br/>React 19 + Tailwind CSS]
        Auth[Auth Components<br/>Login/Signup/Verify]
        Dashboard[Dashboard Components<br/>Calendar + Inbox + Nalp]
    end

    subgraph "Supabase Backend"
        AuthService[Supabase Auth<br/>Email OTP + Google OAuth]
        PostgreSQL[(PostgreSQL Database<br/>profiles + tasks)]
        Realtime[Supabase Realtime<br/>WebSocket Subscriptions]
        EdgeFunc[Edge Function<br/>nalp-brain]
    end

    subgraph "External Services"
        Google[Google OAuth Provider]
        Gemini[Google Gemini 2.5 Flash<br/>AI Model]
    end

    UI -->|Auth Requests| AuthService
    UI -->|CRUD Operations| PostgreSQL
    UI -->|Real-time Updates| Realtime
    Dashboard -->|AI Chat| EdgeFunc

    AuthService -->|OAuth Flow| Google
    EdgeFunc -->|AI Requests| Gemini

    PostgreSQL -.->|Push Changes| Realtime
    Realtime -.->|WebSocket Events| UI
```

### 1.2 Technology Stack

| Layer | Technology | Version | Purpose |
|-------|-----------|---------|---------|
| **Frontend Framework** | Next.js | 16.0.10 | App Router, Server Components, React 19 |
| **UI Library** | React | 19.2.1 | Component rendering |
| **Styling** | Tailwind CSS | 4.0 | Utility-first CSS |
| **Component Library** | shadcn/ui | Latest | Radix UI + Tailwind components |
| **Calendar** | react-big-calendar | Latest | Drag-and-drop calendar UI |
| **Form Handling** | react-hook-form | 7.54.2 | Form state management |
| **Validation** | Zod | 4.2.1 | Schema validation |
| **Backend** | Supabase | Latest | Auth, Database, Realtime, Edge Functions |
| **Database** | PostgreSQL | 15+ | Relational database via Supabase |
| **Edge Runtime** | Deno | Latest | Serverless functions |
| **AI Model** | Google Gemini | 2.5 Flash | Natural language processing |
| **Icons** | lucide-react | Latest | Icon library |
| **Date Utils** | date-fns | Latest | Date manipulation |

### 1.3 Project Structure

```
planir_ai/
├── src/
│   ├── app/                          # Next.js App Router
│   │   ├── (auth)/                   # Auth route group (dark theme)
│   │   │   ├── login/                # Email/Google login
│   │   │   ├── signup/               # Email/Google signup
│   │   │   ├── verify/               # OTP verification
│   │   │   └── onboarding/           # New user onboarding
│   │   ├── (dashboard)/              # Dashboard route group
│   │   │   └── dashboard/
│   │   │       ├── page.tsx          # Calendar + Inbox view
│   │   │       ├── tasks/            # All tasks table
│   │   │       ├── upcoming/         # Upcoming tasks
│   │   │       └── settings/         # User settings
│   │   ├── auth/callback/            # OAuth callback handler
│   │   └── actions/auth.ts           # Server actions
│   ├── components/
│   │   ├── ui/                       # shadcn/ui components
│   │   ├── dashboard/                # Dashboard-specific
│   │   │   ├── app-sidebar.tsx
│   │   │   ├── calendar.tsx          # Main calendar
│   │   │   ├── task-inbox.tsx        # Unscheduled tasks
│   │   │   ├── task-modal.tsx        # Task edit dialog
│   │   │   └── nalp-chat.tsx         # AI assistant
│   │   └── landing/                  # Landing page
│   ├── hooks/
│   │   └── use-tasks.ts              # Task CRUD + realtime
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts             # Browser client
│   │   │   ├── server.ts             # Server client
│   │   │   ├── admin.ts              # Admin client
│   │   │   └── types.ts              # DB types
│   │   └── utils.ts
│   └── middleware.ts                 # Route protection
├── supabase/
│   ├── schema.sql                    # Database schema
│   ├── add_color.sql                 # Migration
│   └── functions/
│       └── nalp-brain/index.ts       # AI Edge Function
└── public/                           # Static assets
```

---

## 2. Database Architecture

### 2.1 Database Schema

The application uses PostgreSQL via Supabase with **Row Level Security (RLS)** enabled on all tables.

#### Table: `profiles`

**Purpose**: Extends Supabase's `auth.users` table with application-specific user data.

**Schema**:

```sql
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  auth_method TEXT NOT NULL CHECK (auth_method IN ('email', 'google')),
  onboarding_completed BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Columns**:

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| `id` | UUID | No | - | Primary key, references `auth.users(id)` |
| `email` | TEXT | No | - | User's email address |
| `full_name` | TEXT | Yes | NULL | User's display name |
| `avatar_url` | TEXT | Yes | NULL | Profile picture URL |
| `auth_method` | TEXT | No | - | Authentication method: `'email'` or `'google'` |
| `onboarding_completed` | BOOLEAN | No | `false` | Whether user has completed onboarding |
| `created_at` | TIMESTAMPTZ | No | `NOW()` | Record creation timestamp |
| `updated_at` | TIMESTAMPTZ | No | `NOW()` | Record last update timestamp |

**Triggers**:

1. **Auto-creation on signup**:
   ```sql
   CREATE TRIGGER on_auth_user_created
     AFTER INSERT ON auth.users
     FOR EACH ROW
     EXECUTE FUNCTION public.handle_new_user();
   ```
   - Automatically creates a profile when a user signs up
   - Sets `auth_method` based on OAuth provider or defaults to `'email'`
   - Sets `email` from `auth.users.email`

2. **Auto-update timestamp**:
   ```sql
   CREATE TRIGGER update_profiles_updated_at
     BEFORE UPDATE ON profiles
     FOR EACH ROW
     EXECUTE FUNCTION public.update_updated_at_column();
   ```

**RLS Policies**:

```sql
-- Users can read only their own profile
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

-- Users can update only their own profile
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- Users can insert only their own profile
CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);
```

---

#### Table: `tasks`

**Purpose**: Stores user tasks with scheduling, priority, and organization features.

**Schema**:

```sql
CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,

  -- Task Details
  title TEXT NOT NULL,
  description TEXT,

  -- Scheduling
  date DATE,                          -- YYYY-MM-DD format
  start_time TIME,                    -- HH:MM:SS format (24-hour)
  duration_minutes INTEGER DEFAULT 30,
  is_scheduled BOOLEAN DEFAULT false,

  -- Status & Priority
  is_completed BOOLEAN DEFAULT false,
  priority INTEGER DEFAULT 0 CHECK (priority BETWEEN 0 AND 3),

  -- Organization
  labels TEXT[] DEFAULT '{}',
  color TEXT DEFAULT '#93c5fd',       -- Pastel color hex

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Columns**:

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| `id` | UUID | No | `gen_random_uuid()` | Primary key |
| `user_id` | UUID | No | - | Foreign key to `profiles(id)` |
| `title` | TEXT | No | - | Task title (max 255 chars typically) |
| `description` | TEXT | Yes | NULL | Optional detailed description |
| `date` | DATE | Yes | NULL | Scheduled date (YYYY-MM-DD) |
| `start_time` | TIME | Yes | NULL | Scheduled start time (HH:MM:SS, 24-hour) |
| `duration_minutes` | INTEGER | No | 30 | Task duration in minutes |
| `is_scheduled` | BOOLEAN | No | `false` | Whether task is on calendar |
| `is_completed` | BOOLEAN | No | `false` | Completion status |
| `priority` | INTEGER | No | 0 | Priority: 0=none, 1=!, 2=!!, 3=!!! |
| `labels` | TEXT[] | No | `'{}'` | Array of label strings |
| `color` | TEXT | No | `'#93c5fd'` | Hex color code (pastel) |
| `created_at` | TIMESTAMPTZ | No | `NOW()` | Creation timestamp |
| `updated_at` | TIMESTAMPTZ | No | `NOW()` | Last update timestamp |

**Indexes** (for query performance):

```sql
CREATE INDEX idx_tasks_user_id ON tasks(user_id);
CREATE INDEX idx_tasks_date ON tasks(date);
CREATE INDEX idx_tasks_is_scheduled ON tasks(is_scheduled);
CREATE INDEX idx_tasks_is_completed ON tasks(is_completed);
```

**Priority Levels**:

- `0` = No priority (default)
- `1` = Low priority (displayed as `!`)
- `2` = Medium priority (displayed as `!!`)
- `3` = High priority (displayed as `!!!`)

**Task Colors**:

Ten predefined pastel colors randomly assigned on creation:

```typescript
const TASK_COLORS = [
  '#bfdbfe', // blue
  '#bbf7d0', // green
  '#fde68a', // yellow
  '#fed7aa', // orange
  '#fbcfe8', // pink
  '#ddd6fe', // purple
  '#cffafe', // cyan
  '#fecaca', // red
  '#ecfccb', // lime
  '#ede9fe'  // violet
];
```

**Triggers**:

```sql
CREATE TRIGGER update_tasks_updated_at
  BEFORE UPDATE ON tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
```

**RLS Policies**:

```sql
-- Users can read only their own tasks
CREATE POLICY "Users can view own tasks"
  ON tasks FOR SELECT
  USING (auth.uid() = user_id);

-- Users can insert only their own tasks
CREATE POLICY "Users can insert own tasks"
  ON tasks FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update only their own tasks
CREATE POLICY "Users can update own tasks"
  ON tasks FOR UPDATE
  USING (auth.uid() = user_id);

-- Users can delete only their own tasks
CREATE POLICY "Users can delete own tasks"
  ON tasks FOR DELETE
  USING (auth.uid() = user_id);
```

---

### 2.2 Database Relationships

```mermaid
erDiagram
    auth_users ||--o| profiles : "extends"
    profiles ||--o{ tasks : "owns"

    auth_users {
        uuid id PK
        string email
        jsonb app_metadata
        jsonb user_metadata
    }

    profiles {
        uuid id PK,FK
        text email
        text full_name
        text avatar_url
        text auth_method
        boolean onboarding_completed
        timestamptz created_at
        timestamptz updated_at
    }

    tasks {
        uuid id PK
        uuid user_id FK
        text title
        text description
        date date
        time start_time
        integer duration_minutes
        boolean is_scheduled
        boolean is_completed
        integer priority
        text[] labels
        text color
        timestamptz created_at
        timestamptz updated_at
    }
```

**Relationship Details**:

1. **`auth.users` → `profiles`** (1:1)
   - `profiles.id` references `auth.users.id`
   - Cascade delete: Deleting user removes profile
   - Auto-created via trigger on signup

2. **`profiles` → `tasks`** (1:many)
   - `tasks.user_id` references `profiles.id`
   - Cascade delete: Deleting profile removes all tasks
   - Enforced by RLS: Users can only access own tasks

---

### 2.3 Row Level Security (RLS)

**Purpose**: Enforces data isolation at the database level. Users cannot access other users' data, even with direct SQL queries.

**How it works**:

1. Every query includes `auth.uid()` which returns the authenticated user's ID
2. RLS policies filter rows based on `auth.uid() = user_id` or `auth.uid() = id`
3. Policies apply to ALL queries (including admin queries), except service role queries

**Security Implications**:

- **Frontend cannot bypass RLS**: Even if a malicious user modifies client-side code, PostgreSQL enforces policies
- **Service role bypasses RLS**: Admin client uses `SUPABASE_SERVICE_ROLE_KEY` to bypass policies (used ONLY for checking user existence during auth)
- **Anonymous key has RLS**: Client uses `NEXT_PUBLIC_SUPABASE_ANON_KEY` which respects RLS

**Example RLS in Action**:

```typescript
// User A (id: '123') makes this query:
await supabase.from('tasks').select('*');

// PostgreSQL executes:
SELECT * FROM tasks WHERE user_id = '123';
// Returns only tasks owned by User A

// User B (id: '456') makes the same query:
await supabase.from('tasks').select('*');

// PostgreSQL executes:
SELECT * FROM tasks WHERE user_id = '456';
// Returns only tasks owned by User B
```

---

## 3. Backend & Logic Layer

### 3.1 Edge Function: `nalp-brain`

**Location**: `supabase/functions/nalp-brain/index.ts`

**Purpose**: AI-powered natural language task management using Google Gemini 2.5 Flash.

#### 3.1.1 Endpoint

```
POST {SUPABASE_URL}/functions/v1/nalp-brain
Authorization: Bearer {USER_ACCESS_TOKEN}
```

#### 3.1.2 Request Payload

```typescript
interface NalpRequest {
  message: string;          // User's natural language message
  currentTasks: Task[];     // All user tasks for context
  currentDate: string;      // ISO timestamp (e.g., "2025-12-22T14:30:00Z")
}

interface Task {
  id: string;
  title: string;
  description?: string;
  date?: string;            // YYYY-MM-DD
  start_time?: string;      // HH:MM:SS
  duration_minutes?: number;
  priority?: number;        // 0-3
  is_completed?: boolean;
  is_scheduled?: boolean;
  labels?: string[];
  color?: string;
}
```

**Example Request**:

```json
{
  "message": "Schedule a team meeting tomorrow at 2pm for 1 hour",
  "currentTasks": [
    {
      "id": "abc-123",
      "title": "Review PRs",
      "date": "2025-12-22",
      "start_time": "10:00:00",
      "duration_minutes": 30,
      "priority": 1,
      "is_completed": false,
      "is_scheduled": true
    }
  ],
  "currentDate": "2025-12-22T14:30:00Z"
}
```

#### 3.1.3 Response Format

```typescript
interface NalpResponse {
  assistantReply: string;   // Friendly conversational response
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'NONE';

  // For batch task creation
  tasks?: Array<{
    title: string;
    description?: string;
    date?: string;          // YYYY-MM-DD
    start_time?: string;    // HH:MM:SS
    duration_minutes?: number;
    priority?: number;
  }>;

  // For single CREATE/UPDATE/DELETE
  payload?: {
    // CREATE fields
    title?: string;
    description?: string;
    date?: string;
    start_time?: string;
    duration_minutes?: number;
    priority?: number;

    // UPDATE/DELETE fields
    originalTaskId?: string;
    updates?: Partial<Task>;
  };
}
```

**Example Response (CREATE)**:

```json
{
  "assistantReply": "Got it! I've scheduled a team meeting for tomorrow at 2pm for 1 hour.",
  "action": "CREATE",
  "payload": {
    "title": "Team Meeting",
    "description": "Weekly team sync",
    "date": "2025-12-23",
    "start_time": "14:00:00",
    "duration_minutes": 60,
    "priority": 1
  }
}
```

**Example Response (UPDATE)**:

```json
{
  "assistantReply": "Done! I've moved your PR review to 3pm.",
  "action": "UPDATE",
  "payload": {
    "originalTaskId": "abc-123",
    "updates": {
      "start_time": "15:00:00"
    }
  }
}
```

#### 3.1.4 Processing Flow

```mermaid
sequenceDiagram
    participant Client as NalpChat Component
    participant EdgeFn as nalp-brain Edge Function
    participant Gemini as Google Gemini 2.5 Flash
    participant DB as Supabase Database

    Client->>EdgeFn: POST /nalp-brain<br/>{message, currentTasks, currentDate}

    EdgeFn->>EdgeFn: Extract user context<br/>Build system prompt

    EdgeFn->>Gemini: Generate Content<br/>(JSON response mode)

    Note over Gemini: Analyzes message + context<br/>Parses dates/times<br/>Fuzzy matches existing tasks

    Gemini-->>EdgeFn: JSON response<br/>{assistantReply, action, payload/tasks}

    EdgeFn-->>Client: Return response

    Client->>DB: Execute action<br/>(INSERT/UPDATE/DELETE)

    DB-->>Client: Realtime update
```

#### 3.1.5 Gemini Configuration

```typescript
const model = genAI.getGenerativeModel({
  model: "gemini-2.0-flash-exp",
  generationConfig: {
    temperature: 0.3,              // Low = deterministic
    maxOutputTokens: 2048,
    responseMimeType: "application/json",  // JSON mode
    responseSchema: nalpResponseSchema     // Enforces structure
  }
});
```

**System Prompt Summary**:

1. **Role**: AI assistant named "Nalp" for task management
2. **Context**: Receives user's current tasks and current date/time
3. **Date Parsing**: Converts "tomorrow", "next Friday", "in 2 hours" to exact dates/times
4. **Task Matching**: Fuzzy matches task titles for UPDATE/DELETE actions
5. **Action Rules**:
   - `CREATE`: New task creation (single or batch)
   - `UPDATE`: Modify existing task (requires `originalTaskId`)
   - `DELETE`: Remove task (requires `originalTaskId`)
   - `NONE`: Conversational reply only
6. **Response Format**: MUST return valid JSON (no markdown)
7. **Date/Time Format**:
   - Dates: `YYYY-MM-DD` (ISO 8601)
   - Times: `HH:MM:SS` (24-hour format)
8. **Priority Inference**: Detects urgency keywords ("urgent" → priority 3, "important" → 2, etc.)

**Example System Prompt Excerpt**:

```
You are Nalp, an AI assistant for task management. Analyze the user's message and their current tasks.

Current Date/Time: 2025-12-22T14:30:00Z
User's Tasks: [{"id": "abc-123", "title": "Review PRs", ...}]

Rules:
- For dates: "tomorrow" = 2025-12-23, "next Friday" = 2025-12-27
- For times: "2pm" = "14:00:00", "in 2 hours" = "16:30:00"
- Fuzzy match task titles for UPDATE/DELETE (e.g., "review" matches "Review PRs")
- Return ONLY valid JSON, no markdown formatting

Response Schema: { assistantReply, action, payload/tasks }
```

#### 3.1.6 Error Handling

**Edge Function Errors**:

```typescript
try {
  const result = await model.generateContent(prompt);
  const jsonResponse = JSON.parse(result.response.text());
  return new Response(JSON.stringify(jsonResponse), { status: 200 });
} catch (error) {
  return new Response(
    JSON.stringify({
      assistantReply: "I encountered an error processing your request.",
      action: "NONE"
    }),
    { status: 500 }
  );
}
```

**Client-Side Error Handling**:

```typescript
try {
  const response = await fetch('/functions/v1/nalp-brain', {...});
  if (!response.ok) throw new Error('Edge function failed');
  const data = await response.json();
  // Execute action...
} catch (error) {
  console.error('Nalp error:', error);
  // Display error message to user
}
```

---

### 3.2 Authentication Implementation

#### 3.2.1 Authentication Methods

**1. Email OTP (Magic Link)**

- **Flow**: User enters email → Receives 6-digit OTP → Verifies OTP → Logged in
- **Provider**: Supabase Auth (built-in email OTP)
- **Advantages**: No password management, secure, user-friendly

**2. Google OAuth**

- **Flow**: User clicks "Continue with Google" → Google consent screen → OAuth callback → Logged in
- **Provider**: Google OAuth 2.0 via Supabase
- **Advantages**: Fast onboarding, trusted provider, single sign-on

#### 3.2.2 Authentication Flow Diagrams

##### Email OTP Signup Flow

```mermaid
sequenceDiagram
    participant User
    participant SignupPage as /signup
    participant ServerAction as requestSignupOtp
    participant AdminClient as Supabase Admin
    participant AuthService as Supabase Auth
    participant VerifyPage as /verify
    participant OnboardingPage as /onboarding

    User->>SignupPage: Enter email
    SignupPage->>ServerAction: requestSignupOtp(email)

    ServerAction->>AdminClient: listUsers(email)

    alt User exists (any auth method)
        AdminClient-->>ServerAction: User found
        ServerAction-->>SignupPage: Error: "Account exists"
    else User doesn't exist
        AdminClient-->>ServerAction: No user found
        ServerAction->>AuthService: signInWithOtp(email, type='signup')
        AuthService-->>ServerAction: OTP sent
        ServerAction-->>SignupPage: Success

        SignupPage->>SignupPage: Store email + authType in sessionStorage
        SignupPage->>VerifyPage: Redirect

        User->>VerifyPage: Enter 6-digit OTP
        VerifyPage->>AuthService: verifyOtp(email, token, type='signup')

        alt OTP valid
            AuthService-->>VerifyPage: Session created
            AuthService->>AdminClient: Create user in auth.users
            AdminClient->>AdminClient: Trigger: on_auth_user_created
            AdminClient->>AdminClient: Create profile (auth_method='email')

            VerifyPage->>VerifyPage: Check onboarding_completed
            VerifyPage->>OnboardingPage: Redirect (new user)

            User->>OnboardingPage: Enter full name
            OnboardingPage->>AdminClient: Update profile<br/>(full_name, onboarding_completed=true)
            OnboardingPage->>User: Redirect to /dashboard
        else OTP invalid
            AuthService-->>VerifyPage: Error: "Invalid OTP"
        end
    end
```

##### Email OTP Login Flow

```mermaid
sequenceDiagram
    participant User
    participant LoginPage as /login
    participant ServerAction as requestLoginOtp
    participant AdminClient as Supabase Admin
    participant AuthService as Supabase Auth
    participant VerifyPage as /verify

    User->>LoginPage: Enter email
    LoginPage->>ServerAction: requestLoginOtp(email)

    ServerAction->>AdminClient: listUsers(email)

    alt User exists + auth_method='google'
        AdminClient-->>ServerAction: User found (Google)
        ServerAction-->>LoginPage: Error: "Please use Google Login"
    else User exists + auth_method='email' OR doesn't exist
        AdminClient-->>ServerAction: Email user or no user
        ServerAction->>AuthService: signInWithOtp(email, type='magiclink')
        AuthService-->>ServerAction: OTP sent (or silently ignores if no user)
        ServerAction-->>LoginPage: Success (always success for security)

        LoginPage->>LoginPage: Store email + authType in sessionStorage
        LoginPage->>VerifyPage: Redirect

        User->>VerifyPage: Enter 6-digit OTP
        VerifyPage->>AuthService: verifyOtp(email, token, type='magiclink')

        alt OTP valid + user exists
            AuthService-->>VerifyPage: Session created
            VerifyPage->>User: Redirect to /dashboard
        else OTP invalid OR user doesn't exist
            AuthService-->>VerifyPage: Error: "Invalid OTP"
        end
    end
```

##### Google OAuth Flow

```mermaid
sequenceDiagram
    participant User
    participant LoginPage as /login
    participant Supabase as Supabase Auth
    participant Google as Google OAuth
    participant Callback as /auth/callback
    participant Onboarding as /onboarding
    participant Dashboard as /dashboard

    User->>LoginPage: Click "Continue with Google"
    LoginPage->>Supabase: signInWithOAuth(provider='google')
    Supabase->>Google: Redirect to Google consent screen

    User->>Google: Grant permissions
    Google->>Callback: Redirect with OAuth code

    Callback->>Supabase: exchangeCodeForSession(code)

    alt New user (first time OAuth)
        Supabase->>Supabase: Create user in auth.users
        Supabase->>Supabase: Trigger: on_auth_user_created
        Supabase->>Supabase: Create profile (auth_method='google')
        Supabase-->>Callback: Session + profile

        Callback->>Callback: Check onboarding_completed = false
        Callback->>Onboarding: Redirect

        User->>Onboarding: Enter full name
        Onboarding->>Supabase: Update profile<br/>(full_name, onboarding_completed=true)
        Onboarding->>Dashboard: Redirect
    else Existing user
        Supabase-->>Callback: Session + profile
        Callback->>Callback: Check onboarding_completed = true
        Callback->>Dashboard: Redirect
    end
```

#### 3.2.3 Identity Separation (Critical Security)

**Problem**: Prevent users from mixing authentication methods for the same email address.

**Scenario to Prevent**:
1. User signs up with Google OAuth (email: user@example.com)
2. Same user tries to login with Email OTP (email: user@example.com)
3. System creates duplicate account OR allows auth method switching
4. **Result**: Data corruption, security vulnerability

**Solution**: Use Admin Client to check existing auth methods before allowing auth.

**Implementation**:

```typescript
// src/lib/supabase/admin.ts
import { createClient } from '@supabase/supabase-js';

export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,  // Bypasses RLS
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    }
  );
}
```

```typescript
// src/app/actions/auth.ts
export async function requestSignupOtp(email: string) {
  const adminClient = createAdminClient();

  // Check if user exists with ANY auth method
  const { data: existingUsers } = await adminClient.auth.admin.listUsers();
  const existingUser = existingUsers?.users.find(u => u.email === email);

  if (existingUser) {
    const provider = existingUser.app_metadata?.provider;

    if (provider === 'google') {
      return { error: 'This email is registered with Google. Please use Google Login.' };
    } else if (provider === 'email') {
      return { error: 'Account already exists. Please login instead.' };
    }
  }

  // User doesn't exist, proceed with signup
  const supabase = await createClient();
  await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });

  return { success: true };
}
```

**Key Points**:

1. **Admin Client**: Uses `SUPABASE_SERVICE_ROLE_KEY` to bypass RLS
2. **Check Before Auth**: Always check `auth.admin.listUsers()` before allowing signup/login
3. **Provider Detection**: Check `app_metadata.provider` or `identities[0].provider`
4. **Error Messages**: Inform user which auth method to use
5. **Security**: Service role key NEVER exposed to client (server-only)

---

### 3.3 Supabase Client Architecture

#### 3.3.1 Client Types

**1. Browser Client** (`src/lib/supabase/client.ts`)

```typescript
import { createBrowserClient } from '@supabase/ssr';

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
```

**Usage**:
- Client Components (`'use client'`)
- Browser-side operations
- Cookie-based session management
- Respects RLS policies

**Example**:
```typescript
'use client';
import { createClient } from '@/lib/supabase/client';

export function TaskList() {
  const supabase = createClient();
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    supabase.from('tasks').select('*').then(({ data }) => setTasks(data));
  }, []);

  return <div>{tasks.map(t => <Task key={t.id} {...t} />)}</div>;
}
```

---

**2. Server Client** (`src/lib/supabase/server.ts`)

```typescript
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        }
      }
    }
  );
}
```

**Usage**:
- Server Components
- Server Actions (`'use server'`)
- API Routes
- Middleware
- Respects RLS policies

**Example**:
```typescript
// Server Component
import { createClient } from '@/lib/supabase/server';

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: tasks } = await supabase.from('tasks').select('*');

  return <TaskList tasks={tasks} />;
}
```

---

**3. Admin Client** (`src/lib/supabase/admin.ts`)

```typescript
import { createClient } from '@supabase/supabase-js';

export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,  // Service role key
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    }
  );
}
```

**Usage**:
- **ONLY** in Server Actions (never client-side)
- Bypasses RLS policies
- Admin operations (checking user existence)
- **CRITICAL**: Never expose service role key to client

**Example**:
```typescript
'use server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function checkUserExists(email: string) {
  const adminClient = createAdminClient();
  const { data } = await adminClient.auth.admin.listUsers();
  return data?.users.some(u => u.email === email);
}
```

---

### 3.4 Middleware & Route Protection

**Location**: `src/middleware.ts`

**Purpose**:
1. Refresh Supabase session on every request
2. Protect routes from unauthenticated access
3. Redirect authenticated users away from auth pages

**Implementation**:

```typescript
import { createServerClient } from '@supabase/ssr';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Create response
  let response = NextResponse.next();

  // Create Supabase client with middleware cookie handling
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        }
      }
    }
  );

  // Refresh session
  const { data: { session } } = await supabase.auth.getSession();

  // Protected routes
  const protectedRoutes = ['/dashboard', '/calendar', '/tasks'];
  const isProtectedRoute = protectedRoutes.some(route =>
    pathname.startsWith(route)
  );

  // Auth routes
  const authRoutes = ['/login', '/signup'];
  const isAuthRoute = authRoutes.some(route => pathname.startsWith(route));

  // Redirect logic
  if (isProtectedRoute && !session) {
    // Not authenticated, redirect to login
    return NextResponse.redirect(new URL('/login', request.url));
  }

  if (isAuthRoute && session) {
    // Already authenticated, redirect to dashboard
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
```

**Onboarding Check** (in Dashboard Layout):

```typescript
// src/app/(dashboard)/layout.tsx
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';

export default async function DashboardLayout({ children }) {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('onboarding_completed')
    .eq('id', user.id)
    .single();

  if (!profile?.onboarding_completed) {
    redirect('/onboarding');
  }

  return <>{children}</>;
}
```

---

## 4. Frontend Architecture

### 4.1 Component Tree

```mermaid
graph TB
    Root[Root Layout<br/>fonts + global styles]

    Root --> Landing[Landing Page<br/>/]
    Root --> AuthGroup[Auth Route Group<br/>dark theme layout]
    Root --> DashboardGroup[Dashboard Route Group<br/>sidebar + nalp layout]

    AuthGroup --> Login[/login<br/>Email + Google auth]
    AuthGroup --> Signup[/signup<br/>Email + Google auth]
    AuthGroup --> Verify[/verify<br/>6-digit OTP input]
    AuthGroup --> Onboarding[/onboarding<br/>Name collection]

    DashboardGroup --> DashboardLayout[Dashboard Layout<br/>AppSidebar + NalpChat]

    DashboardLayout --> DashboardPage[/dashboard<br/>Calendar + Inbox]
    DashboardLayout --> TasksPage[/dashboard/tasks<br/>Table view]
    DashboardLayout --> UpcomingPage[/dashboard/upcoming<br/>Card view]
    DashboardLayout --> SettingsPage[/dashboard/settings<br/>User settings]

    DashboardPage --> TaskCalendar[TaskCalendar<br/>react-big-calendar]
    DashboardPage --> TaskInbox[TaskInbox<br/>Unscheduled tasks]

    TaskCalendar --> TaskModal[TaskModal<br/>Edit dialog]
    TaskInbox --> TaskModal

    DashboardLayout --> NalpChat[NalpChat<br/>AI assistant]
```

### 4.2 Key Components

#### 4.2.1 AppSidebar

**Location**: `src/components/dashboard/app-sidebar.tsx`

**Purpose**: Navigation menu and user profile display.

**Features**:
- Logo display
- Navigation items:
  - Inbox (unscheduled tasks)
  - Upcoming (scheduled tasks)
  - All Tasks (table view)
- User profile in footer:
  - Avatar
  - Full name
  - Email
- Settings link

**Implementation**:

```typescript
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader } from '@/components/ui/sidebar';

export function AppSidebar() {
  const supabase = createClient();
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      supabase.from('profiles').select('*').eq('id', user.id).single()
        .then(({ data }) => setProfile(data));
    });
  }, []);

  return (
    <Sidebar>
      <SidebarHeader>{/* Logo */}</SidebarHeader>
      <SidebarContent>{/* Navigation items */}</SidebarContent>
      <SidebarFooter>{/* User profile */}</SidebarFooter>
    </Sidebar>
  );
}
```

---

#### 4.2.2 TaskCalendar

**Location**: `src/components/dashboard/calendar.tsx`

**Purpose**: Interactive drag-and-drop calendar for scheduling tasks.

**Features**:
- **Views**: Work Week, Day
- **Time Range**: 6:00 AM - 10:00 PM
- **Time Slots**: 5-minute intervals
- **Drag & Drop**:
  - Drag tasks from inbox to schedule
  - Drag events within calendar to reschedule
  - Drag event edges to resize duration
- **Event Styling**:
  - Task color background
  - Priority badges (!, !!, !!!)
  - Striped pattern for completed tasks
  - Truncated text with tooltips
- **Interactions**:
  - Click event → Opens TaskModal
  - Click empty slot → Creates new task at that time
  - Drag → Reschedules task
  - Resize → Changes duration

**Implementation Highlights**:

```typescript
import { Calendar, momentLocalizer } from 'react-big-calendar';
import withDragAndDrop from 'react-big-calendar/lib/addons/dragAndDrop';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import 'react-big-calendar/lib/addons/dragAndDrop/styles.css';

const DragAndDropCalendar = withDragAndDrop(Calendar);

export function TaskCalendar({ tasks, onTaskUpdate }) {
  const [optimisticTasks, setOptimisticTasks] = useState(tasks);

  // Convert tasks to calendar events
  const events = optimisticTasks
    .filter(t => t.is_scheduled && t.date && t.start_time)
    .map(task => ({
      id: task.id,
      title: task.title,
      start: new Date(`${task.date}T${task.start_time}`),
      end: addMinutes(new Date(`${task.date}T${task.start_time}`), task.duration_minutes),
      resource: task
    }));

  // Handle event drop (reschedule)
  const handleEventDrop = ({ event, start, end }) => {
    const newDate = format(start, 'yyyy-MM-dd');
    const newStartTime = format(start, 'HH:mm:ss');
    const newDuration = differenceInMinutes(end, start);

    // Optimistic update
    setOptimisticTasks(prev =>
      prev.map(t => t.id === event.id
        ? { ...t, date: newDate, start_time: newStartTime, duration_minutes: newDuration }
        : t
      )
    );

    // Background sync
    onTaskUpdate(event.id, {
      date: newDate,
      start_time: newStartTime,
      duration_minutes: newDuration,
      is_scheduled: true
    });
  };

  // Custom event styling
  const eventStyleGetter = (event) => {
    const task = event.resource;
    return {
      style: {
        backgroundColor: task.color,
        borderLeft: `4px solid ${darken(task.color, 0.2)}`,
        opacity: task.is_completed ? 0.6 : 1,
        backgroundImage: task.is_completed ? 'repeating-linear-gradient(...)' : 'none'
      }
    };
  };

  return (
    <DragAndDropCalendar
      localizer={momentLocalizer(moment)}
      events={events}
      onEventDrop={handleEventDrop}
      onEventResize={handleEventResize}
      onSelectEvent={handleSelectEvent}
      onSelectSlot={handleSelectSlot}
      eventPropGetter={eventStyleGetter}
      defaultView="work_week"
      views={['work_week', 'day']}
      min={new Date(0, 0, 0, 6, 0, 0)}   // 6:00 AM
      max={new Date(0, 0, 0, 22, 0, 0)}  // 10:00 PM
      step={5}
      timeslots={12}
      resizable
      selectable
    />
  );
}
```

**Optimistic Update Pattern**:

```typescript
// 1. Update local state immediately
setOptimisticTasks(prev => prev.map(t => t.id === taskId ? { ...t, ...updates } : t));

// 2. Sync with backend (async)
onTaskUpdate(taskId, updates).catch(error => {
  // 3. Rollback on error
  setOptimisticTasks(tasks);  // Revert to original state
  console.error('Update failed:', error);
});
```

---

#### 4.2.3 TaskInbox

**Location**: `src/components/dashboard/task-inbox.tsx`

**Purpose**: Display and manage unscheduled tasks.

**Features**:
- **Quick Add**: Input field for fast task creation (title only)
- **Task List**: Shows unscheduled tasks (`is_scheduled: false`)
- **Drag to Calendar**: Drag tasks to schedule them
- **Checkbox**: Toggle completion status
- **Priority Indicators**: Visual badges (!, !!, !!!)
- **Color Coding**: Left border with task color
- **Completed Section**: Collapsible section showing last 5 completed tasks
- **Click to Edit**: Opens TaskModal for full editing

**Implementation**:

```typescript
export function TaskInbox({ tasks, onTaskCreate, onTaskUpdate }) {
  const [quickAddValue, setQuickAddValue] = useState('');

  const unscheduledTasks = tasks
    .filter(t => !t.is_scheduled && !t.is_completed)
    .sort((a, b) => b.priority - a.priority);

  const completedTasks = tasks
    .filter(t => t.is_completed)
    .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
    .slice(0, 5);

  const handleQuickAdd = () => {
    if (!quickAddValue.trim()) return;

    onTaskCreate({
      title: quickAddValue,
      priority: 0,
      is_scheduled: false,
      color: TASK_COLORS[Math.floor(Math.random() * TASK_COLORS.length)]
    });

    setQuickAddValue('');
  };

  return (
    <div className="task-inbox">
      {/* Quick Add */}
      <Input
        value={quickAddValue}
        onChange={(e) => setQuickAddValue(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && handleQuickAdd()}
        placeholder="Quick add task..."
      />

      {/* Unscheduled Tasks */}
      <div>
        {unscheduledTasks.map(task => (
          <TaskCard
            key={task.id}
            task={task}
            draggable
            onToggle={() => onTaskUpdate(task.id, { is_completed: !task.is_completed })}
            onClick={() => openTaskModal(task)}
          />
        ))}
      </div>

      {/* Completed Tasks */}
      <Accordion>
        <AccordionItem value="completed">
          <AccordionTrigger>Completed ({completedTasks.length})</AccordionTrigger>
          <AccordionContent>
            {completedTasks.map(task => <TaskCard key={task.id} task={task} />)}
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
```

---

#### 4.2.4 TaskModal

**Location**: `src/components/dashboard/task-modal.tsx`

**Purpose**: Full-featured task editing dialog.

**Features**:
- **Edit Fields**:
  - Title (required)
  - Description (textarea)
  - Date (date picker)
  - Start Time (time picker)
  - Duration (number input, minutes)
  - Priority (0-3 selector)
- **Actions**:
  - Save (updates task)
  - Delete (with confirmation)
  - Mark as Complete (checkbox)
  - Cancel (discards changes)
- **Validation**: Zod schema with react-hook-form

**Implementation**:

```typescript
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';

const taskSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  date: z.string().optional(),
  start_time: z.string().optional(),
  duration_minutes: z.number().min(5).max(480).default(30),
  priority: z.number().min(0).max(3).default(0),
  is_completed: z.boolean().default(false)
});

export function TaskModal({ task, open, onClose, onSave, onDelete }) {
  const form = useForm({
    resolver: zodResolver(taskSchema),
    defaultValues: task
  });

  const handleSubmit = async (data) => {
    await onSave(task.id, data);
    onClose();
  };

  const handleDelete = async () => {
    if (confirm('Delete this task?')) {
      await onDelete(task.id);
      onClose();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <form onSubmit={form.handleSubmit(handleSubmit)}>
          <Input {...form.register('title')} placeholder="Task title" />
          <Textarea {...form.register('description')} placeholder="Description" />
          <Input type="date" {...form.register('date')} />
          <Input type="time" {...form.register('start_time')} />
          <Input type="number" {...form.register('duration_minutes')} />
          <Select {...form.register('priority')}>
            <option value={0}>No priority</option>
            <option value={1}>Low (!)</option>
            <option value={2}>Medium (!!)</option>
            <option value={3}>High (!!!)</option>
          </Select>
          <Checkbox {...form.register('is_completed')} label="Completed" />

          <Button type="submit">Save</Button>
          <Button type="button" variant="destructive" onClick={handleDelete}>
            Delete
          </Button>
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
```

---

#### 4.2.5 NalpChat

**Location**: `src/components/dashboard/nalp-chat.tsx`

**Purpose**: AI assistant chat interface.

**Features**:
- **Floating Button**: Bottom-right corner, opens chat
- **Chat Window**: 396px × 600px, collapsible
- **Message History**: Persisted per session in localStorage
- **Session ID**: Derived from user's access token (unique per login)
- **Auto-scroll**: Scrolls to latest message
- **Loading Indicator**: Shows while waiting for AI response
- **Clear History**: Button to reset conversation
- **Action Execution**: Automatically creates/updates/deletes tasks

**Implementation**:

```typescript
'use client';
import { createClient } from '@/lib/supabase/client';
import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MessageSquare, Send, Trash } from 'lucide-react';

export function NalpChat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const supabase = createClient();

  // Generate session ID from access token
  const getSessionId = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token.slice(-20) || 'anonymous';
  };

  // Load chat history from localStorage
  useEffect(() => {
    getSessionId().then(sessionId => {
      const stored = localStorage.getItem(`nalp_chat_${sessionId}`);
      if (stored) setMessages(JSON.parse(stored));
    });
  }, []);

  // Save chat history to localStorage
  useEffect(() => {
    getSessionId().then(sessionId => {
      localStorage.setItem(`nalp_chat_${sessionId}`, JSON.stringify(messages));
    });
  }, [messages]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      // Fetch current tasks
      const { data: currentTasks } = await supabase
        .from('tasks')
        .select('*')
        .order('created_at', { ascending: false });

      // Call Edge Function
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/nalp-brain`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`
          },
          body: JSON.stringify({
            message: input,
            currentTasks,
            currentDate: new Date().toISOString()
          })
        }
      );

      const result = await response.json();

      // Add AI response to chat
      setMessages(prev => [...prev, { role: 'assistant', content: result.assistantReply }]);

      // Execute action
      if (result.action === 'CREATE') {
        if (result.tasks) {
          // Batch create
          for (const task of result.tasks) {
            const { data: newTask } = await supabase.from('tasks').insert(task).select().single();
            window.dispatchEvent(new CustomEvent('tasks-updated', {
              detail: { action: 'created', task: newTask }
            }));
          }
        } else if (result.payload) {
          // Single create
          const { data: newTask } = await supabase
            .from('tasks')
            .insert(result.payload)
            .select()
            .single();
          window.dispatchEvent(new CustomEvent('tasks-updated', {
            detail: { action: 'created', task: newTask }
          }));
        }
      } else if (result.action === 'UPDATE') {
        const { originalTaskId, updates } = result.payload;
        const { data: updatedTask } = await supabase
          .from('tasks')
          .update(updates)
          .eq('id', originalTaskId)
          .select()
          .single();
        window.dispatchEvent(new CustomEvent('tasks-updated', {
          detail: { action: 'updated', task: updatedTask }
        }));
      } else if (result.action === 'DELETE') {
        const { originalTaskId } = result.payload;
        await supabase.from('tasks').delete().eq('id', originalTaskId);
        window.dispatchEvent(new CustomEvent('tasks-updated', {
          detail: { action: 'deleted', taskId: originalTaskId }
        }));
      }
    } catch (error) {
      console.error('Nalp error:', error);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.'
      }]);
    } finally {
      setLoading(false);
    }
  };

  const clearHistory = async () => {
    setMessages([]);
    const sessionId = await getSessionId();
    localStorage.removeItem(`nalp_chat_${sessionId}`);
  };

  return (
    <>
      {/* Floating Button */}
      <Button
        onClick={() => setOpen(!open)}
        className="fixed bottom-6 right-6 rounded-full w-14 h-14"
      >
        <MessageSquare />
      </Button>

      {/* Chat Window */}
      {open && (
        <div className="fixed bottom-24 right-6 w-96 h-[600px] border rounded-lg shadow-lg bg-white flex flex-col">
          {/* Header */}
          <div className="p-4 border-b flex justify-between items-center">
            <h3 className="font-semibold">Nalp AI Assistant</h3>
            <Button variant="ghost" size="icon" onClick={clearHistory}>
              <Trash className="w-4 h-4" />
            </Button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] p-3 rounded-lg ${
                    msg.role === 'user'
                      ? 'bg-blue-500 text-white'
                      : 'bg-gray-100 text-gray-900'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-gray-100 p-3 rounded-lg">Thinking...</div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-4 border-t flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Ask Nalp..."
              disabled={loading}
            />
            <Button onClick={handleSend} disabled={loading}>
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
```

---

### 4.3 State Management

#### 4.3.1 useTasks Hook

**Location**: `src/hooks/use-tasks.ts`

**Purpose**: Centralized task state management with real-time synchronization.

**Features**:
- **Fetches all user tasks** on mount
- **Real-time Supabase subscriptions** for INSERT, UPDATE, DELETE events
- **CRUD operations**: `createTask`, `updateTask`, `deleteTask`, `toggleTask`
- **Optimistic updates**: Local state updated immediately, synced in background
- **Custom event integration**: Listens to `tasks-updated` events from Nalp

**Implementation**:

```typescript
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export function useTasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  // Fetch tasks on mount
  useEffect(() => {
    async function fetchTasks() {
      const { data } = await supabase
        .from('tasks')
        .select('*')
        .order('created_at', { ascending: false });
      setTasks(data || []);
      setLoading(false);
    }
    fetchTasks();
  }, []);

  // Real-time subscription
  useEffect(() => {
    const channel = supabase
      .channel('tasks-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tasks'
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setTasks(prev => [payload.new, ...prev]);
          } else if (payload.eventType === 'UPDATE') {
            setTasks(prev => prev.map(t => t.id === payload.new.id ? payload.new : t));
          } else if (payload.eventType === 'DELETE') {
            setTasks(prev => prev.filter(t => t.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Listen to custom events (from Nalp)
  useEffect(() => {
    const handleTasksUpdated = (event) => {
      const { action, task, taskId } = event.detail;

      if (action === 'created') {
        setTasks(prev => [task, ...prev]);
      } else if (action === 'updated') {
        setTasks(prev => prev.map(t => t.id === task.id ? task : t));
      } else if (action === 'deleted') {
        setTasks(prev => prev.filter(t => t.id !== taskId));
      }
    };

    window.addEventListener('tasks-updated', handleTasksUpdated);
    return () => window.removeEventListener('tasks-updated', handleTasksUpdated);
  }, []);

  // CRUD operations
  const createTask = async (taskData) => {
    const { data, error } = await supabase
      .from('tasks')
      .insert(taskData)
      .select()
      .single();

    if (error) throw error;
    return data;
  };

  const updateTask = async (taskId, updates) => {
    const { data, error } = await supabase
      .from('tasks')
      .update(updates)
      .eq('id', taskId)
      .select()
      .single();

    if (error) throw error;
    return data;
  };

  const deleteTask = async (taskId) => {
    const { error } = await supabase
      .from('tasks')
      .delete()
      .eq('id', taskId);

    if (error) throw error;
  };

  const toggleTask = async (taskId) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    return updateTask(taskId, { is_completed: !task.is_completed });
  };

  return {
    tasks,
    loading,
    createTask,
    updateTask,
    deleteTask,
    toggleTask
  };
}
```

**Usage in Components**:

```typescript
function DashboardPage() {
  const { tasks, loading, createTask, updateTask, deleteTask } = useTasks();

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <TaskCalendar tasks={tasks} onTaskUpdate={updateTask} />
      <TaskInbox tasks={tasks} onTaskCreate={createTask} onTaskUpdate={updateTask} />
    </div>
  );
}
```

---

#### 4.3.2 Real-time Synchronization

**Mechanism**: Supabase Realtime uses WebSocket connections to push database changes to all connected clients.

**How it Works**:

1. **Client subscribes to table**:
   ```typescript
   const channel = supabase
     .channel('tasks-changes')
     .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, callback)
     .subscribe();
   ```

2. **Database change occurs** (INSERT/UPDATE/DELETE):
   ```typescript
   await supabase.from('tasks').insert({ title: 'New Task' });
   ```

3. **PostgreSQL trigger fires**: Supabase listens to WAL (Write-Ahead Log)

4. **Realtime server broadcasts** WebSocket message to all subscribed clients

5. **Client receives payload**:
   ```typescript
   {
     eventType: 'INSERT',
     new: { id: '...', title: 'New Task', ... },
     old: null
   }
   ```

6. **Client updates local state**:
   ```typescript
   if (payload.eventType === 'INSERT') {
     setTasks(prev => [payload.new, ...prev]);
   }
   ```

**Benefits**:
- Multiple tabs stay in sync automatically
- Collaborative editing support
- No need for polling or manual refresh
- Low latency (~50-200ms)

---

## 5. Critical Data Flows

### 5.1 Event Management Flow (Calendar Drag & Drop)

**Scenario**: User drags a task in the calendar to reschedule it.

```mermaid
sequenceDiagram
    participant User
    participant Calendar as TaskCalendar Component
    participant LocalState as Optimistic State
    participant UseTasks as useTasks Hook
    participant Supabase as Supabase Client
    participant DB as PostgreSQL Database
    participant Realtime as Supabase Realtime
    participant OtherClients as Other Browser Tabs

    User->>Calendar: Drag event to new time

    Note over Calendar: onEventDrop fired

    Calendar->>Calendar: Calculate new date/time/duration

    Calendar->>LocalState: Update local state immediately

    Note over LocalState: Optimistic Update<br/>UI reflects change instantly

    Calendar->>UseTasks: onTaskUpdate(taskId, updates)

    UseTasks->>Supabase: supabase.from('tasks').update(updates)

    Supabase->>DB: UPDATE tasks SET date=..., start_time=...<br/>WHERE id=... AND user_id=...

    Note over DB: RLS policy enforced<br/>updated_at trigger fires

    DB-->>Supabase: Update successful

    DB->>Realtime: PostgreSQL WAL event

    Realtime->>Calendar: WebSocket: UPDATE payload
    Realtime->>OtherClients: WebSocket: UPDATE payload

    Note over Calendar: Verify local state<br/>matches DB state

    alt Update successful
        Supabase-->>UseTasks: { data: updatedTask }
        UseTasks-->>Calendar: Success
        Note over Calendar: Optimistic update confirmed<br/>No UI change needed
    else Update failed
        Supabase-->>UseTasks: { error: ... }
        UseTasks-->>Calendar: Error
        Calendar->>LocalState: Rollback to previous state
        Calendar->>User: Show error message
    end

    OtherClients->>OtherClients: Update local state<br/>Calendar re-renders
```

**Step-by-Step Explanation**:

1. **User Action**: User drags an event in the calendar
2. **Event Handler**: `handleEventDrop()` is triggered by react-big-calendar
3. **Calculate New Values**:
   ```typescript
   const newDate = format(start, 'yyyy-MM-dd');
   const newStartTime = format(start, 'HH:mm:ss');
   const newDuration = differenceInMinutes(end, start);
   ```
4. **Optimistic Update** (instant UI feedback):
   ```typescript
   setOptimisticTasks(prev =>
     prev.map(t => t.id === event.id
       ? { ...t, date: newDate, start_time: newStartTime, duration_minutes: newDuration }
       : t
     )
   );
   ```
5. **Background Sync**:
   ```typescript
   onTaskUpdate(event.id, {
     date: newDate,
     start_time: newStartTime,
     duration_minutes: newDuration,
     is_scheduled: true
   });
   ```
6. **Database Update**: Supabase executes UPDATE query with RLS check
7. **Realtime Broadcast**: Change propagates to all subscribed clients
8. **Verification**: Local state matches DB state (optimistic update confirmed)
9. **Error Handling**: If update fails, rollback to previous state and show error

**Key Benefits**:
- **Zero perceived latency**: UI updates immediately
- **Resilient**: Rollback on error
- **Multi-client sync**: Other tabs update automatically
- **Conflict resolution**: Last write wins (PostgreSQL-level)

---

### 5.2 AI Chat Flow (Nalp)

**Scenario**: User sends a message to Nalp AI assistant.

```mermaid
sequenceDiagram
    participant User
    participant NalpChat as NalpChat Component
    participant Supabase as Supabase Client
    participant DB as PostgreSQL Database
    participant EdgeFn as nalp-brain Edge Function
    participant Gemini as Google Gemini AI
    participant UseTasks as useTasks Hook
    participant Calendar as TaskCalendar

    User->>NalpChat: Types message "Schedule team meeting tomorrow at 2pm"

    NalpChat->>NalpChat: Add user message to chat history
    NalpChat->>NalpChat: Save to localStorage

    NalpChat->>Supabase: Fetch current tasks<br/>supabase.from('tasks').select('*')

    Supabase->>DB: SELECT * FROM tasks<br/>WHERE user_id = auth.uid()

    DB-->>Supabase: Return tasks
    Supabase-->>NalpChat: { data: currentTasks }

    NalpChat->>EdgeFn: POST /functions/v1/nalp-brain<br/>{message, currentTasks, currentDate}

    EdgeFn->>EdgeFn: Extract user context<br/>Build system prompt

    EdgeFn->>Gemini: Generate Content (JSON mode)

    Note over Gemini: Parse date: "tomorrow" → 2025-12-23<br/>Parse time: "2pm" → 14:00:00<br/>Infer duration: default 60 mins<br/>Generate reply

    Gemini-->>EdgeFn: JSON response<br/>{assistantReply, action: "CREATE", payload}

    EdgeFn-->>NalpChat: Return response

    NalpChat->>NalpChat: Add AI reply to chat history
    NalpChat->>NalpChat: Save to localStorage

    alt action === 'CREATE'
        NalpChat->>Supabase: supabase.from('tasks').insert(payload)

        Supabase->>DB: INSERT INTO tasks (...)<br/>VALUES (...)

        Note over DB: Generate UUID<br/>Set user_id = auth.uid()<br/>Assign random color<br/>Set created_at, updated_at

        DB-->>Supabase: Return new task
        Supabase-->>NalpChat: { data: newTask }

        NalpChat->>NalpChat: Dispatch custom event<br/>window.dispatchEvent('tasks-updated', {action: 'created', task})

        UseTasks->>UseTasks: Listen to 'tasks-updated' event
        UseTasks->>UseTasks: Update local state<br/>setTasks([newTask, ...prev])

        Calendar->>Calendar: useTasks state changed<br/>Re-render with new task

        DB->>Supabase: PostgreSQL WAL event
        Supabase->>UseTasks: Realtime: INSERT payload

        Note over UseTasks: Verify task already exists<br/>No duplicate insertion

    else action === 'UPDATE'
        NalpChat->>Supabase: supabase.from('tasks').update(updates).eq('id', taskId)
        Note over Supabase,DB: Similar flow as CREATE
    else action === 'DELETE'
        NalpChat->>Supabase: supabase.from('tasks').delete().eq('id', taskId)
        Note over Supabase,DB: Similar flow as CREATE
    else action === 'NONE'
        Note over NalpChat: No database operation<br/>Just conversational reply
    end

    User->>User: See AI reply in chat<br/>See new task in calendar
```

**Step-by-Step Explanation**:

1. **User Input**: User types message in Nalp chat input
2. **Add to Chat**: Message added to local chat history and saved to localStorage
3. **Fetch Context**: Fetch all user tasks for context
   ```typescript
   const { data: currentTasks } = await supabase.from('tasks').select('*');
   ```
4. **Call Edge Function**:
   ```typescript
   const response = await fetch('/functions/v1/nalp-brain', {
     method: 'POST',
     headers: { Authorization: `Bearer ${accessToken}` },
     body: JSON.stringify({ message, currentTasks, currentDate })
   });
   ```
5. **Edge Function Processing**:
   - Extracts user ID from JWT token
   - Builds system prompt with current tasks and date
   - Calls Gemini API with JSON response mode
6. **Gemini AI Processing**:
   - Parses natural language dates ("tomorrow" → actual date)
   - Parses natural language times ("2pm" → 14:00:00)
   - Determines action (CREATE/UPDATE/DELETE/NONE)
   - Generates friendly conversational reply
   - Returns structured JSON
7. **Response Handling**:
   ```typescript
   const result = await response.json();
   // { assistantReply: "...", action: "CREATE", payload: {...} }
   ```
8. **Display AI Reply**: Add to chat history and save to localStorage
9. **Execute Action**:
   - **CREATE**: Insert new task(s) into database
   - **UPDATE**: Update existing task by ID
   - **DELETE**: Delete task by ID
   - **NONE**: No database operation
10. **Dispatch Custom Event**:
    ```typescript
    window.dispatchEvent(new CustomEvent('tasks-updated', {
      detail: { action: 'created', task: newTask }
    }));
    ```
11. **Update useTasks State**: Hook listens to custom event and updates local state
12. **UI Re-render**: Calendar and Inbox components re-render with new data
13. **Realtime Confirmation**: Supabase Realtime broadcasts change to all clients

**Key Features**:
- **Context-aware**: AI has access to all current tasks
- **Natural language parsing**: Handles "tomorrow", "next week", "2pm", etc.
- **Fuzzy matching**: Finds existing tasks by partial title match
- **Conversational**: Friendly, helpful responses
- **Action execution**: Automatically creates/updates/deletes tasks
- **Multi-client sync**: Changes propagate via Realtime

---

### 5.3 Task Creation Flow

**Scenario**: User creates a new task via TaskInbox quick add.

```mermaid
sequenceDiagram
    participant User
    participant TaskInbox as TaskInbox Component
    participant UseTasks as useTasks Hook
    participant Supabase as Supabase Client
    participant DB as PostgreSQL Database
    participant Realtime as Supabase Realtime
    participant Calendar as TaskCalendar

    User->>TaskInbox: Type task title + press Enter

    TaskInbox->>TaskInbox: Validate input (not empty)

    TaskInbox->>TaskInbox: Generate random color<br/>TASK_COLORS[Math.floor(Math.random() * 10)]

    TaskInbox->>UseTasks: createTask({<br/>  title, priority: 0,<br/>  is_scheduled: false,<br/>  color<br/>})

    UseTasks->>Supabase: supabase.from('tasks').insert(taskData)

    Note over Supabase: Add user_id from JWT<br/>Add default values

    Supabase->>DB: INSERT INTO tasks (<br/>  id, user_id, title, color,<br/>  priority, is_scheduled,<br/>  duration_minutes, is_completed,<br/>  created_at, updated_at<br/>) VALUES (...)

    Note over DB: gen_random_uuid() for id<br/>auth.uid() for user_id<br/>NOW() for timestamps<br/>RLS policy check passed

    DB-->>Supabase: Return inserted row

    Supabase-->>UseTasks: { data: newTask }

    UseTasks-->>TaskInbox: Success

    TaskInbox->>TaskInbox: Clear input field

    DB->>Realtime: PostgreSQL WAL event (INSERT)

    Realtime->>UseTasks: WebSocket: INSERT payload<br/>{eventType: 'INSERT', new: newTask}

    UseTasks->>UseTasks: Update local state<br/>setTasks([newTask, ...prev])

    UseTasks->>TaskInbox: State updated
    UseTasks->>Calendar: State updated

    TaskInbox->>TaskInbox: Re-render with new task

    User->>User: See new task in inbox
```

**Step-by-Step Explanation**:

1. **User Action**: Types task title and presses Enter
2. **Validation**: Check input is not empty
3. **Prepare Data**:
   ```typescript
   const newTask = {
     title: quickAddValue,
     priority: 0,
     is_scheduled: false,
     color: TASK_COLORS[Math.floor(Math.random() * TASK_COLORS.length)]
   };
   ```
4. **Call createTask**: `useTasks` hook method
5. **Insert Query**:
   ```typescript
   const { data, error } = await supabase
     .from('tasks')
     .insert(newTask)
     .select()
     .single();
   ```
6. **Database Processing**:
   - Generates UUID for `id`
   - Extracts `user_id` from JWT token
   - Sets default values (duration_minutes: 30, etc.)
   - Sets timestamps (created_at, updated_at)
   - Checks RLS policy: `auth.uid() = user_id`
7. **Return New Task**: Database returns complete task object
8. **Clear Input**: TaskInbox clears input field
9. **Realtime Broadcast**: PostgreSQL WAL event triggers WebSocket broadcast
10. **Update Local State**: `useTasks` receives INSERT event and updates state
11. **UI Re-render**: TaskInbox and Calendar re-render with new task
12. **User Sees Task**: New task appears in inbox

---

### 5.4 OAuth Callback Flow

**Scenario**: User completes Google OAuth and is redirected back to the app.

```mermaid
sequenceDiagram
    participant Google as Google OAuth
    participant Callback as /auth/callback
    participant Supabase as Supabase Client
    participant DB as PostgreSQL Database
    participant Onboarding as /onboarding
    participant Dashboard as /dashboard

    Google->>Callback: Redirect with OAuth code<br/>?code=...&state=...

    Callback->>Supabase: exchangeCodeForSession(code)

    Supabase->>Google: Validate code + exchange for tokens

    Google-->>Supabase: Access token + ID token + user info

    alt New user (first time OAuth)
        Supabase->>DB: INSERT INTO auth.users<br/>(email, app_metadata, user_metadata)

        Note over DB: Trigger: on_auth_user_created

        DB->>DB: INSERT INTO profiles<br/>(id, email, auth_method='google',<br/>onboarding_completed=false)

        DB-->>Supabase: User + profile created
    else Existing user
        DB-->>Supabase: User exists, return session
    end

    Supabase-->>Callback: { session, user }

    Callback->>Callback: Set session cookies

    Callback->>DB: SELECT onboarding_completed<br/>FROM profiles WHERE id = user.id

    DB-->>Callback: { onboarding_completed: false }

    alt onboarding_completed === false
        Callback->>Onboarding: redirect('/onboarding')

        Onboarding->>Onboarding: Show name input form

        User->>Onboarding: Enter full name

        Onboarding->>DB: UPDATE profiles<br/>SET full_name = ...,<br/>    onboarding_completed = true<br/>WHERE id = user.id

        DB-->>Onboarding: Update successful

        Onboarding->>Dashboard: redirect('/dashboard')
    else onboarding_completed === true
        Callback->>Dashboard: redirect('/dashboard')
    end
```

**Implementation** (`src/app/auth/callback/route.ts`):

```typescript
import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');

  if (code) {
    const supabase = await createClient();

    // Exchange code for session
    await supabase.auth.exchangeCodeForSession(code);

    // Check onboarding status
    const { data: { user } } = await supabase.auth.getUser();
    const { data: profile } = await supabase
      .from('profiles')
      .select('onboarding_completed')
      .eq('id', user.id)
      .single();

    // Redirect based on onboarding status
    if (!profile?.onboarding_completed) {
      return NextResponse.redirect(new URL('/onboarding', requestUrl.origin));
    }

    return NextResponse.redirect(new URL('/dashboard', requestUrl.origin));
  }

  // Error: no code
  return NextResponse.redirect(new URL('/login', requestUrl.origin));
}
```

---

## 6. Configuration & Setup

### 6.1 Environment Variables

**Required** (`.env.local`):

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here

# Server-side only (NEVER expose to client)
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here

# Edge Function (set in Supabase dashboard)
GEMINI_API_KEY=your-gemini-api-key-here
```

**How to Get These Values**:

1. **Supabase URL & Anon Key**:
   - Go to Supabase Dashboard → Project Settings → API
   - Copy "Project URL" → `NEXT_PUBLIC_SUPABASE_URL`
   - Copy "anon public" key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

2. **Service Role Key**:
   - Go to Supabase Dashboard → Project Settings → API
   - Copy "service_role secret" key → `SUPABASE_SERVICE_ROLE_KEY`
   - **WARNING**: Never commit this to version control or expose to client

3. **Gemini API Key**:
   - Go to Google AI Studio: https://aistudio.google.com/apikey
   - Create new API key
   - Set in Supabase Dashboard → Edge Functions → Secrets:
     ```bash
     supabase secrets set GEMINI_API_KEY=your-key-here
     ```

---

### 6.2 Local Development Setup

**Prerequisites**:
- Node.js 18+ (recommended: 20.x)
- npm or pnpm
- Supabase account
- Google Cloud Console account (for OAuth)

**Steps**:

1. **Clone Repository**:
   ```bash
   git clone <repository-url>
   cd planir_ai
   ```

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Create Supabase Project**:
   - Go to https://supabase.com/dashboard
   - Click "New Project"
   - Note down Project URL and API keys

4. **Set Up Database**:
   - Go to SQL Editor in Supabase Dashboard
   - Run `supabase/schema.sql` (creates tables, triggers, RLS policies)
   - Run `supabase/add_color.sql` (migration for color column)

5. **Configure Environment Variables**:
   - Copy `.env.example` to `.env.local` (if exists)
   - Add Supabase URL, anon key, service role key

6. **Set Up Google OAuth**:
   - Go to Google Cloud Console: https://console.cloud.google.com
   - Create new project (or select existing)
   - Enable Google+ API
   - Create OAuth 2.0 credentials:
     - Application type: Web application
     - Authorized redirect URIs: `https://your-project-id.supabase.co/auth/v1/callback`
   - Copy Client ID and Client Secret
   - Go to Supabase Dashboard → Authentication → Providers
   - Enable Google provider
   - Paste Client ID and Secret

7. **Deploy Edge Function**:
   ```bash
   # Install Supabase CLI
   npm install -g supabase

   # Login to Supabase
   supabase login

   # Link project
   supabase link --project-ref <your-project-ref>

   # Deploy nalp-brain function
   supabase functions deploy nalp-brain

   # Set Gemini API key secret
   supabase secrets set GEMINI_API_KEY=your-gemini-key
   ```

8. **Run Development Server**:
   ```bash
   npm run dev
   ```
   - Open http://localhost:3000

---

### 6.3 Production Deployment

**Recommended Platform**: Vercel (optimized for Next.js)

**Steps**:

1. **Push to GitHub**:
   ```bash
   git remote add origin <your-repo-url>
   git push -u origin main
   ```

2. **Deploy to Vercel**:
   - Go to https://vercel.com
   - Click "New Project"
   - Import GitHub repository
   - Configure environment variables:
     - `NEXT_PUBLIC_SUPABASE_URL`
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
     - `SUPABASE_SERVICE_ROLE_KEY`
   - Deploy

3. **Update OAuth Redirect**:
   - Get Vercel deployment URL (e.g., https://planir.vercel.app)
   - Update Google OAuth credentials:
     - Add `https://your-project-id.supabase.co/auth/v1/callback` to authorized redirect URIs
   - Update Supabase Auth settings:
     - Site URL: `https://planir.vercel.app`
     - Redirect URLs: `https://planir.vercel.app/**`

4. **Verify Deployment**:
   - Test login/signup flows
   - Test Google OAuth
   - Test task creation
   - Test Nalp AI chat

---

## 7. Security Model

### 7.1 Authentication Security

**Session Management**:
- JWT-based sessions stored in HTTP-only cookies
- Automatic token refresh via middleware
- Tokens expire after 1 hour (configurable)
- Refresh tokens valid for 7 days (configurable)

**Password-less Authentication**:
- Email OTP: 6-digit code sent via email
- OTP expires after 60 seconds
- Rate limiting on OTP requests (built into Supabase)
- Google OAuth: Industry-standard OAuth 2.0 flow

**Identity Separation**:
- Prevents users from mixing auth methods
- Admin client checks existing auth methods
- Server-side validation only (client cannot bypass)

---

### 7.2 Row Level Security (RLS)

**Enforcement**:
- All queries automatically include `user_id = auth.uid()` filter
- Applies to SELECT, INSERT, UPDATE, DELETE
- Cannot be bypassed from client-side
- Enforced at PostgreSQL level

**Service Role Bypass**:
- Admin client uses service role key
- Bypasses RLS for admin operations
- Used ONLY for checking user existence
- Never exposed to client

---

### 7.3 API Security

**Edge Function Authentication**:
- Requires valid JWT token in Authorization header
- Token verification handled by Supabase
- User context extracted from token

**CORS**:
- Edge Functions restricted to allowed origins
- Configured in Supabase dashboard

**Rate Limiting**:
- Supabase provides built-in rate limiting
- Prevents abuse of Edge Functions

---

### 7.4 Data Validation

**Frontend Validation**:
- react-hook-form with Zod schemas
- Type-safe form handling
- Client-side validation for UX

**Backend Validation**:
- PostgreSQL constraints (NOT NULL, CHECK, FOREIGN KEY)
- RLS policies enforce ownership
- Edge Functions validate input

**Example Zod Schema**:

```typescript
const taskSchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().max(5000).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  start_time: z.string().regex(/^\d{2}:\d{2}:\d{2}$/).optional(),
  duration_minutes: z.number().int().min(5).max(480),
  priority: z.number().int().min(0).max(3)
});
```

---

## 8. Development Workflow

### 8.1 NPM Scripts

```bash
npm run dev      # Start development server (localhost:3000)
npm run build    # Build for production
npm run start    # Start production server
npm run lint     # Run ESLint
```

---

### 8.2 Adding UI Components

```bash
# Add shadcn/ui component
npx shadcn@latest add <component-name>

# Example: Add Accordion component
npx shadcn@latest add accordion

# Example: Add Calendar component
npx shadcn@latest add calendar
```

Components are added to `src/components/ui/` and automatically configured with Tailwind CSS.

---

### 8.3 Database Migrations

**Creating a Migration**:

1. Write SQL in `supabase/migrations/YYYYMMDD_description.sql`:
   ```sql
   -- Add labels column to tasks
   ALTER TABLE tasks ADD COLUMN labels TEXT[] DEFAULT '{}';
   ```

2. Apply migration locally (if using Supabase CLI):
   ```bash
   supabase db push
   ```

3. Apply migration in production:
   - Go to Supabase Dashboard → SQL Editor
   - Run migration SQL
   - Or use Supabase CLI: `supabase db push --project-ref <ref>`

---

### 8.4 Testing Strategy

**Recommended Testing Tools**:
- **Unit Tests**: Jest + React Testing Library
- **E2E Tests**: Playwright or Cypress
- **API Tests**: Vitest + Supabase client

**Example Test** (Task creation):

```typescript
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TaskInbox from '@/components/dashboard/task-inbox';

describe('TaskInbox', () => {
  it('creates a new task when Enter is pressed', async () => {
    const mockCreateTask = jest.fn();
    render(<TaskInbox tasks={[]} onTaskCreate={mockCreateTask} />);

    const input = screen.getByPlaceholderText('Quick add task...');
    await userEvent.type(input, 'New Task{Enter}');

    await waitFor(() => {
      expect(mockCreateTask).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'New Task' })
      );
    });
  });
});
```

---

## 9. Troubleshooting

### Common Issues

**1. "Invalid JWT token" error**:
- **Cause**: Expired session or invalid token
- **Solution**: Clear cookies and re-login

**2. RLS policy blocks query**:
- **Cause**: Trying to access another user's data
- **Solution**: Verify `user_id` matches `auth.uid()`

**3. Edge Function timeout**:
- **Cause**: Gemini API taking too long
- **Solution**: Increase timeout or optimize prompt

**4. Tasks not syncing in real-time**:
- **Cause**: WebSocket connection dropped
- **Solution**: Check Supabase Realtime status, refresh page

**5. Google OAuth fails**:
- **Cause**: Incorrect redirect URI or missing credentials
- **Solution**: Verify Google Cloud Console settings match Supabase config

---

## 10. Future Enhancements

**Potential Features**:
- **Recurring Tasks**: Support for daily/weekly/monthly tasks
- **Task Templates**: Pre-defined task templates
- **Team Collaboration**: Share tasks with other users
- **Calendar Integrations**: Sync with Google Calendar, Outlook
- **Mobile App**: React Native version
- **Task Dependencies**: Link tasks with dependencies
- **Time Tracking**: Track time spent on tasks
- **Analytics**: Dashboard with productivity insights
- **Dark Mode**: UI theme toggle
- **Internationalization**: Multi-language support

---

## Appendix A: Database Type Definitions

**Location**: `src/lib/supabase/types.ts`

```typescript
export interface Profile {
  id: string;                    // UUID
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  auth_method: 'email' | 'google';
  onboarding_completed: boolean;
  created_at: string;            // ISO 8601 timestamp
  updated_at: string;
}

export interface Task {
  id: string;                    // UUID
  user_id: string;               // UUID
  title: string;
  description: string | null;
  date: string | null;           // YYYY-MM-DD
  start_time: string | null;     // HH:MM:SS
  duration_minutes: number;      // Default: 30
  is_scheduled: boolean;         // Default: false
  is_completed: boolean;         // Default: false
  priority: number;              // 0-3
  labels: string[];              // Default: []
  color: string;                 // Hex color, default: '#93c5fd'
  created_at: string;            // ISO 8601 timestamp
  updated_at: string;
}
```

---

## Appendix B: API Reference

### Supabase Client Methods

**Authentication**:
```typescript
// Sign in with email OTP
await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });

// Sign in with Google OAuth
await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: '/auth/callback' } });

// Verify OTP
await supabase.auth.verifyOtp({ email, token, type: 'signup' | 'magiclink' });

// Get current user
const { data: { user } } = await supabase.auth.getUser();

// Sign out
await supabase.auth.signOut();
```

**Database Operations**:
```typescript
// Select all tasks
const { data, error } = await supabase.from('tasks').select('*');

// Select with filters
const { data } = await supabase.from('tasks').select('*').eq('is_completed', false).order('created_at', { ascending: false });

// Insert task
const { data } = await supabase.from('tasks').insert({ title: 'New Task' }).select().single();

// Update task
const { data } = await supabase.from('tasks').update({ title: 'Updated' }).eq('id', taskId).select().single();

// Delete task
const { error } = await supabase.from('tasks').delete().eq('id', taskId);
```

**Realtime Subscriptions**:
```typescript
const channel = supabase
  .channel('tasks-changes')
  .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, (payload) => {
    console.log('Change:', payload);
  })
  .subscribe();

// Unsubscribe
supabase.removeChannel(channel);
```

---

## Appendix C: Useful Resources

**Documentation**:
- Next.js: https://nextjs.org/docs
- Supabase: https://supabase.com/docs
- shadcn/ui: https://ui.shadcn.com
- react-big-calendar: https://jquense.github.io/react-big-calendar
- Google Gemini: https://ai.google.dev/docs

**Tools**:
- Supabase CLI: https://supabase.com/docs/guides/cli
- Vercel CLI: https://vercel.com/docs/cli

---

## Conclusion

This documentation provides a complete technical overview of the Planir.ai application. New developers should be able to:

1. Understand the system architecture and technology stack
2. Navigate the codebase and locate key components
3. Understand database schema and relationships
4. Trace critical data flows (calendar, AI chat, authentication)
5. Set up local development environment
6. Deploy to production
7. Debug common issues
8. Extend functionality with new features

For questions or clarifications, refer to inline code comments or reach out to the development team.

---

**Document Version**: 1.0
**Last Updated**: 2025-12-22
**Maintainers**: Development Team
