'use client'

import { useTasks } from '@/hooks/use-tasks'
import { UpcomingView } from '@/components/dashboard/upcoming-view'

export default function UpcomingPage() {
  const { tasks, isLoading, updateTask, deleteTask, toggleTask } = useTasks()

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-muted-foreground">Loading tasks...</div>
      </div>
    )
  }

  return (
    <UpcomingView
      tasks={tasks}
      onTaskUpdate={async (taskId, updates) => {
        await updateTask(taskId, updates)
      }}
      onTaskDelete={async (taskId) => {
        await deleteTask(taskId)
      }}
      onTaskToggle={async (taskId, completed) => {
        await toggleTask(taskId, completed)
      }}
    />
  )
}
