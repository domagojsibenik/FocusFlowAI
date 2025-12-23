'use client'

import { useMemo } from 'react'
import { useTasks } from '@/hooks/use-tasks'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { startOfWeek, endOfWeek, isWithinInterval, parseISO, format, getDay, isBefore, startOfDay } from 'date-fns'
import { Lightbulb, TrendingUp, Target, Clock, Zap } from 'lucide-react'

// Helper to get the last completed work week (Mon-Fri)
// Always shows the previous finished work week for stable analytics
function getWorkWeekRange() {
  const now = new Date()
  const dayOfWeek = getDay(now)

  // Calculate how many days to go back to reach last Friday
  let daysToLastFriday
  if (dayOfWeek === 0) {
    // Sunday -> 2 days back to Friday
    daysToLastFriday = 2
  } else if (dayOfWeek === 6) {
    // Saturday -> 1 day back to Friday
    daysToLastFriday = 1
  } else {
    // Monday (1) to Friday (5) -> go back to previous Friday
    daysToLastFriday = dayOfWeek + 2 // Mon=3, Tue=4, Wed=5, Thu=6, Fri=7
  }

  // Get last Friday
  const lastFriday = new Date(now)
  lastFriday.setDate(now.getDate() - daysToLastFriday)
  lastFriday.setHours(23, 59, 59, 999)

  // Get the Monday of that week
  const weekStart = new Date(lastFriday)
  weekStart.setDate(lastFriday.getDate() - 4) // Friday - 4 days = Monday
  weekStart.setHours(0, 0, 0, 0)

  return { weekStart, weekEnd: lastFriday }
}

