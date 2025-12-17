'use client'

import { useCallback, useMemo } from 'react'
import { Calendar, dateFnsLocalizer, Views, SlotInfo } from 'react-big-calendar'
import withDragAndDrop, { EventInteractionArgs } from 'react-big-calendar/lib/addons/dragAndDrop'
import { format, parse, startOfWeek, getDay, isToday, getWeek } from 'date-fns'
import { enUS } from 'date-fns/locale'
import type { Task } from '@/lib/supabase/types'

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
  // Convert tasks to calendar events
  const events: CalendarEvent[] = useMemo(() => {
    return tasks
      .filter((task) => task.is_scheduled && task.date && task.start_time)
      .map((task) => {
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
  }, [tasks])

  const handleEventDrop = useCallback(
    (args: EventInteractionArgs<CalendarEvent>) => {
      const { event, start, end } = args
      const startDate = start instanceof Date ? start : new Date(start)
      const endDate = end instanceof Date ? end : new Date(end)

      const date = format(startDate, 'yyyy-MM-dd')
      const startTime = format(startDate, 'HH:mm:ss')
      const durationMinutes = Math.round((endDate.getTime() - startDate.getTime()) / 60000)

      onTaskUpdate(event.id, {
        date,
        start_time: startTime,
        duration_minutes: durationMinutes,
        is_scheduled: true,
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

      onTaskUpdate(event.id, {
        start_time: startTime,
        duration_minutes: durationMinutes,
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
    const backgroundColor = task.is_completed ? '#e5e7eb' : (task.color || '#93c5fd')

    return {
      style: {
        backgroundColor,
        borderRadius: '6px',
        border: 'none',
        color: '#1f2937',
        fontSize: '12px',
        padding: '4px 6px',
        opacity: task.is_completed ? 0.6 : 1,
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
      },
    }
  }, [])

  // Priority labels
  const priorityLabels = ['', '!', '!!', '!!!']

  // Custom event component - title with priority circle in top right
  const EventComponent = useCallback(({ event }: { event: CalendarEvent }) => {
    const task = event.task
    return (
      <div className="relative h-full overflow-hidden p-1">
        {task.priority > 0 && (
          <span className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-white/80 text-[10px] font-bold text-gray-700">
            {priorityLabels[task.priority]}
          </span>
        )}
        <span className="block truncate text-[13px] font-semibold leading-tight pr-6">{task.title}</span>
      </div>
    )
  }, [])

  // Custom toolbar with month/week display
  const CustomToolbar = useCallback(({ date }: { date: Date }) => {
    const monthName = format(date, 'MMMM', { locale: enUS })
    const weekNum = getWeek(date, { weekStartsOn: 1 })

    return (
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-baseline gap-2">
          <h2 className="text-xl font-semibold">{monthName}</h2>
          <span className="text-sm text-muted-foreground">W{weekNum}</span>
        </div>
      </div>
    )
  }, [])

  return (
    <div className="h-full calendar-minimal">
      <DnDCalendar
        localizer={localizer}
        events={events}
        defaultView={Views.WORK_WEEK}
        views={[Views.WORK_WEEK, Views.DAY]}
        step={30}
        timeslots={2}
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
