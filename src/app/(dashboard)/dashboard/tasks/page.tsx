'use client'

import { useTasks } from '@/hooks/use-tasks'
import { TasksPageView } from '@/components/dashboard/tasks-page-view'
import { Skeleton } from '@/components/ui/skeleton'

export default function TasksPage() {
  const { tasks, isLoading, updateTask, deleteTask, toggleTask } = useTasks()

  if (isLoading) {
    return (
      <div className="h-full overflow-auto">
        <div className="container max-w-7xl py-6 px-4 space-y-6">
          <div className="space-y-2">
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-5 w-96" />
          </div>
          <div className="space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <TasksPageView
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
