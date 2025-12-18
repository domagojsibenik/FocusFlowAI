'use client'

import { useState } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Calendar,
  Clock,
  AlertCircle,
} from 'lucide-react'
import { format, parseISO } from 'date-fns'
import type { Task } from '@/lib/supabase/types'
import { cn } from '@/lib/utils'

export type SortField = 'title' | 'date' | 'priority' | 'status'
export type SortDirection = 'asc' | 'desc'

interface TasksTableProps {
  tasks: Task[]
  selectedIds: Set<string>
  onSelectionChange: (ids: Set<string>) => void
  onTaskClick: (task: Task) => void
  onTaskToggle: (taskId: string, completed: boolean) => void
  sortField: SortField
  sortDirection: SortDirection
  onSortChange: (field: SortField) => void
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

export function TasksTable({
  tasks,
  selectedIds,
  onSelectionChange,
  onTaskClick,
  onTaskToggle,
  sortField,
  sortDirection,
  onSortChange,
  focusedIndex,
  onFocusChange,
}: TasksTableProps) {
  const allSelected = tasks.length > 0 && tasks.every((task) => selectedIds.has(task.id))
  const someSelected = tasks.some((task) => selectedIds.has(task.id)) && !allSelected

  const toggleAll = () => {
    if (allSelected) {
      onSelectionChange(new Set())
    } else {
      onSelectionChange(new Set(tasks.map((task) => task.id)))
    }
  }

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

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="ml-2 h-4 w-4" />
    }
    return sortDirection === 'asc' ? (
      <ArrowUp className="ml-2 h-4 w-4" />
    ) : (
      <ArrowDown className="ml-2 h-4 w-4" />
    )
  }

  const formatTaskDate = (date: string | null) => {
    if (!date) return <span className="text-muted-foreground">No date</span>
    try {
      return format(parseISO(date), 'MMM d, yyyy')
    } catch {
      return <span className="text-muted-foreground">Invalid date</span>
    }
  }

  const formatTaskTime = (startTime: string | null, durationMinutes: number) => {
    if (!startTime) return null
    const hours = Math.floor(durationMinutes / 60)
    const mins = durationMinutes % 60
    const duration = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`
    return (
      <div className="flex items-center gap-1 text-xs text-muted-foreground">
        <Clock className="h-3 w-3" />
        {startTime.slice(0, 5)} ({duration})
      </div>
    )
  }

  if (tasks.length === 0) {
    return (
      <div className="rounded-md border">
        <div className="flex h-[400px] items-center justify-center text-muted-foreground">
          No tasks found
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[50px]">
              <Checkbox
                checked={someSelected ? 'indeterminate' : allSelected}
                onCheckedChange={toggleAll}
                aria-label="Select all tasks"
              />
            </TableHead>
            <TableHead className="w-[50px]">Status</TableHead>
            <TableHead>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 -ml-3 font-semibold"
                onClick={() => onSortChange('title')}
                aria-label={`Sort by title ${sortField === 'title' ? (sortDirection === 'asc' ? 'descending' : 'ascending') : ''}`}
              >
                Title
                {renderSortIcon('title')}
              </Button>
            </TableHead>
            <TableHead>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 -ml-3 font-semibold"
                onClick={() => onSortChange('date')}
                aria-label={`Sort by date ${sortField === 'date' ? (sortDirection === 'asc' ? 'descending' : 'ascending') : ''}`}
              >
                Date
                {renderSortIcon('date')}
              </Button>
            </TableHead>
            <TableHead>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 -ml-3 font-semibold"
                onClick={() => onSortChange('priority')}
                aria-label={`Sort by priority ${sortField === 'priority' ? (sortDirection === 'asc' ? 'descending' : 'ascending') : ''}`}
              >
                Priority
                {renderSortIcon('priority')}
              </Button>
            </TableHead>
            <TableHead>Labels</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {tasks.map((task, index) => {
            const isSelected = selectedIds.has(task.id)
            const isFocused = index === focusedIndex

            return (
              <TableRow
                key={task.id}
                className={cn(
                  'cursor-pointer transition-colors',
                  isFocused && 'bg-muted/50 ring-2 ring-ring ring-inset',
                  task.is_completed && 'opacity-60'
                )}
                onClick={() => onTaskClick(task)}
                onFocus={() => onFocusChange(index)}
                tabIndex={0}
                role="button"
                aria-label={`Task: ${task.title}`}
                aria-selected={isSelected}
              >
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <Checkbox
                    checked={isSelected}
                    onCheckedChange={() => toggleTask(task.id)}
                    aria-label={`Select ${task.title}`}
                  />
                </TableCell>
                <TableCell>
                  <div onClick={(e) => handleTaskToggle(e, task.id, !task.is_completed)}>
                    <Checkbox
                      checked={task.is_completed}
                      aria-label={`Mark ${task.title} as ${task.is_completed ? 'incomplete' : 'complete'}`}
                    />
                  </div>
                </TableCell>
                <TableCell>
                  <div className="space-y-1">
                    <div
                      className={cn(
                        'font-medium',
                        task.is_completed && 'line-through text-muted-foreground'
                      )}
                    >
                      {task.title}
                    </div>
                    {task.description && (
                      <div className="text-sm text-muted-foreground line-clamp-1">
                        {task.description}
                      </div>
                    )}
                    {task.start_time && (
                      <div className="mt-1">
                        {formatTaskTime(task.start_time, task.duration_minutes)}
                      </div>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    {formatTaskDate(task.date)}
                  </div>
                </TableCell>
                <TableCell>
                  <div className={cn('flex items-center gap-1', priorityColors[task.priority])}>
                    <AlertCircle className="h-4 w-4" />
                    <span className="font-medium">{priorityLabels[task.priority]}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {task.labels.length > 0 ? (
                      task.labels.map((label) => (
                        <Badge key={label} variant="secondary" className="text-xs">
                          {label}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-muted-foreground text-sm">-</span>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
