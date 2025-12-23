'use client'

import { useState, useRef, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { X, Send, Loader2, Trash2 } from 'lucide-react'
import type { Task } from '@/lib/supabase/types'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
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

const INITIAL_MESSAGE: Message = {
  id: '1',
  role: 'assistant',
  content: "Hi! I'm Nalp, your AI scheduling assistant. I can help you create tasks, reschedule them, or just chat about your schedule. How can I help you today?",
  timestamp: new Date(),
}

export function NalpChat() {
  const [isOpen, setIsOpen] = useState(false)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE])
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const supabase = createClient()

  // Get session ID and load chat history for this session
  useEffect(() => {
    const initSession = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (session?.access_token) {
        const currentSessionId = session.access_token.substring(0, 20) // Use part of token as session ID
        setSessionId(currentSessionId)

        // Load messages for this session
        if (typeof window !== 'undefined') {
          const saved = localStorage.getItem(`nalp-chat-${currentSessionId}`)
          if (saved) {
            try {
              const parsed = JSON.parse(saved)
              setMessages(parsed.map((msg: any) => ({
                ...msg,
                timestamp: new Date(msg.timestamp)
              })))
            } catch {
              setMessages([INITIAL_MESSAGE])
            }
          }
        }
      }
    }
    initSession()
  }, [supabase])

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  // Save messages to localStorage whenever they change (scoped to current session)
  useEffect(() => {
    if (typeof window !== 'undefined' && sessionId) {
      localStorage.setItem(`nalp-chat-${sessionId}`, JSON.stringify(messages))
    }
  }, [messages, sessionId])

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: inputValue.trim(),
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInputValue('')
    setIsLoading(true)

    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      // Fetch current tasks for context
      const { data: currentTasks } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: true })

      // Get Supabase URL from environment
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      if (!supabaseUrl) throw new Error('Supabase URL not configured')

      // Call the nalp-brain Edge Function
      const response = await fetch(`${supabaseUrl}/functions/v1/nalp-brain`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          message: userMessage.content,
          currentTasks: currentTasks || [],
          currentDate: new Date().toISOString(),
        }),
      })

      if (!response.ok) {
        throw new Error(`Edge Function error: ${response.status}`)
      }

      const aiResponse: AIResponse = await response.json()

      // Add assistant's reply to messages
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: aiResponse.assistantReply,
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, assistantMessage])

      // Execute the action if needed
      if (aiResponse.action === 'CREATE') {
        if (aiResponse.tasks && aiResponse.tasks.length > 0) {
          // Create multiple tasks
          for (const task of aiResponse.tasks) {
            await createTask(task)
          }
        } else if (aiResponse.payload) {
          // Create single task (legacy support)
          await createTask(aiResponse.payload)
        }
      } else if (aiResponse.action === 'UPDATE' && aiResponse.payload?.originalTaskId) {
        await updateTask(aiResponse.payload.originalTaskId, aiResponse.payload.updates || {})
      } else if (aiResponse.action === 'DELETE' && aiResponse.payload?.originalTaskId) {
        await deleteTask(aiResponse.payload.originalTaskId)
      }
    } catch (error) {
      console.error('Error in Nalp chat:', error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: "I'm sorry, I encountered an error. Please try again.",
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const createTask = async (payload: AIResponse['payload']) => {
    if (!payload) return

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      const newTask = {
        user_id: user.id,
        title: payload.title || 'Untitled Task',
        description: payload.description || null,
        date: payload.date || null,
        start_time: payload.start_time || null,
        duration_minutes: payload.duration_minutes || 30,
        priority: payload.priority || 0,
        is_scheduled: !!(payload.date && payload.start_time),
        is_completed: false,
        color: getRandomColor(),
        labels: [],
      }

      const { data, error } = await supabase.from('tasks').insert(newTask).select().single()
      if (error) throw error

      // Dispatch event with the created task data
      if (data) {
        window.dispatchEvent(new CustomEvent('tasks-updated', { detail: { task: data } }))
      }

      return data
    } catch (error) {
      console.error('Error creating task:', error)
      return null
    }
  }

  const updateTask = async (taskId: string, updates: Record<string, any>) => {
    try {
      const { data, error } = await supabase
        .from('tasks')
        .update(updates)
        .eq('id', taskId)
        .select()
        .single()

      if (error) throw error

      // Dispatch event with the updated task data
      if (data) {
        window.dispatchEvent(new CustomEvent('tasks-updated', { detail: { task: data, action: 'update' } }))
      }

      return data
    } catch (error) {
      console.error('Error updating task:', error)
      return null
    }
  }

  const deleteTask = async (taskId: string) => {
    try {
      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', taskId)

      if (error) throw error

      // Dispatch event with the deleted task ID
      window.dispatchEvent(new CustomEvent('tasks-updated', { detail: { taskId, action: 'delete' } }))

      return true
    } catch (error) {
      console.error('Error deleting task:', error)
      return false
    }
  }

  const getRandomColor = () => {
    const colors = [
      '#bfdbfe', '#bbf7d0', '#fde68a', '#fed7aa', '#fbcfe8',
      '#ddd6fe', '#cffafe', '#fecaca', '#ecfccb', '#ede9fe',
    ]
    return colors[Math.floor(Math.random() * colors.length)]
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const clearHistory = () => {
    setMessages([INITIAL_MESSAGE])
    if (sessionId) {
      localStorage.removeItem(`nalp-chat-${sessionId}`)
    }
  }

  return (
    <>
      {/* Floating Action Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 z-50 w-16 h-16 rounded-full bg-gradient-to-br from-[#a8d5ba] to-[#7dbfa0] shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-110 flex items-center justify-center group overflow-hidden"
        aria-label="Open Nalp chat"
      >
        <Image
          src="/nalp.png"
          alt="Nalp"
          width={48}
          height={48}
          className="transition-transform group-hover:scale-110"
        />
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 z-50 w-96 h-[600px] bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-zinc-200 dark:border-zinc-800 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#a8d5ba] to-[#7dbfa0] p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center overflow-hidden">
                <Image
                  src="/nalp.png"
                  alt="Nalp"
                  width={32}
                  height={32}
                />
              </div>
              <div>
                <h3 className="text-white font-semibold text-lg">Nalp</h3>
                <p className="text-white/80 text-xs">AI Scheduling Assistant</p>
              </div>
            </div>
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="icon"
                onClick={clearHistory}
                className="text-white hover:bg-white/20"
                title="Clear chat history"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsOpen(false)}
                className="text-white hover:bg-white/20"
              >
                <X className="w-5 h-5" />
              </Button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4" ref={scrollRef}>
            <div className="space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2 ${
                      message.role === 'user'
                        ? 'bg-gradient-to-br from-[#a8d5ba] to-[#7dbfa0] text-white'
                        : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100'
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                    <p
                      className={`text-xs mt-1 ${
                        message.role === 'user' ? 'text-white/70' : 'text-zinc-500'
                      }`}
                    >
                      {message.timestamp.toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-zinc-100 dark:bg-zinc-800 rounded-2xl px-4 py-2">
                    <Loader2 className="w-5 h-5 animate-spin text-zinc-500" />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Input */}
          <div className="p-4 border-t border-zinc-200 dark:border-zinc-800">
            <div className="flex gap-2">
              <Input
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ask Nalp anything..."
                disabled={isLoading}
                className="flex-1"
              />
              <Button
                onClick={handleSendMessage}
                disabled={!inputValue.trim() || isLoading}
                size="icon"
                className="bg-gradient-to-br from-[#a8d5ba] to-[#7dbfa0] hover:opacity-90"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
