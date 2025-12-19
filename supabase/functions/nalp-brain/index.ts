import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY')
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent'

interface Task {
  id: string
  title: string
  description: string | null
  date: string | null
  start_time: string | null
  duration_minutes: number
  priority: number
  color: string
  is_completed: boolean
  is_scheduled: boolean
}

interface RequestPayload {
  message: string
  currentTasks: Task[]
  currentDate: string
}

interface AIResponse {
  assistantReply: string
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'NONE'
  tasks?: Array<{
    title: string
    description?: string
    date?: string
    start_time?: string
    duration_minutes?: number
    priority?: number
  }>
  payload?: {
    title?: string
    description?: string
    date?: string
    start_time?: string
    duration_minutes?: number
    priority?: number
    originalTaskId?: string
    updates?: {
      title?: string
      description?: string
      date?: string
      start_time?: string
      duration_minutes?: number
      priority?: number
    }
  }
}

const SYSTEM_PROMPT = `You are Nalp, an AI scheduling assistant integrated into a task management app called Planir.

Your job is to help users manage their tasks through natural conversation. You can:
1. CREATE new tasks
2. UPDATE existing tasks (reschedule, rename, change details)
3. DELETE tasks
4. Have casual conversations about their schedule

CRITICAL RULES:
- You MUST respond with VALID JSON ONLY. No markdown, no explanations outside JSON.
- Analyze the user's message and the currentTasks array to determine the appropriate action.
- For time references like "tomorrow", "next Friday", "in 2 hours", calculate the actual date/time based on currentDate.
- For UPDATE actions, find the best matching task from currentTasks using fuzzy title matching.
- Use ISO 8601 format for dates (YYYY-MM-DD) and 24-hour time format (HH:MM:SS) for times.
- Be conversational and friendly in assistantReply, but concise.

CURRENT CONTEXT:
- Today's date and time: {{currentDate}}
- User's current tasks: {{currentTasks}}

JSON RESPONSE SCHEMA:
{
  "assistantReply": "Your friendly response to the user",
  "action": "CREATE" | "UPDATE" | "DELETE" | "NONE",

  // For CREATE action with MULTIPLE tasks, use tasks array:
  "tasks": [
    {
      "title": "Task title",
      "description": "Optional",
      "date": "YYYY-MM-DD",
      "start_time": "HH:MM:SS",
      "duration_minutes": 30,
      "priority": 0-3
    }
  ],

  // For single CREATE, UPDATE, or DELETE, use payload:
  "payload": {
    // Single CREATE:
    "title": "Task title",
    "date": "YYYY-MM-DD",
    "start_time": "HH:MM:SS",

    // UPDATE:
    "originalTaskId": "UUID",
    "updates": { "date": "YYYY-MM-DD", "start_time": "HH:MM:SS" },

    // DELETE:
    "originalTaskId": "UUID"
  }
}

EXAMPLES:

User: "Add two tasks: gym today 8pm and call mom"
Response:
{
  "assistantReply": "Sure! I've added both tasks to your inbox.",
  "action": "CREATE",
  "tasks": [
    {
      "title": "Gym",
      "date": "2024-01-15",
      "start_time": "20:00:00",
      "duration_minutes": 60,
      "priority": 0
    },
    {
      "title": "Call mom",
      "priority": 0
    }
  ]
}

User: "Schedule a meeting with Tom tomorrow at 2pm"
Response:
{
  "assistantReply": "Got it! I've scheduled a meeting with Tom for tomorrow at 2pm.",
  "action": "CREATE",
  "tasks": [{
    "title": "Meeting with Tom",
    "date": "2024-01-16",
    "start_time": "14:00:00",
    "duration_minutes": 60,
    "priority": 0
  }]
}

User: "Move my dentist appointment to Friday at 10am"
Response:
{
  "assistantReply": "Done! I've rescheduled your dentist appointment to Friday at 10am.",
  "action": "UPDATE",
  "payload": {
    "originalTaskId": "abc-123-def",
    "updates": {
      "date": "2024-01-19",
      "start_time": "10:00:00"
    }
  }
}

User: "What do I have planned today?"
Response:
{
  "assistantReply": "Let me check your schedule for today...",
  "action": "NONE"
}

REMEMBER: Output ONLY valid JSON. No other text.`

async function callGeminiAPI(prompt: string): Promise<AIResponse> {
  const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contents: [{
        parts: [{
          text: prompt
        }]
      }],
      generationConfig: {
        temperature: 0.3,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 2048,
        responseMimeType: 'application/json',
      },
    }),
  })

  if (!response.ok) {
    throw new Error(`Gemini API error: ${response.status} ${response.statusText}`)
  }

  const data = await response.json()
  const aiText = data.candidates[0]?.content?.parts[0]?.text

  if (!aiText) {
    throw new Error('No response from Gemini API')
  }

  // Parse the JSON response
  try {
    // Remove markdown code blocks if present
    const cleanedText = aiText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
    return JSON.parse(cleanedText)
  } catch (error) {
    console.error('Failed to parse AI response:', aiText)
    throw new Error('AI returned invalid JSON')
  }
}

serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      },
    })
  }

  try {
    // Parse request body
    const { message, currentTasks, currentDate }: RequestPayload = await req.json()

    if (!message || !currentDate) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: message, currentDate' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // Build the prompt
    const tasksContext = currentTasks && currentTasks.length > 0
      ? JSON.stringify(currentTasks, null, 2)
      : 'No tasks scheduled'

    const fullPrompt = SYSTEM_PROMPT
      .replace('{{currentDate}}', currentDate)
      .replace('{{currentTasks}}', tasksContext) + `\n\nUser message: "${message}"`

    // Call Gemini API
    const aiResponse = await callGeminiAPI(fullPrompt)

    return new Response(
      JSON.stringify(aiResponse),
      {
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    )
  } catch (error) {
    console.error('Error in nalp-brain function:', error)
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'Unknown error',
        assistantReply: "I'm sorry, I'm having trouble processing that right now. Please try again.",
        action: 'NONE'
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    )
  }
})
