'use client'

import { format, parseISO } from 'date-fns'
import { Clock, Calendar as CalendarIcon, Zap, Circle, Coffee } from 'lucide-react'
import { Checkbox } from '@/components/ui/checkbox'
import { Card } from '@/components/ui/card'
import type { Task } from '@/lib/supabase/types'

// Helper function to darken a color for border
function darkenColor(color: string, amount = 30): string {
  const hex = color.replace('#', '')
  const num = parseInt(hex, 16)
  const r = Math.max(0, (num >> 16) - amount)
  const g = Math.max(0, ((num >> 8) & 0x00ff) - amount)
  const b = Math.max(0, (num & 0x0000ff) - amount)
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`
}

interface UpcomingTaskCardProps {
  task: Task
  onTaskClick: (task: Task) => void
  onTaskToggle: (taskId: string, completed: boolean) => Promise<void>
}

export function UpcomingTaskCard({ task, onTaskClick, onTaskToggle }: UpcomingTaskCardProps) {
  const prioritySymbols = {
    0: '',
    1: '!',
    2: '!!',
    3: '!!!',
  }

  const energyIcons = {
    high: Zap,
    medium: Circle,
    low: Coffee,
  }

  const EnergyIcon = energyIcons[task.energy_level || 'medium']

  const handleCheckboxChange = (checked: boolean) => {
    onTaskToggle(task.id, checked)
  }

  // Check if task is stale (rescheduled 3+ times)
  const isStale = (task.reschedule_count || 0) >= 3
  const borderColor = isStale ? '#f97316' : darkenColor(task.color, 40)

  return (
    <Card
      className="p-4 cursor-pointer hover:shadow-md transition-shadow"
      style={{ borderLeft: `3px solid ${borderColor}` }}
      onClick={() => onTaskClick(task)}
    >
      <div className="flex items-start gap-3">
        <Checkbox
          checked={task.is_completed}
          onCheckedChange={handleCheckboxChange}
          onClick={(e) => e.stopPropagation()}
          className="mt-1"
        />

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <EnergyIcon className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
            <h3 className={`font-medium truncate ${task.is_completed ? 'line-through opacity-60' : ''}`}>
              {task.title}
              {task.priority > 0 && (
                <span className="ml-2 text-red-500 font-bold">
                  {prioritySymbols[task.priority]}
                </span>
              )}
            </h3>
          </div>

          {task.description && (
            <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
              {task.description}
            </p>
          )}

          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            {task.date && (
              <div className="flex items-center gap-1">
                <CalendarIcon className="h-3 w-3" />
                <span>{format(parseISO(task.date), 'MMM d, yyyy')}</span>
              </div>
            )}

            {task.start_time && (
              <div className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                <span>
                  {format(parseISO(`2000-01-01T${task.start_time}`), 'h:mm a')}
                  {task.duration_minutes > 0 && ` · ${task.duration_minutes}m`}
                </span>
              </div>
            )}
          </div>

          {task.labels && task.labels.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {task.labels.map((label) => (
                <span
                  key={label}
                  className="px-2 py-0.5 text-xs rounded-full bg-secondary text-secondary-foreground"
                >
                  {label}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </Card>
  )
}
