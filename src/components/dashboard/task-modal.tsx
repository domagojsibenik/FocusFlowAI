'use client'

import { useState, useEffect } from 'react'
import { format } from 'date-fns'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Trash2, Calendar, Clock, AlertCircle, Zap, Circle, Coffee } from 'lucide-react'
import type { Task, TaskUpdate } from '@/lib/supabase/types'

interface TaskModalProps {
  task: Task | null
  isOpen: boolean
  onClose: () => void
  onUpdate: (taskId: string, updates: TaskUpdate) => void
  onDelete: (taskId: string) => void
}

const priorityLabels = ['None', '!', '!!', '!!!']

export function TaskModal({
  task,
  isOpen,
  onClose,
  onUpdate,
  onDelete,
}: TaskModalProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [date, setDate] = useState('')
  const [startTime, setStartTime] = useState('')
  const [durationMinutes, setDurationMinutes] = useState(30)
  const [priority, setPriority] = useState<0 | 1 | 2 | 3>(0)
  const [energyLevel, setEnergyLevel] = useState<'high' | 'medium' | 'low'>('medium')

  useEffect(() => {
    if (task) {
      setTitle(task.title)
      setDescription(task.description || '')
      setDate(task.date || '')
      setStartTime(task.start_time?.slice(0, 5) || '')
      setDurationMinutes(task.duration_minutes)
      setPriority(task.priority)
      setEnergyLevel(task.energy_level || 'medium')
    }
  }, [task])

  const handleSave = () => {
    if (!task) return

    onUpdate(task.id, {
      title,
      description: description || null,
      date: date || null,
      start_time: startTime ? `${startTime}:00` : null,
      duration_minutes: durationMinutes,
      priority,
      energy_level: energyLevel,
      is_scheduled: !!(date && startTime),
    })
    onClose()
  }

  const handleDelete = () => {
    if (!task) return
    if (confirm('Are you sure you want to delete this task?')) {
      onDelete(task.id)
      onClose()
    }
  }

  const cyclePriority = () => {
    setPriority(((priority + 1) % 4) as 0 | 1 | 2 | 3)
  }

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    if (hours === 0) return `${mins}m`
    if (mins === 0) return `${hours}h`
    return `${hours}h ${mins}m`
  }

  if (!task) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="sr-only">Edit Task</DialogTitle>
        </DialogHeader>

        {/* Header with date/time info */}
        <div className="flex items-center gap-4 border-b pb-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <Calendar className="h-4 w-4" />
            {date ? format(new Date(date), 'EEE, MMM d') : 'No date'}
          </div>
          <div className="flex items-center gap-1">
            <Clock className="h-4 w-4" />
            {startTime || '--:--'}
          </div>
          <div className="flex items-center gap-1">
            <Clock className="h-4 w-4" />
            {formatDuration(durationMinutes)}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={cyclePriority}
            className="ml-auto"
          >
            <AlertCircle className="mr-1 h-4 w-4" />
            {priorityLabels[priority]}
          </Button>
        </div>

        {/* Title */}
        <div className="space-y-4">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Task title"
            className="border-none text-lg font-medium shadow-none focus-visible:ring-0"
          />

          {/* Description */}
          <div>
            <Label className="text-muted-foreground">Description</Label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add a description..."
              className="mt-1 w-full resize-none rounded-md border-none bg-muted/50 p-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
              rows={3}
            />
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Date</Label>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label>Start Time</Label>
              <Input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="mt-1"
              />
            </div>
          </div>

          {/* Duration */}
          <div>
            <Label>Duration</Label>
            <div className="mt-1 flex gap-2">
              {[15, 30, 60, 90, 120].map((mins) => (
                <Button
                  key={mins}
                  variant={durationMinutes === mins ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setDurationMinutes(mins)}
                >
                  {formatDuration(mins)}
                </Button>
              ))}
            </div>
          </div>

          {/* Energy Level */}
          <div>
            <Label>Energy Level</Label>
            <div className="mt-1 flex gap-2">
              <Button
                variant={energyLevel === 'high' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setEnergyLevel('high')}
                className="flex-1"
              >
                <Zap className="mr-1 h-4 w-4" />
                High (Deep Work)
              </Button>
              <Button
                variant={energyLevel === 'medium' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setEnergyLevel('medium')}
                className="flex-1"
              >
                <Circle className="mr-1 h-4 w-4" />
                Medium
              </Button>
              <Button
                variant={energyLevel === 'low' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setEnergyLevel('low')}
                className="flex-1"
              >
                <Coffee className="mr-1 h-4 w-4" />
                Low (Admin)
              </Button>
            </div>
          </div>

          {/* Labels (placeholder for future) */}
          <div>
            <Label className="text-muted-foreground">Labels</Label>
            <div className="mt-1 flex flex-wrap gap-1">
              <Badge variant="secondary" className="cursor-pointer">
                + Add Label
              </Badge>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-between border-t pt-4">
          <Button variant="destructive" size="sm" onClick={handleDelete}>
            <Trash2 className="mr-1 h-4 w-4" />
            Delete
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleSave}>Save</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
