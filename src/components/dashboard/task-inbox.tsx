'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Plus, GripVertical, Check } from 'lucide-react'
import type { Task } from '@/lib/supabase/types'

interface TaskInboxProps {
  tasks: Task[]
  onTaskCreate: (title: string) => void
  onTaskSelect: (task: Task) => void
  onTaskToggle: (taskId: string, completed: boolean) => void
  onDragStart: (taskId: string) => void
  onDragEnd: () => void
}

const priorityLabels = ['', '!', '!!', '!!!']

export function TaskInbox({
  tasks,
  onTaskCreate,
  onTaskSelect,
  onTaskToggle,
  onDragStart,
  onDragEnd,
}: TaskInboxProps) {
  const [newTaskTitle, setNewTaskTitle] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (newTaskTitle.trim()) {
      onTaskCreate(newTaskTitle.trim())
      setNewTaskTitle('')
    }
  }

  // Filter to show unscheduled tasks
  const inboxTasks = tasks.filter((task) => !task.is_scheduled && !task.is_completed)
  const completedTasks = tasks.filter((task) => task.is_completed)

  return (
    <div className="flex h-full flex-col border-r bg-background">
      {/* Header */}
      <div className="border-b p-4">
        <h2 className="mb-4 text-lg font-semibold">Inbox</h2>

        {/* Add task form */}
        <form onSubmit={handleSubmit} className="flex gap-2">
          <Input
            placeholder="Add new task"
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            className="flex-1"
          />
          <Button type="submit" size="icon" disabled={!newTaskTitle.trim()}>
            <Plus className="h-4 w-4" />
          </Button>
        </form>
      </div>

      {/* Task list */}
      <ScrollArea className="flex-1">
        <div className="p-2">
          {inboxTasks.length === 0 ? (
            <p className="p-4 text-center text-sm text-muted-foreground">
              No tasks in inbox. Add a task or drag one from the calendar.
            </p>
          ) : (
            <div className="space-y-1">
              {inboxTasks.map((task) => (
                <div
                  key={task.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/plain', task.id)
                    e.dataTransfer.effectAllowed = 'move'
                    onDragStart(task.id)
                  }}
                  onDragEnd={() => {
                    onDragEnd()
                  }}
                  className="group flex cursor-grab items-center gap-2 rounded-md border bg-card p-2 hover:bg-accent active:cursor-grabbing"
                  style={{
                    borderLeft: task.color ? `4px solid ${task.color}` : undefined,
                  }}
                >
                  <GripVertical className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100" />

                  <button
                    onClick={() => onTaskToggle(task.id, !task.is_completed)}
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-muted-foreground"
                  >
                    {task.is_completed && <Check className="h-3 w-3" />}
                  </button>

                  <button
                    onClick={() => onTaskSelect(task)}
                    className="flex-1 truncate text-left text-sm"
                  >
                    {task.title}
                  </button>

                  {task.priority > 0 && (
                    <span className="text-xs font-medium text-muted-foreground">
                      {priorityLabels[task.priority]}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Completed section */}
          {completedTasks.length > 0 && (
            <div className="mt-6">
              <h3 className="mb-2 px-2 text-xs font-medium text-muted-foreground">
                Completed ({completedTasks.length})
              </h3>
              <div className="space-y-1">
                {completedTasks.slice(0, 5).map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center gap-2 rounded-md p-2 opacity-60"
                  >
                    <button
                      onClick={() => onTaskToggle(task.id, false)}
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-primary bg-primary text-primary-foreground"
                    >
                      <Check className="h-3 w-3" />
                    </button>
                    <span className="flex-1 truncate text-sm line-through">
                      {task.title}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