export default function StatisticsPage() {
  const { tasks, isLoading } = useTasks()

  const analytics = useMemo(() => {
    const { weekStart, weekEnd } = getWorkWeekRange()

    // Filter tasks for Mon-Fri only
    const workWeekTasks = tasks.filter(task => {
      if (!task.date) return false
      const taskDate = parseISO(task.date)
      const day = getDay(taskDate)
      // Exclude weekends (0 = Sunday, 6 = Saturday)
      if (day === 0 || day === 6) return false
      // Check if in current work week
      return isWithinInterval(taskDate, { start: weekStart, end: weekEnd })
    })

    const completedTasks = workWeekTasks.filter(t => t.is_completed)
    const scheduledTasks = workWeekTasks.filter(t => t.is_scheduled)

    // Metric A: Focus Hours
    const totalMinutes = completedTasks.reduce((sum, task) => sum + (task.duration_minutes || 0), 0)
    const focusHours = Math.floor(totalMinutes / 60)
    const focusMinutes = totalMinutes % 60

    // Metric B: Efficiency Rate
    const efficiencyRate = scheduledTasks.length > 0
      ? Math.round((completedTasks.filter(t => t.is_scheduled).length / scheduledTasks.length) * 100)
      : 0

    // Metric C: Impact Score
    const impactScore = completedTasks.reduce((score, task) => {
      const weights = { 0: 0, 1: 1, 2: 2, 3: 3 }
      return score + weights[task.priority]
    }, 0)

    // Metric D: Daily Velocity
    const dailyVelocity = completedTasks.length > 0
      ? (completedTasks.length / 5).toFixed(1)
      : '0.0'

    // Chart 1: Work Rhythm (Focus hours per day Mon-Fri)
    const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
    const workRhythmData = dayNames.map((day, index) => {
      const dayDate = new Date(weekStart)
      dayDate.setDate(weekStart.getDate() + index)

      const dayTasks = completedTasks.filter(task => {
        const taskDate = parseISO(task.date!)
        return format(taskDate, 'yyyy-MM-dd') === format(dayDate, 'yyyy-MM-dd')
      })

      const dayMinutes = dayTasks.reduce((sum, task) => sum + (task.duration_minutes || 0), 0)
      const hours = (dayMinutes / 60).toFixed(1)

      return {
        day,
        hours: parseFloat(hours),
        tasks: dayTasks.length
      }
    })

    // Chart 2: Priority Distribution
    const priorityLabels = { 0: 'No Priority', 1: 'Low', 2: 'Medium', 3: 'High' }
    const priorityColors = {
      0: '#cbd5e1', // gray
      1: '#93c5fd', // blue
      2: '#fbbf24', // amber
      3: '#f87171'  // red
    }

    const priorityDistribution = [0, 1, 2, 3].map(priority => ({
      name: priorityLabels[priority as 0 | 1 | 2 | 3],
      value: completedTasks.filter(t => t.priority === priority).length,
      color: priorityColors[priority as 0 | 1 | 2 | 3]
    })).filter(p => p.value > 0)

    // Smart Insights Logic
    const insights: string[] = []

    // Morning productivity check
    const morningTasks = completedTasks.filter(task => {
      if (!task.start_time) return false
      const hour = parseInt(task.start_time.split(':')[0])
      return hour >= 6 && hour < 12
    })

    if (morningTasks.length > completedTasks.length * 0.6) {
      insights.push('You are an Early Bird. Try scheduling difficult tasks before 11am.')
    }

    // Efficiency check
    if (efficiencyRate < 50 && scheduledTasks.length > 0) {
      insights.push('High scheduling volume detected. Consider planning fewer tasks to increase completion rate.')
    }

    // Impact vs Volume check
    const avgImpact = completedTasks.length > 0 ? impactScore / completedTasks.length : 0
    if (completedTasks.length > 10 && avgImpact < 1) {
      insights.push('You are busy, but working on low-priority items. Try the "Eat the Frog" technique.')
    }

    // High performer insight
    if (efficiencyRate >= 80 && impactScore > 20) {
      insights.push('Outstanding performance! Your focus on high-impact tasks is paying off.')
    }

    // Balanced work pattern
    const dailyVariance = workRhythmData.reduce((sum, d) => sum + Math.abs(d.hours - parseFloat(dailyVelocity) * 0.5), 0) / 5
    if (dailyVariance < 0.5 && completedTasks.length > 0) {
      insights.push('You maintain a consistent work rhythm throughout the week.')
    }

    return {
      focusHours,
      focusMinutes,
      efficiencyRate,
      impactScore,
      dailyVelocity,
      workRhythmData,
      priorityDistribution,
      insights,
      totalCompleted: completedTasks.length,
      totalScheduled: scheduledTasks.length,
      weekRange: `${format(weekStart, 'MMM d')} - ${format(weekEnd, 'MMM d')}`
    }
  }, [tasks])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-muted-foreground">Loading analytics...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Analytics & Productivity</h1>
        <p className="text-muted-foreground mt-1">
          Last Work Week ({analytics.weekRange})
        </p>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Focus Hours</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {analytics.focusHours}h {analytics.focusMinutes}m
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Deep work time this week
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Efficiency Rate</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.efficiencyRate}%</div>
            <p className="text-xs text-muted-foreground mt-1">
              {analytics.totalCompleted} of {analytics.totalScheduled} scheduled tasks
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Impact Score</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.impactScore}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Productivity points earned
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Daily Velocity</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.dailyVelocity}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Tasks completed per day
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Work Rhythm Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Work Rhythm</CardTitle>
            <CardDescription>Focus hours by day (Mon-Fri)</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analytics.workRhythmData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="day" stroke="#6b7280" />
                <YAxis stroke="#6b7280" label={{ value: 'Hours', angle: -90, position: 'insideLeft' }} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-sm">
                          <p className="font-semibold">{payload[0].payload.day}</p>
                          <p className="text-sm text-gray-600">
                            {payload[0].value} hours
                          </p>
                          <p className="text-sm text-gray-600">
                            {payload[0].payload.tasks} tasks completed
                          </p>
                        </div>
                      )
                    }
                    return null
                  }}
                />
                <Bar dataKey="hours" fill="#90b493" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Priority Distribution Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Priority Distribution</CardTitle>
            <CardDescription>Breakdown of completed tasks</CardDescription>
          </CardHeader>
          <CardContent>
            {analytics.priorityDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={analytics.priorityDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                    stroke="none"
                  >
                    {analytics.priorityDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-sm">
                            <p className="font-semibold">{payload[0].name}</p>
                            <p className="text-sm text-gray-600">
                              {payload[0].value} tasks
                            </p>
                          </div>
                        )
                      }
                      return null
                    }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                No completed tasks this week
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Smart Insights */}
      {analytics.insights.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-yellow-500" />
              Smart Insights
            </CardTitle>
            <CardDescription>Personalized productivity tips based on your data</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {analytics.insights.map((insight, index) => (
                <div key={index} className="flex gap-3 p-3 bg-muted/50 rounded-lg">
                  <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary">
                    {index + 1}
                  </div>
                  <p className="text-sm leading-relaxed">{insight}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {analytics.totalCompleted === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <TrendingUp className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-semibold mb-2">No data for this work week</h3>
            <p className="text-sm text-muted-foreground text-center max-w-md">
              Complete some tasks during the work week (Monday-Friday) to see your analytics and productivity insights.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
