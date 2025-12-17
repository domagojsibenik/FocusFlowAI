-- Add color column to tasks table
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS color TEXT DEFAULT '#93c5fd';
