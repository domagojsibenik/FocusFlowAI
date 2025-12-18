'use client'

import { useEffect, useRef } from 'react'
import { Card } from '@/components/ui/card'
import { ClipboardList, Sparkles, Calendar } from 'lucide-react'

const steps = [
  {
    number: '01',
    icon: ClipboardList,
    title: 'Add Your Tasks',
    description: 'Quickly capture all your tasks in the inbox. Add titles, descriptions, priorities, and estimated durations.',
    color: 'text-[#90b493]',
  },
  {
    number: '02',
    icon: Sparkles,
    title: 'AI Schedules Automatically',
    description: 'Our intelligent algorithm analyzes your tasks and finds the optimal time slots based on priority and availability.',
    color: 'text-[#728370]',
  },
  {
    number: '03',
    icon: Calendar,
    title: 'Execute Your Plan',
    description: 'View your organized calendar and focus on execution. Drag and drop to adjust as needed, with real-time sync.',
    color: 'text-[#90b493]',
  },
]

export function HowItWorks() {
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

    const cards = sectionRef.current?.querySelectorAll('.step-card')
    cards?.forEach((card) => observer.observe(card))

    return () => observer.disconnect()
  }, [])

  return (
    <section id="how-it-works" ref={sectionRef} className="py-24">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4">
            How it works
          </h2>
          <p className="text-lg text-muted-foreground">
            Three simple steps to transform your productivity
          </p>
        </div>

        {/* Steps Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {steps.map((step, index) => {
            const Icon = step.icon

            return (
              <div key={index} className="step-card opacity-0" style={{ animationDelay: `${index * 150}ms` }}>
                <Card className="relative p-8 border-border/50 hover:border-primary/30 transition-all duration-300 hover:shadow-lg h-full">
                  {/* Step Number */}
                  <div className="absolute top-6 right-6 text-6xl font-bold text-muted/20">
                    {step.number}
                  </div>

                  {/* Icon */}
                  <div className="relative z-10 mb-6">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#cde7ca] to-[#90b493] flex items-center justify-center">
                      <Icon className="w-8 h-8 text-white" />
                    </div>
                  </div>

                  {/* Content */}
                  <h3 className={`text-2xl font-semibold mb-3 ${step.color}`}>
                    {step.title}
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">
                    {step.description}
                  </p>

                  {/* Connector Line (hidden on mobile, shown on desktop between cards) */}
                  {index < steps.length - 1 && (
                    <div className="hidden md:block absolute top-1/2 -right-4 w-8 h-0.5 bg-gradient-to-r from-border to-transparent" />
                  )}
                </Card>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
