'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Task, TaskInsert, TaskUpdate } from '@/lib/supabase/types'

// Pastel colors for tasks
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
  '#ede9fe', // violet
]

function getRandomColor(): string {
  return TASK_COLORS[Math.floor(Math.random() * TASK_COLORS.length)]
}

export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()

  // Fetch tasks
  const fetchTasks = useCallback(async () => {
    try {
      setIsLoading(true)
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (error) throw error
      setTasks(data || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch tasks')
    } finally {
      setIsLoading(false)
    }
  }, [supabase])

  // Create task
  const createTask = useCallback(async (title: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      const newTask: TaskInsert = {
        user_id: user.id,
        title,
        description: null,
        date: null,
        start_time: null,
        duration_minutes: 30,
        is_completed: false,
        priority: 0,
        color: getRandomColor(),
        labels: [],
        is_scheduled: false,
        energy_level: 'medium',
        reschedule_count: 0,
      }

      const { data, error } = await supabase
        .from('tasks')
        .insert(newTask)
        .select()
        .single()

      if (error) throw error
      setTasks((prev) => [data, ...prev])
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create task')
      return null
    }
  }, [supabase])

  // Update task
  const updateTask = useCallback(async (taskId: string, updates: TaskUpdate) => {
    try {
      const { data, error } = await supabase
        .from('tasks')
        .update(updates)
        .eq('id', taskId)
        .select()
        .single()

      if (error) throw error

      setTasks((prev) =>
        prev.map((task) => (task.id === taskId ? data : task))
      )
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update task')
      return null
    }
  }, [supabase])

  // Delete task
  const deleteTask = useCallback(async (taskId: string) => {
    try {
      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', taskId)

      if (error) throw error

      setTasks((prev) => prev.filter((task) => task.id !== taskId))
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete task')
      return false
    }
  }, [supabase])

  // Toggle task completion
  const toggleTask = useCallback(async (taskId: string, completed: boolean) => {
    return updateTask(taskId, { is_completed: completed })
  }, [updateTask])

  // Load tasks on mount
  useEffect(() => {
    fetchTasks()
  }, [fetchTasks])

  // Set up real-time subscription
  useEffect(() => {
    const channel = supabase
      .channel('tasks-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tasks',
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            // Check if task already exists (from optimistic update in createTask)
            setTasks((prev) => {
              if (prev.some(t => t.id === (payload.new as Task).id)) return prev
              return [payload.new as Task, ...prev]
            })
          } else if (payload.eventType === 'UPDATE') {
            setTasks((prev) =>
              prev.map((task) =>
                task.id === payload.new.id ? (payload.new as Task) : task
              )
            )
          } else if (payload.eventType === 'DELETE') {
            setTasks((prev) =>
              prev.filter((task) => task.id !== payload.old.id)
            )
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase])

  // Listen for custom task update events (from Nalp or other sources)
  useEffect(() => {
    const handleTasksUpdated = (event: Event) => {
      const customEvent = event as CustomEvent
      const { task, taskId, action } = customEvent.detail || {}

      if (action === 'update' && task) {
        // Update existing task
        setTasks((prev) =>
          prev.map((t) => (t.id === task.id ? task : t))
        )
      } else if (action === 'delete' && taskId) {
        // Remove deleted task
        setTasks((prev) => prev.filter((t) => t.id !== taskId))
      } else if (task) {
        // Add new task (default behavior for CREATE)
        setTasks((prev) => {
          // Check if task already exists
          if (prev.some(t => t.id === task.id)) return prev
          return [task, ...prev]
        })
      }
    }

    window.addEventListener('tasks-updated', handleTasksUpdated)
    return () => {
      window.removeEventListener('tasks-updated', handleTasksUpdated)
    }
  }, [])

  return {
    tasks,
    isLoading,
    error,
    createTask,
    updateTask,
    deleteTask,
    toggleTask,
    refetch: fetchTasks,
  }
}
