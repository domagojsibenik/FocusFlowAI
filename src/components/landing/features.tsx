'use client'

import { useEffect, useRef } from 'react'
import { Card } from '@/components/ui/card'
import {
  Sparkles,
  Calendar,
  Flag,
  RefreshCw,
  LayoutGrid,
  Palette
} from 'lucide-react'

const features = [
  {
    icon: Sparkles,
    title: 'AI-Powered Scheduling',
    description: 'Intelligent algorithms analyze your tasks and automatically schedule them at optimal times based on priority and duration.',
    gradient: 'from-[#cde7ca] to-[#b2d4b6]',
    size: 'large', // Takes 2 columns on desktop
  },
  {
    icon: Calendar,
    title: 'Smart Calendar Integration',
    description: 'Seamlessly syncs with your calendar. Drag, drop, and resize tasks with real-time updates.',
    gradient: 'from-[#90b493] to-[#728370]',
    size: 'small',
  },
  {
    icon: Flag,
    title: 'Priority Management',
    description: 'Four priority levels (none, !, !!, !!!) help you focus on what matters most.',
    gradient: 'from-[#b2d4b6] to-[#90b493]',
    size: 'small',
  },
  {
    icon: RefreshCw,
    title: 'Real-time Sync',
    description: 'Changes sync instantly across all your devices. Never miss an update.',
    gradient: 'from-[#728370] to-[#90b493]',
    size: 'small',
  },
  {
    icon: LayoutGrid,
    title: 'Multiple Views',
    description: 'Switch between Inbox, Upcoming, All Tasks, and Calendar views to match your workflow.',
    gradient: 'from-[#90b493] to-[#b2d4b6]',
    size: 'small',
  },
  {
    icon: Palette,
    title: 'Visual Organization',
    description: 'Pastel colors automatically assigned to tasks make your calendar beautiful and easy to navigate.',
    gradient: 'from-[#cde7ca] to-[#728370]',
    size: 'large',
  },
]

export function Features() {
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('animate-fade-in-up')
          }
        })
      },
      { threshold: 0.1 }
    )

    const cards = sectionRef.current?.querySelectorAll('.feature-card')
    cards?.forEach((card) => observer.observe(card))

    return () => observer.disconnect()
  }, [])

  return (
    <section id="features" ref={sectionRef} className="py-24 bg-muted/30">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4">
            Everything you need to stay organized
          </h2>
          <p className="text-lg text-muted-foreground">
            Powerful features designed to help you plan less and achieve more.
          </p>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 max-w-7xl mx-auto">
          {features.map((feature, index) => {
            const Icon = feature.icon
            const isLarge = feature.size === 'large'

            return (
              <Card
                key={index}
                className={`feature-card p-6 border-border/50 hover:border-primary/30 transition-all duration-300 hover:shadow-lg hover:scale-[1.02] opacity-0 ${
                  isLarge ? 'md:col-span-2' : 'md:col-span-1'
                }`}
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="flex flex-col h-full">
                  {/* Icon with Gradient Background */}
                  <div
                    className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center mb-4`}
                  >
                    <Icon className="w-6 h-6 text-white" />
                  </div>

                  {/* Content */}
                  <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              </Card>
            )
          })}
        </div>
      </div>
    </section>
  )
}
