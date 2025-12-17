'use client'

import { useState, useCallback } from 'react'
import { format } from 'date-fns'
import { useTasks } from '@/hooks/use-tasks'
import { TaskCalendar } from '@/components/dashboard/calendar'
import { TaskInbox } from '@/components/dashboard/task-inbox'
import { TaskModal } from '@/components/dashboard/task-modal'
import type { Task, TaskUpdate } from '@/lib/supabase/types'

export default function DashboardPage() {
  const { tasks, isLoading, createTask, updateTask, deleteTask, toggleTask } = useTasks()
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null)

  // Handle creating a new task
  const handleCreateTask = useCallback(async (title: string) => {
    await createTask(title)
  }, [createTask])

  // Handle selecting a task to edit
  const handleSelectTask = useCallback((task: Task) => {
    setSelectedTask(task)
    setIsModalOpen(true)
  }, [])

  // Handle updating a task
  const handleUpdateTask = useCallback(async (taskId: string, updates: TaskUpdate) => {
    await updateTask(taskId, updates)
    // Clear dragged task after drop
    setDraggedTaskId(null)
  }, [updateTask])

  // Handle deleting a task
  const handleDeleteTask = useCallback(async (taskId: string) => {
    await deleteTask(taskId)
  }, [deleteTask])

  // Handle toggling task completion
  const handleToggleTask = useCallback(async (taskId: string, completed: boolean) => {
    await toggleTask(taskId, completed)
  }, [toggleTask])

  // Handle selecting a slot on the calendar to create a new task
  const handleSlotSelect = useCallback(async (start: Date, end: Date) => {
    const date = format(start, 'yyyy-MM-dd')
    const startTime = format(start, 'HH:mm:ss')
    const durationMinutes = Math.round((end.getTime() - start.getTime()) / 60000)

    const newTask = await createTask('New Task')
    if (newTask) {
      await updateTask(newTask.id, {
        date,
        start_time: startTime,
        duration_minutes: durationMinutes || 30,
        is_scheduled: true,
      })
      setSelectedTask({ ...newTask, date, start_time: startTime, duration_minutes: durationMinutes || 30, is_scheduled: true })
      setIsModalOpen(true)
    }
  }, [createTask, updateTask])

  // Handle drag start from inbox
  const handleDragStart = useCallback((taskId: string) => {
    setDraggedTaskId(taskId)
  }, [])

  // Handle drag end
  const handleDragEnd = useCallback(() => {
    setDraggedTaskId(null)
  }, [])

  // Close modal
  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false)
    setSelectedTask(null)
  }, [])

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-muted-foreground">Loading tasks...</div>
      </div>
    )
  }

  return (
    <div className="flex h-[calc(100vh-3.5rem)]">
      {/* Left sidebar - Task Inbox */}
      <div className="w-80 shrink-0">
        <TaskInbox
          tasks={tasks}
          onTaskCreate={handleCreateTask}
          onTaskSelect={handleSelectTask}
          onTaskToggle={handleToggleTask}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        />
      </div>

      {/* Main area - Calendar */}
      <div className="flex-1 p-4">
        <TaskCalendar
          tasks={tasks}
          onTaskUpdate={handleUpdateTask}
          onTaskSelect={handleSelectTask}
          onSlotSelect={handleSlotSelect}
          draggedTaskId={draggedTaskId}
        />
      </div>

      {/* Task Modal */}
      <TaskModal
        task={selectedTask}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onUpdate={handleUpdateTask}
        onDelete={handleDeleteTask}
      />
    </div>
  )
}
