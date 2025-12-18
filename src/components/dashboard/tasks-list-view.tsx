'use client'

import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Calendar, Clock, AlertCircle } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import type { Task } from '@/lib/supabase/types'
import { cn } from '@/lib/utils'

// Helper function to darken a color for border
function darkenColor(color: string, amount = 30): string {
  const hex = color.replace('#', '')
  const num = parseInt(hex, 16)
  const r = Math.max(0, (num >> 16) - amount)
  const g = Math.max(0, ((num >> 8) & 0x00ff) - amount)
  const b = Math.max(0, (num & 0x0000ff) - amount)
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`
}

interface TasksListViewProps {
  tasks: Task[]
  selectedIds: Set<string>
  onSelectionChange: (ids: Set<string>) => void
  onTaskClick: (task: Task) => void
  onTaskToggle: (taskId: string, completed: boolean) => void
  focusedIndex: number
  onFocusChange: (index: number) => void
}

const priorityLabels: Record<0 | 1 | 2 | 3, string> = {
  0: 'None',
  1: '!',
  2: '!!',
  3: '!!!',
}

const priorityColors: Record<0 | 1 | 2 | 3, string> = {
  0: 'text-muted-foreground',
  1: 'text-blue-600',
  2: 'text-orange-600',
  3: 'text-red-600',
}

export function TasksListView({
  tasks,
  selectedIds,
  onSelectionChange,
  onTaskClick,
  onTaskToggle,
  focusedIndex,
  onFocusChange,
}: TasksListViewProps) {
  const toggleTask = (taskId: string) => {
    const newSelection = new Set(selectedIds)
    if (newSelection.has(taskId)) {
      newSelection.delete(taskId)
    } else {
      newSelection.add(taskId)
    }
    onSelectionChange(newSelection)
  }

  const handleTaskToggle = (e: React.MouseEvent, taskId: string, completed: boolean) => {
    e.stopPropagation()
    onTaskToggle(taskId, completed)
  }

  const formatTaskDate = (date: string | null) => {
    if (!date) return 'No date'
    try {
      return format(parseISO(date), 'MMM d, yyyy')
    } catch {
      return 'Invalid date'
    }
  }

  const formatTaskTime = (startTime: string | null, durationMinutes: number) => {
    if (!startTime) return null
    const hours = Math.floor(durationMinutes / 60)
    const mins = durationMinutes % 60
    const duration = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`
    return `${startTime.slice(0, 5)} (${duration})`
  }

  if (tasks.length === 0) {
    return (
      <div className="flex h-[400px] items-center justify-center text-muted-foreground">
        No tasks found
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {tasks.map((task, index) => {
        const isSelected = selectedIds.has(task.id)
        const isFocused = index === focusedIndex

        return (
          <Card
            key={task.id}
            className={cn(
              'p-4 cursor-pointer transition-all',
              isFocused && 'ring-2 ring-ring',
              task.is_completed && 'opacity-80',
              isSelected && 'bg-muted/50'
            )}
            onClick={() => onTaskClick(task)}
            onFocus={() => onFocusChange(index)}
            tabIndex={0}
            role="button"
            aria-label={`Task: ${task.title}`}
            aria-selected={isSelected}
          >
            <div className="flex items-start gap-3">
              {/* Selection and Status Checkboxes */}
              <div className="flex flex-col gap-2 pt-1" onClick={(e) => e.stopPropagation()}>
                <Checkbox
                  checked={isSelected}
                  onCheckedChange={() => toggleTask(task.id)}
                  aria-label={`Select ${task.title}`}
                />
                <div onClick={(e) => handleTaskToggle(e, task.id, !task.is_completed)}>
                  <Checkbox
                    checked={task.is_completed}
                    aria-label={`Mark ${task.title} as ${task.is_completed ? 'incomplete' : 'complete'}`}
                  />
                </div>
              </div>

              {/* Task Color Indicator */}
              <div
                className="w-1 h-full min-h-[60px] rounded-full mt-1"
                style={{ backgroundColor: darkenColor(task.color, 40) }}
                aria-hidden="true"
              />

              {/* Task Content */}
              <div className="flex-1 min-w-0">
                {/* Title and Priority */}
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3
                    className={cn(
                      'font-medium text-base',
                      task.is_completed && 'line-through text-muted-foreground'
                    )}
                  >
                    {task.title}
                  </h3>
                  <div className={cn('flex items-center gap-1 shrink-0', priorityColors[task.priority])}>
                    <AlertCircle className="h-4 w-4" />
                    <span className="text-sm font-medium">{priorityLabels[task.priority]}</span>
                  </div>
                </div>

                {/* Description */}
                {task.description && (
                  <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                    {task.description}
                  </p>
                )}

                {/* Metadata */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    {formatTaskDate(task.date)}
                  </div>
                  {task.start_time && (
                    <div className="flex items-center gap-1">
                      <Clock className="h-4 w-4" />
                      {formatTaskTime(task.start_time, task.duration_minutes)}
                    </div>
                  )}
                </div>

                {/* Labels */}
                {task.labels.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-3">
                    {task.labels.map((label) => (
                      <Badge key={label} variant="secondary" className="text-xs">
                        {label}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </Card>
        )
      })}
    </div>
  )
}
