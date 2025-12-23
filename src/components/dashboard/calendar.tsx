'use client'

import { useCallback, useMemo, useState } from 'react'
import { Calendar, dateFnsLocalizer, Views, SlotInfo } from 'react-big-calendar'
import withDragAndDrop, { EventInteractionArgs } from 'react-big-calendar/lib/addons/dragAndDrop'
import { format, parse, startOfWeek, getDay, isToday, getWeek, addWeeks, subWeeks } from 'date-fns'
import { enUS } from 'date-fns/locale'
import type { Task } from '@/lib/supabase/types'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

import 'react-big-calendar/lib/css/react-big-calendar.css'
import 'react-big-calendar/lib/addons/dragAndDrop/styles.css'

const locales = {
  'en-US': enUS,
}

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: () => startOfWeek(new Date(), { weekStartsOn: 1 }),
  getDay,
  locales,
})

// Custom header component for day columns
function CustomDateHeader({ date }: { date: Date }) {
  const dayName = format(date, 'EEE', { locale: enUS })
  const dayNum = format(date, 'd')
  const today = isToday(date)

  return (
    <div className="flex flex-col items-center py-2">
      <span className="text-xs font-medium text-muted-foreground uppercase">{dayName}</span>
      <span
        className={`mt-1 flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${
          today
            ? 'bg-primary text-primary-foreground'
            : 'text-foreground'
        }`}
      >
        {dayNum}
      </span>
    </div>
  )
}

interface CalendarEvent {
  id: string
  title: string
  start: Date
  end: Date
  task: Task
}

const DnDCalendar = withDragAndDrop<CalendarEvent>(Calendar)

// Helper function to mix primary color with white to create solid opaque pastel
const mixColorWithWhite = (hex: string, whiteMixPercent: number) => {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)

  // Mix with white (255, 255, 255)
  const mixedR = Math.round(r * (1 - whiteMixPercent) + 255 * whiteMixPercent)
  const mixedG = Math.round(g * (1 - whiteMixPercent) + 255 * whiteMixPercent)
  const mixedB = Math.round(b * (1 - whiteMixPercent) + 255 * whiteMixPercent)

  // Convert back to hex
  const toHex = (n: number) => n.toString(16).padStart(2, '0')
  return `#${toHex(mixedR)}${toHex(mixedG)}${toHex(mixedB)}`
}

// Helper function to darken a color by mixing with black
const darkenColor = (hex: string, darkenPercent: number) => {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)

  // Mix with black (0, 0, 0) - reduce values
  const darkenedR = Math.round(r * (1 - darkenPercent))
  const darkenedG = Math.round(g * (1 - darkenPercent))
  const darkenedB = Math.round(b * (1 - darkenPercent))

  // Convert back to hex
  const toHex = (n: number) => n.toString(16).padStart(2, '0')
  return `#${toHex(darkenedR)}${toHex(darkenedG)}${toHex(darkenedB)}`
}

interface TaskCalendarProps {
  tasks: Task[]
  onTaskUpdate: (taskId: string, updates: Partial<Task>) => void
  onTaskSelect: (task: Task) => void
  onSlotSelect: (start: Date, end: Date) => void
  draggedTaskId: string | null
}

