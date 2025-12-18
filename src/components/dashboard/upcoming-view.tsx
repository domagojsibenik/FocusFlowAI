'use client'

import { useState, useMemo } from 'react'
import { isToday, isTomorrow, isThisWeek, isAfter, isBefore, startOfDay, addDays, startOfWeek, endOfWeek, parseISO } from 'date-fns'
import { UpcomingTaskCard } from './upcoming-task-card'
import { TaskModal } from './task-modal'
import type { Task, TaskUpdate } from '@/lib/supabase/types'

interface UpcomingViewProps {
  tasks: Task[]
  onTaskUpdate: (taskId: string, updates: TaskUpdate) => Promise<void>
  onTaskDelete: (taskId: string) => Promise<void>
  onTaskToggle: (taskId: string, completed: boolean) => Promise<void>
}

type TaskGroup = {
  title: string
  tasks: Task[]
}

export function UpcomingView({ tasks, onTaskUpdate, onTaskDelete, onTaskToggle }: UpcomingViewProps) {
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  const groupedTasks = useMemo(() => {
    const now = new Date()
    const groups: TaskGroup[] = [
      { title: 'Overdue', tasks: [] },
      { title: 'Today', tasks: [] },
      { title: 'Tomorrow', tasks: [] },
      { title: 'This Week', tasks: [] },
      { title: 'Next Week', tasks: [] },
      { title: 'Later', tasks: [] },
      { title: 'Unscheduled', tasks: [] },
    ]

    tasks.forEach((task) => {
      // Skip completed tasks
      if (task.is_completed) return

      // Unscheduled tasks
      if (!task.date) {
        groups[6].tasks.push(task)
        return
      }

      const taskDate = parseISO(task.date)
      const todayStart = startOfDay(now)

      // Overdue
      if (isBefore(taskDate, todayStart)) {
        groups[0].tasks.push(task)
      }
      // Today
      else if (isToday(taskDate)) {
        groups[1].tasks.push(task)
      }
      // Tomorrow
      else if (isTomorrow(taskDate)) {
        groups[2].tasks.push(task)
      }
      // This Week (excluding today and tomorrow)
      else if (isThisWeek(taskDate, { weekStartsOn: 1 }) && isBefore(taskDate, addDays(now, 7))) {
        groups[3].tasks.push(task)
      }
      // Next Week
      else if (
        isAfter(taskDate, endOfWeek(now, { weekStartsOn: 1 })) &&
        isBefore(taskDate, addDays(startOfWeek(now, { weekStartsOn: 1 }), 14))
      ) {
        groups[4].tasks.push(task)
      }
      // Later
      else {
        groups[5].tasks.push(task)
      }
    })

    // Filter out empty groups
    return groups.filter((group) => group.tasks.length > 0)
  }, [tasks])

  const handleTaskClick = (task: Task) => {
    setSelectedTask(task)
    setIsModalOpen(true)
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setSelectedTask(null)
  }

  return (
    <div className="h-full overflow-auto">
      <div className="container max-w-4xl py-8 px-4">
        <h1 className="text-3xl font-bold mb-8">Upcoming</h1>

        <div className="space-y-8">
          {groupedTasks.map((group) => (
            <div key={group.title}>
              <h2 className="text-lg font-semibold mb-4 text-muted-foreground">
                {group.title}
                <span className="ml-2 text-sm font-normal">({group.tasks.length})</span>
              </h2>
              <div className="space-y-2">
                {group.tasks.map((task) => (
                  <UpcomingTaskCard
                    key={task.id}
                    task={task}
                    onTaskClick={handleTaskClick}
                    onTaskToggle={onTaskToggle}
                  />
                ))}
              </div>
            </div>
          ))}

          {groupedTasks.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              No upcoming tasks. You're all caught up!
            </div>
          )}
        </div>
      </div>

      <TaskModal
        task={selectedTask}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onUpdate={onTaskUpdate}
        onDelete={onTaskDelete}
      />
    </div>
  )
}
