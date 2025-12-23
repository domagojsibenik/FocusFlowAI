export type Profile = {
  id: string
  email: string
  full_name: string | null
  avatar_url: string | null
  auth_method: 'email' | 'google'
  onboarding_completed: boolean
  created_at: string
  updated_at: string
}

export type Task = {
  id: string
  user_id: string
  title: string
  description: string | null
  date: string | null // YYYY-MM-DD format
  start_time: string | null // HH:MM:SS format
  duration_minutes: number
  is_completed: boolean
  priority: 0 | 1 | 2 | 3 // 0=none, 1=!, 2=!!, 3=!!!
  color: string // hex color for the task
  labels: string[]
  is_scheduled: boolean
  energy_level: 'high' | 'medium' | 'low' // energy required for task
  reschedule_count: number // number of times rescheduled to future
  created_at: string
  updated_at: string
}

export type TaskInsert = Omit<Task, 'id' | 'created_at' | 'updated_at'>
export type TaskUpdate = Partial<Omit<Task, 'id' | 'user_id' | 'created_at' | 'updated_at'>>

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile
        Insert: Omit<Profile, 'created_at' | 'updated_at'>
        Update: Partial<Omit<Profile, 'id' | 'created_at' | 'updated_at'>>
      }
      tasks: {
        Row: Task
        Insert: TaskInsert
        Update: TaskUpdate
      }
    }
  }
}