export function TaskCalendar({
  tasks,
  onTaskUpdate,
  onTaskSelect,
  onSlotSelect,
  draggedTaskId,
}: TaskCalendarProps) {
  // Current date state for week navigation
  const [currentDate, setCurrentDate] = useState(new Date())

  // Optimistic updates state - stores temporary event updates before backend confirms
  const [optimisticUpdates, setOptimisticUpdates] = useState<Map<string, CalendarEvent>>(new Map())

  // Convert tasks to calendar events, merging with optimistic updates for instant UI feedback
  const events: CalendarEvent[] = useMemo(() => {
    return tasks
      .filter((task) => task.is_scheduled && task.date && task.start_time)
      .map((task) => {
        // Check if there's an optimistic update for this task
        const optimisticEvent = optimisticUpdates.get(task.id)
        if (optimisticEvent) {
          return optimisticEvent
        }

        const startDate = new Date(`${task.date}T${task.start_time}`)
        const endDate = new Date(startDate.getTime() + task.duration_minutes * 60000)
        return {
          id: task.id,
          title: task.title,
          start: startDate,
          end: endDate,
          task,
        }
      })
  }, [tasks, optimisticUpdates])

  const handleEventDrop = useCallback(
    (args: EventInteractionArgs<CalendarEvent>) => {
      const { event, start, end } = args
      const startDate = start instanceof Date ? start : new Date(start)
      const endDate = end instanceof Date ? end : new Date(end)

      const date = format(startDate, 'yyyy-MM-dd')
      const startTime = format(startDate, 'HH:mm:ss')
      const durationMinutes = Math.round((endDate.getTime() - startDate.getTime()) / 60000)

      // OPTIMISTIC UPDATE: Immediately update UI with new position
      const optimisticEvent: CalendarEvent = {
        ...event,
        start: startDate,
        end: endDate,
        task: {
          ...event.task,
          date,
          start_time: startTime,
          duration_minutes: durationMinutes,
        }
      }

      setOptimisticUpdates(prev => {
        const next = new Map(prev)
        next.set(event.id, optimisticEvent)
        return next
      })

      // Fire backend update in background
      Promise.resolve(onTaskUpdate(event.id, {
        date,
        start_time: startTime,
        duration_minutes: durationMinutes,
        is_scheduled: true,
      }))
        .then(() => {
          // Success: clear optimistic update (backend data will take over)
          setOptimisticUpdates(prev => {
            const next = new Map(prev)
            next.delete(event.id)
            return next
          })
        })
        .catch(() => {
          // Error: rollback optimistic update
          setOptimisticUpdates(prev => {
            const next = new Map(prev)
            next.delete(event.id)
            return next
          })
        })
    },
    [onTaskUpdate]
  )

  const handleEventResize = useCallback(
    (args: EventInteractionArgs<CalendarEvent>) => {
      const { event, start, end } = args
      const startDate = start instanceof Date ? start : new Date(start)
      const endDate = end instanceof Date ? end : new Date(end)

      const durationMinutes = Math.round((endDate.getTime() - startDate.getTime()) / 60000)
      const startTime = format(startDate, 'HH:mm:ss')
      const date = format(startDate, 'yyyy-MM-dd')

      // OPTIMISTIC UPDATE: Immediately update UI with new size
      const optimisticEvent: CalendarEvent = {
        ...event,
        start: startDate,
        end: endDate,
        task: {
          ...event.task,
          date,
          start_time: startTime,
          duration_minutes: durationMinutes,
        }
      }

      setOptimisticUpdates(prev => {
        const next = new Map(prev)
        next.set(event.id, optimisticEvent)
        return next
      })

      // Fire backend update in background
      Promise.resolve(onTaskUpdate(event.id, {
        start_time: startTime,
        duration_minutes: durationMinutes,
      }))
        .then(() => {
          // Success: clear optimistic update (backend data will take over)
          setOptimisticUpdates(prev => {
            const next = new Map(prev)
            next.delete(event.id)
            return next
          })
        })
        .catch(() => {
          // Error: rollback optimistic update
          setOptimisticUpdates(prev => {
            const next = new Map(prev)
            next.delete(event.id)
            return next
          })
        })
    },
    [onTaskUpdate]
  )

  const handleSelectEvent = useCallback(
    (event: CalendarEvent) => {
      onTaskSelect(event.task)
    },
    [onTaskSelect]
  )

  const handleSelectSlot = useCallback(
    (slotInfo: SlotInfo) => {
      onSlotSelect(slotInfo.start, slotInfo.end)
    },
    [onSlotSelect]
  )

  // Handle drop from outside (inbox)
  const handleDropFromOutside = useCallback(
    (args: { start: string | Date; end: string | Date; allDay?: boolean }) => {
      if (!draggedTaskId) return

      const startDate = args.start instanceof Date ? args.start : new Date(args.start)
      const endDate = args.end instanceof Date ? args.end : new Date(args.end)

      const date = format(startDate, 'yyyy-MM-dd')
      const startTime = format(startDate, 'HH:mm:ss')
      const durationMinutes = Math.max(30, Math.round((endDate.getTime() - startDate.getTime()) / 60000))

      onTaskUpdate(draggedTaskId, {
        date,
        start_time: startTime,
        duration_minutes: durationMinutes,
        is_scheduled: true,
      })
    },
    [draggedTaskId, onTaskUpdate]
  )

  const dragFromOutsideItem = useCallback(() => {
    if (!draggedTaskId) return null as unknown as CalendarEvent
    const task = tasks.find(t => t.id === draggedTaskId)
    if (!task) return null as unknown as CalendarEvent
    return {
      id: task.id,
      title: task.title,
      start: new Date(),
      end: new Date(Date.now() + 30 * 60000),
      task,
    }
  }, [draggedTaskId, tasks])

  // Custom event styling - use task's random pastel color
  const eventStyleGetter = useCallback((event: CalendarEvent) => {
    const task = event.task
    const primaryColor = task.color || '#93c5fd'
    // Create SOLID opaque pastel background by mixing 20% white with primary color for very strong colors
    const backgroundColor = mixColorWithWhite(primaryColor, 0.20)
    // Create darker shade for border (30% darker)
    const borderColor = darkenColor(primaryColor, 0.30)

    // Add diagonal stripes for completed tasks
    const backgroundImage = task.is_completed
      ? 'repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(255, 255, 255, 0.8) 10px, rgba(255, 255, 255, 0.8) 20px)'
      : 'none'

    return {
      style: {
        backgroundColor,
        backgroundImage,
        borderLeft: `2px solid ${borderColor}`,
        borderTop: 'none',
        borderRight: 'none',
        borderBottom: 'none',
        borderTopRightRadius: '4px',
        borderBottomRightRadius: '4px',
        borderTopLeftRadius: '0',
        borderBottomLeftRadius: '0',
        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
        padding: '0',
        overflow: 'hidden',
        cursor: 'pointer'
      },
    }
  }, [])

  // Priority labels
  const priorityLabels = ['', '!', '!!', '!!!']

  // Custom event component - title with priority circle in top right
  const EventComponent = useCallback(({ event }: { event: CalendarEvent }) => {
    const task = event.task
    const startTime = format(event.start, 'HH:mm')
    const endTime = format(event.end, 'HH:mm')

    // Create very dark shade of task color for title (75% darker)
    const primaryColor = task.color || '#93c5fd'
    const titleColor = darkenColor(primaryColor, 0.75)

    return (
      <div className="relative h-full overflow-hidden flex flex-col" style={{
        fontFamily: 'var(--font-inter), Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        padding: '3px 4px'
      }}>
        {task.priority > 0 && (
          <span className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-white/80 text-[10px] font-bold text-gray-700">
            {priorityLabels[task.priority]}
          </span>
        )}
        <span
          className="block truncate pr-6"
          style={{
            color: titleColor,
            fontWeight: 500,
            fontSize: '14px',
            lineHeight: '1.4',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis'
          }}
        >
          {task.title}
        </span>
        <span
          style={{
            color: '#6B7280',
            fontWeight: 500,
            fontSize: '11px',
            marginTop: '1px'
          }}
        >
          {startTime} - {endTime}
        </span>
      </div>
    )
  }, [])

  // Handlers for week navigation
  const handleNavigate = useCallback((newDate: Date) => {
    setCurrentDate(newDate)
  }, [])

  const goToPreviousWeek = useCallback(() => {
    setCurrentDate(prev => subWeeks(prev, 1))
  }, [])

  const goToNextWeek = useCallback(() => {
    setCurrentDate(prev => addWeeks(prev, 1))
  }, [])

  const goToToday = useCallback(() => {
    setCurrentDate(new Date())
  }, [])

  // Custom toolbar with month/week display and navigation
  const CustomToolbar = useCallback(({ date }: { date: Date }) => {
    const monthName = format(date, 'MMMM yyyy', { locale: enUS })
    const weekNum = getWeek(date, { weekStartsOn: 1 })
    const isCurrentWeek = getWeek(new Date(), { weekStartsOn: 1 }) === weekNum &&
                          new Date().getFullYear() === date.getFullYear()

    return (
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-baseline gap-2">
          <h2 className="text-xl font-semibold">{monthName}</h2>
          <span className="text-sm text-muted-foreground">W{weekNum}</span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={goToPreviousWeek}
            className="h-8 w-8"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          {!isCurrentWeek && (
            <Button
              variant="outline"
              size="sm"
              onClick={goToToday}
              className="h-8"
            >
              Danas
            </Button>
          )}
          <Button
            variant="outline"
            size="icon"
            onClick={goToNextWeek}
            className="h-8 w-8"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    )
  }, [goToPreviousWeek, goToNextWeek, goToToday])

  return (
    <div className="h-full calendar-minimal">
      <DnDCalendar
        localizer={localizer}
        events={events}
        date={currentDate}
        onNavigate={handleNavigate}
        defaultView={Views.WORK_WEEK}
        views={[Views.WORK_WEEK, Views.DAY]}
        step={5}
        timeslots={12}
        min={new Date(0, 0, 0, 6, 0, 0)}
        max={new Date(0, 0, 0, 22, 0, 0)}
        onEventDrop={handleEventDrop}
        onEventResize={handleEventResize}
        onSelectEvent={handleSelectEvent}
        onSelectSlot={handleSelectSlot}
        onDropFromOutside={handleDropFromOutside}
        dragFromOutsideItem={dragFromOutsideItem}
        selectable
        resizable
        eventPropGetter={eventStyleGetter}
        components={{
          event: EventComponent,
          toolbar: CustomToolbar,
          week: {
            header: CustomDateHeader,
          },
          work_week: {
            header: CustomDateHeader,
          },
        }}
        draggableAccessor={() => true}
        formats={{
          timeGutterFormat: 'HH:mm',
        }}
        style={{ height: '100%' }}
      />
    </div>
  )
}
