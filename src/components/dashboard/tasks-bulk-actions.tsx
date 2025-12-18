'use client'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Badge } from '@/components/ui/badge'
import { CheckCircle2, Trash2, MoreHorizontal, X } from 'lucide-react'

interface TasksBulkActionsProps {
  selectedCount: number
  onCompleteSelected: () => void
  onDeleteSelected: () => void
  onClearSelection: () => void
}

export function TasksBulkActions({
  selectedCount,
  onCompleteSelected,
  onDeleteSelected,
  onClearSelection,
}: TasksBulkActionsProps) {
  if (selectedCount === 0) return null

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-bottom-4">
      <div className="bg-background border rounded-lg shadow-lg px-4 py-3 flex items-center gap-4">
        <Badge variant="secondary" className="text-base px-3 py-1">
          {selectedCount} selected
        </Badge>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="default"
            onClick={onCompleteSelected}
            className="gap-2"
          >
            <CheckCircle2 className="h-4 w-4" />
            Complete
          </Button>

          <Button
            size="sm"
            variant="destructive"
            onClick={onDeleteSelected}
            className="gap-2"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="outline">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onCompleteSelected}>
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Mark as Complete
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={onDeleteSelected}
                className="text-destructive"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Tasks
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            size="sm"
            variant="ghost"
            onClick={onClearSelection}
            className="ml-2"
            aria-label="Clear selection"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
