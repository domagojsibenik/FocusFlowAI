# Nalp AI Assistant - Setup Guide

Nalp is your AI scheduling assistant that helps you manage tasks through natural conversation using Google Gemini 1.5 Flash.

## Prerequisites

1. **Supabase CLI** - Install if you haven't already:
   ```bash
   npm install -g supabase
   ```

2. **Google Gemini API Key** - Get it for FREE:
   - Go to [Google AI Studio](https://aistudio.google.com/app/apikey)
   - Sign in with your Google account
   - Click "Create API Key"
   - Copy the key (you'll need it in step 3)

## Setup Instructions

### Step 1: Configure Environment Variables

Add the Gemini API key to your `.env.local` file:

```bash
# If you don't have .env.local, create it first
touch .env.local

# Add this line (replace with your actual key)
GEMINI_API_KEY=your_gemini_api_key_here
```

Your `.env.local` should now have:
```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
GEMINI_API_KEY=your_gemini_api_key
```

### Step 2: Link Supabase Project (if not already linked)

```bash
# Login to Supabase
supabase login

# Link your project (get project ref from Supabase Dashboard > Settings > General)
supabase link --project-ref your-project-ref
```

### Step 3: Set Edge Function Secret

The Edge Function needs access to your Gemini API key. Set it as a secret:

```bash
supabase secrets set GEMINI_API_KEY=your_gemini_api_key_here
```

### Step 4: Deploy the Edge Function

```bash
# Deploy the nalp-brain function
supabase functions deploy nalp-brain

# Verify deployment
supabase functions list
```

### Step 5: Start Development Server

```bash
npm run dev
```

## Testing Nalp

1. Navigate to your dashboard (http://localhost:3000/dashboard)
2. Click the floating green chat button in the bottom-right corner
3. Try these commands:

### Create Tasks
- "Schedule a meeting with Tom tomorrow at 2pm"
- "Add a dentist appointment on Friday at 10am for 1 hour"
- "Remind me to call Mom next Monday at 3pm"

### Reschedule Tasks
- "Move my dentist appointment to next Tuesday at 11am"
- "Change the meeting with Tom to 3pm instead"

### General Chat
- "What do I have planned today?"
- "Show me tomorrow's schedule"
- "When is my next meeting?"

## How It Works

1. **You type a message** → NalpChat component captures it
2. **Context is gathered** → Current tasks are fetched from Supabase
3. **AI processes** → nalp-brain Edge Function calls Gemini API
4. **AI decides action** → CREATE, UPDATE, DELETE, or just chat
5. **Action executes** → Task is created/updated/deleted in Supabase
6. **Calendar updates** → Real-time subscription refreshes the UI

## Architecture

```
┌─────────────────┐
│   NalpChat UI   │  (Floating button + chat window)
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Supabase Edge   │  (nalp-brain function)
│   Function      │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Gemini 1.5     │  (Google's AI model)
│     Flash       │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Task Database  │  (Supabase PostgreSQL)
└─────────────────┘
```

## Files Created

- `supabase/functions/nalp-brain/index.ts` - Edge Function (AI brain)
- `supabase/functions/deno.json` - Deno configuration
- `src/components/dashboard/nalp-chat.tsx` - Main chat UI
- `src/components/dashboard/nalp-icon.tsx` - Nalp logo component
- `src/app/(dashboard)/layout.tsx` - Updated to include NalpChat

## Troubleshooting

### Edge Function doesn't respond
- Check if it's deployed: `supabase functions list`
- Check logs: `supabase functions logs nalp-brain`
- Verify GEMINI_API_KEY secret is set: `supabase secrets list`

### AI responses are invalid
- Check Edge Function logs for JSON parsing errors
- The AI might need better context - try being more specific

### Tasks aren't being created
- Check browser console for errors
- Verify Supabase RLS policies allow inserts
- Check that user is authenticated

## Cost

- **Gemini 1.5 Flash**: FREE tier includes 15 requests per minute
- **Supabase Edge Functions**: Generous free tier (500K requests/month)
- **Total cost for typical usage**: $0/month

## Next Steps

Want to enhance Nalp? Consider adding:
- Voice input support
- Task templates ("Add my weekly team meeting")
- Smart scheduling ("Find me 30 minutes to work out this week")
- Integration with Google Calendar, Outlook, etc.

Enjoy your new AI assistant! 🤖
