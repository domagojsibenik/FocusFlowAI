'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { parseISO, isAfter, isBefore, startOfDay, endOfDay } from 'date-fns'
import { TasksFilterBar, type TaskFilters, type TaskStatus, type TaskPriority } from './tasks-filter-bar'
import { TasksTable, type SortField, type SortDirection } from './tasks-table'
import { TasksListView } from './tasks-list-view'
import { TasksBulkActions } from './tasks-bulk-actions'
import { TaskModal } from './task-modal'
import type { Task, TaskUpdate } from '@/lib/supabase/types'
import { Button } from '@/components/ui/button'
import { Table2, List } from 'lucide-react'

interface TasksPageViewProps {
  tasks: Task[]
  onTaskUpdate: (taskId: string, updates: TaskUpdate) => Promise<void>
  onTaskDelete: (taskId: string) => Promise<void>
  onTaskToggle: (taskId: string, completed: boolean) => Promise<void>
}

type ViewMode = 'table' | 'list'

export function TasksPageView({
  tasks,
  onTaskUpdate,
  onTaskDelete,
  onTaskToggle,
}: TasksPageViewProps) {
  // View state
  const [viewMode, setViewMode] = useState<ViewMode>('table')
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  // Filter state
  const [filters, setFilters] = useState<TaskFilters>({
    search: '',
    status: 'all',
    priority: 'all',
    dateFrom: null,
    dateTo: null,
  })

  // Sort state
  const [sortField, setSortField] = useState<SortField>('date')
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')

  // Selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  // Keyboard navigation state
  const [focusedIndex, setFocusedIndex] = useState(0)

  // Debounced search
  const [debouncedSearch, setDebouncedSearch] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search)
    }, 300)

    return () => clearTimeout(timer)
  }, [filters.search])

  // Responsive view mode - auto-switch to list on mobile
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setViewMode('list')
      }
    }

    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Filter and sort tasks
  const filteredAndSortedTasks = useMemo(() => {
    let filtered = tasks

    // Search filter (debounced)
    if (debouncedSearch) {
      const searchLower = debouncedSearch.toLowerCase()
      filtered = filtered.filter(
        (task) =>
          task.title.toLowerCase().includes(searchLower) ||
          task.description?.toLowerCase().includes(searchLower)
      )
    }

    // Status filter
    if (filters.status !== 'all') {
      filtered = filtered.filter((task) => {
        switch (filters.status) {
          case 'active':
            return !task.is_completed
          case 'completed':
            return task.is_completed
          case 'scheduled':
            return task.is_scheduled
          case 'unscheduled':
            return !task.is_scheduled
          default:
            return true
        }
      })
    }

    // Priority filter
    if (filters.priority !== 'all') {
      filtered = filtered.filter((task) => task.priority === Number(filters.priority))
    }

    // Date range filter
    if (filters.dateFrom || filters.dateTo) {
      filtered = filtered.filter((task) => {
        if (!task.date) return false
        try {
          const taskDate = parseISO(task.date)
          if (filters.dateFrom && isBefore(taskDate, startOfDay(parseISO(filters.dateFrom)))) {
            return false
          }
          if (filters.dateTo && isAfter(taskDate, endOfDay(parseISO(filters.dateTo)))) {
            return false
          }
          return true
        } catch {
          return false
        }
      })
    }

    // Sort
    const sorted = [...filtered].sort((a, b) => {
      let comparison = 0

      switch (sortField) {
        case 'title':
          comparison = a.title.localeCompare(b.title)
          break
        case 'date':
          // Handle null dates - put them at the end
          if (!a.date && !b.date) comparison = 0
          else if (!a.date) comparison = 1
          else if (!b.date) comparison = -1
          else comparison = a.date.localeCompare(b.date)
          break
        case 'priority':
          comparison = a.priority - b.priority
          break
        case 'status':
          comparison = Number(a.is_completed) - Number(b.is_completed)
          break
      }

      return sortDirection === 'asc' ? comparison : -comparison
    })

    return sorted
  }, [tasks, debouncedSearch, filters, sortField, sortDirection])

  // Reset focused index when filtered tasks change
  useEffect(() => {
    setFocusedIndex(0)
  }, [filteredAndSortedTasks.length])

  // Handle sort change
  const handleSortChange = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('asc')
    }
  }

  // Task actions
  const handleTaskClick = (task: Task) => {
    setSelectedTask(task)
    setIsModalOpen(true)
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setSelectedTask(null)
  }

  // Bulk actions
  const handleCompleteSelected = async () => {
    const confirmMessage = `Mark ${selectedIds.size} task${selectedIds.size > 1 ? 's' : ''} as complete?`
    if (!confirm(confirmMessage)) return

    for (const taskId of selectedIds) {
      await onTaskToggle(taskId, true)
    }
    setSelectedIds(new Set())
  }

  const handleDeleteSelected = async () => {
    const confirmMessage = `Delete ${selectedIds.size} task${selectedIds.size > 1 ? 's' : ''}? This action cannot be undone.`
    if (!confirm(confirmMessage)) return

    for (const taskId of selectedIds) {
      await onTaskDelete(taskId)
    }
    setSelectedIds(new Set())
  }

  const handleClearSelection = () => {
    setSelectedIds(new Set())
  }

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't handle if modal is open or user is typing in an input
      if (
        isModalOpen ||
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) {
        return
      }

      const tasksCount = filteredAndSortedTasks.length
      if (tasksCount === 0) return

      switch (e.key) {
        case 'j':
          e.preventDefault()
          setFocusedIndex((prev) => Math.min(prev + 1, tasksCount - 1))
          break
        case 'k':
          e.preventDefault()
          setFocusedIndex((prev) => Math.max(prev - 1, 0))
          break
        case 'x':
          e.preventDefault()
          if (focusedIndex >= 0 && focusedIndex < tasksCount) {
            const task = filteredAndSortedTasks[focusedIndex]
            onTaskToggle(task.id, !task.is_completed)
          }
          break
        case 'Enter':
          e.preventDefault()
          if (focusedIndex >= 0 && focusedIndex < tasksCount) {
            handleTaskClick(filteredAndSortedTasks[focusedIndex])
          }
          break
        case 'Escape':
          if (selectedIds.size > 0) {
            e.preventDefault()
            handleClearSelection()
          }
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    filteredAndSortedTasks,
    focusedIndex,
    selectedIds,
    isModalOpen,
    onTaskToggle,
  ])

  return (
    <div className="h-full overflow-auto">
      <div className="container max-w-7xl py-6 px-4 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">All Tasks</h1>
            <p className="text-muted-foreground mt-1">
              Manage and organize all your tasks
            </p>
          </div>

          {/* View Mode Toggle (hidden on mobile) */}
          <div className="hidden md:flex items-center gap-1 border rounded-lg p-1">
            <Button
              variant={viewMode === 'table' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('table')}
              aria-label="Table view"
              aria-pressed={viewMode === 'table'}
            >
              <Table2 className="h-4 w-4" />
            </Button>
            <Button
              variant={viewMode === 'list' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              aria-pressed={viewMode === 'list'}
            >
              <List className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Filters */}
        <TasksFilterBar
          filters={filters}
          onFiltersChange={setFilters}
          totalTasks={tasks.length}
          filteredCount={filteredAndSortedTasks.length}
        />

        {/* Keyboard shortcuts hint */}
        <div className="text-xs text-muted-foreground hidden md:block">
          <span className="font-semibold">Keyboard shortcuts:</span>{' '}
          <kbd className="px-1.5 py-0.5 bg-muted rounded">j</kbd>/
          <kbd className="px-1.5 py-0.5 bg-muted rounded">k</kbd> navigate,{' '}
          <kbd className="px-1.5 py-0.5 bg-muted rounded">x</kbd> toggle complete,{' '}
          <kbd className="px-1.5 py-0.5 bg-muted rounded">Enter</kbd> open task
        </div>

        {/* Tasks View */}
        {viewMode === 'table' ? (
          <TasksTable
            tasks={filteredAndSortedTasks}
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
            onTaskClick={handleTaskClick}
            onTaskToggle={onTaskToggle}
            sortField={sortField}
            sortDirection={sortDirection}
            onSortChange={handleSortChange}
            focusedIndex={focusedIndex}
            onFocusChange={setFocusedIndex}
          />
        ) : (
          <TasksListView
            tasks={filteredAndSortedTasks}
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
            onTaskClick={handleTaskClick}
            onTaskToggle={onTaskToggle}
            focusedIndex={focusedIndex}
            onFocusChange={setFocusedIndex}
          />
        )}

        {/* Bulk Actions */}
        <TasksBulkActions
          selectedCount={selectedIds.size}
          onCompleteSelected={handleCompleteSelected}
          onDeleteSelected={handleDeleteSelected}
          onClearSelection={handleClearSelection}
        />
      </div>

      {/* Task Modal */}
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
