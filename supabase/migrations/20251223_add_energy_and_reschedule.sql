-- Migration: Add energy_level and reschedule_count to tasks table
-- Date: 2025-12-23
-- Description: Adds energy-based scheduling and procrastination tracking

-- Add energy_level column with constraint
ALTER TABLE public.tasks
ADD COLUMN IF NOT EXISTS energy_level TEXT DEFAULT 'medium'
CHECK (energy_level IN ('high', 'medium', 'low'));

-- Add reschedule_count column
ALTER TABLE public.tasks
ADD COLUMN IF NOT EXISTS reschedule_count INTEGER DEFAULT 0;

-- Add index for querying stale tasks
CREATE INDEX IF NOT EXISTS idx_tasks_reschedule_count ON public.tasks(reschedule_count);

-- Add index for energy-based filtering
CREATE INDEX IF NOT EXISTS idx_tasks_energy_level ON public.tasks(energy_level);

-- Add comment for documentation
COMMENT ON COLUMN public.tasks.energy_level IS 'Energy level required: high (deep work), medium (regular), low (admin/chore)';
COMMENT ON COLUMN public.tasks.reschedule_count IS 'Number of times task has been rescheduled to future dates';
