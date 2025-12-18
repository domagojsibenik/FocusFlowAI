'use client'

import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Badge } from '@/components/ui/badge'
import { Search, Filter, X, Calendar } from 'lucide-react'
import { format } from 'date-fns'

export type TaskStatus = 'all' | 'active' | 'completed' | 'scheduled' | 'unscheduled'
export type TaskPriority = 'all' | '0' | '1' | '2' | '3'

export interface TaskFilters {
  search: string
  status: TaskStatus
  priority: TaskPriority
  dateFrom: string | null
  dateTo: string | null
}

interface TasksFilterBarProps {
  filters: TaskFilters
  onFiltersChange: (filters: TaskFilters) => void
  totalTasks: number
  filteredCount: number
}

const statusOptions = [
  { value: 'all', label: 'All Tasks' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'unscheduled', label: 'Unscheduled' },
] as const

const priorityOptions = [
  { value: 'all', label: 'All Priorities' },
  { value: '0', label: 'None' },
  { value: '1', label: '!' },
  { value: '2', label: '!!' },
  { value: '3', label: '!!!' },
] as const

export function TasksFilterBar({
  filters,
  onFiltersChange,
  totalTasks,
  filteredCount,
}: TasksFilterBarProps) {
  const [isDateRangeOpen, setIsDateRangeOpen] = useState(false)

  const handleSearchChange = (value: string) => {
    onFiltersChange({ ...filters, search: value })
  }

  const handleStatusChange = (value: TaskStatus) => {
    onFiltersChange({ ...filters, status: value })
  }

  const handlePriorityChange = (value: TaskPriority) => {
    onFiltersChange({ ...filters, priority: value })
  }

  const handleDateFromChange = (value: string) => {
    onFiltersChange({ ...filters, dateFrom: value || null })
  }

  const handleDateToChange = (value: string) => {
    onFiltersChange({ ...filters, dateTo: value || null })
  }

  const clearDateRange = () => {
    onFiltersChange({ ...filters, dateFrom: null, dateTo: null })
    setIsDateRangeOpen(false)
  }

  const hasActiveFilters =
    filters.status !== 'all' ||
    filters.priority !== 'all' ||
    filters.dateFrom !== null ||
    filters.dateTo !== null

  const clearAllFilters = () => {
    onFiltersChange({
      search: filters.search,
      status: 'all',
      priority: 'all',
      dateFrom: null,
      dateTo: null,
    })
  }

  const formatDateRange = () => {
    if (!filters.dateFrom && !filters.dateTo) return null
    if (filters.dateFrom && !filters.dateTo) {
      return `From ${format(new Date(filters.dateFrom), 'MMM d, yyyy')}`
    }
    if (!filters.dateFrom && filters.dateTo) {
      return `Until ${format(new Date(filters.dateTo), 'MMM d, yyyy')}`
    }
    return `${format(new Date(filters.dateFrom!), 'MMM d')} - ${format(new Date(filters.dateTo!), 'MMM d, yyyy')}`
  }

  const dateRangeText = formatDateRange()

  return (
    <div className="space-y-4">
      {/* Search and Filter Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Search */}
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search tasks..."
            value={filters.search}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="pl-9"
            aria-label="Search tasks"
          />
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter */}
          <Select value={filters.status} onValueChange={handleStatusChange}>
            <SelectTrigger className="w-[140px]" aria-label="Filter by status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {statusOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Priority Filter */}
          <Select value={filters.priority} onValueChange={handlePriorityChange}>
            <SelectTrigger className="w-[140px]" aria-label="Filter by priority">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {priorityOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Date Range Filter */}
          <Popover open={isDateRangeOpen} onOpenChange={setIsDateRangeOpen}>
            <PopoverTrigger asChild>
              <Button
                variant={dateRangeText ? 'default' : 'outline'}
                size="default"
                className="gap-2"
                aria-label="Filter by date range"
              >
                <Calendar className="h-4 w-4" />
                {dateRangeText || 'Date Range'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80" align="end">
              <div className="space-y-4">
                <div className="space-y-2">
                  <label htmlFor="date-from" className="text-sm font-medium">
                    From
                  </label>
                  <Input
                    id="date-from"
                    type="date"
                    value={filters.dateFrom || ''}
                    onChange={(e) => handleDateFromChange(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="date-to" className="text-sm font-medium">
                    To
                  </label>
                  <Input
                    id="date-to"
                    type="date"
                    value={filters.dateTo || ''}
                    onChange={(e) => handleDateToChange(e.target.value)}
                  />
                </div>
                <div className="flex justify-between">
                  <Button variant="outline" size="sm" onClick={clearDateRange}>
                    Clear
                  </Button>
                  <Button size="sm" onClick={() => setIsDateRangeOpen(false)}>
                    Apply
                  </Button>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          {/* Clear All Filters */}
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearAllFilters}
              className="gap-1"
              aria-label="Clear all filters"
            >
              <X className="h-4 w-4" />
              Clear
            </Button>
          )}
        </div>
      </div>

      {/* Active Filters Summary */}
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <span>
            Showing {filteredCount} of {totalTasks} tasks
          </span>
          {hasActiveFilters && (
            <>
              <span>•</span>
              <div className="flex flex-wrap gap-1">
                {filters.status !== 'all' && (
                  <Badge variant="secondary">
                    {statusOptions.find((o) => o.value === filters.status)?.label}
                  </Badge>
                )}
                {filters.priority !== 'all' && (
                  <Badge variant="secondary">
                    Priority: {priorityOptions.find((o) => o.value === filters.priority)?.label}
                  </Badge>
                )}
                {dateRangeText && (
                  <Badge variant="secondary">{dateRangeText}</Badge>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
