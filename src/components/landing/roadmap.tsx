'use client'

import { useEffect, useRef } from 'react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Loader2, Clock, Rocket } from 'lucide-react'

const roadmapItems = [
  {
    status: 'In Progress',
    icon: Loader2,
    color: 'text-[#90b493]',
    bgColor: 'bg-[#90b493]/10',
    borderColor: 'border-[#90b493]/30',
    features: [
      'Enhanced label system with custom tags',
      'Advanced search and filtering',
      'Task dependencies and blocking',
    ],
  },
  {
    status: 'Next Up',
    icon: Clock,
    color: 'text-[#728370]',
    bgColor: 'bg-[#728370]/10',
    borderColor: 'border-[#728370]/30',
    features: [
      'Analytics dashboard with productivity insights',
      'Recurring tasks and templates',
      'Subtasks and hierarchical organization',
    ],
  },
  {
    status: 'Future',
    icon: Rocket,
    color: 'text-[#b2d4b6]',
    bgColor: 'bg-[#b2d4b6]/10',
    borderColor: 'border-[#b2d4b6]/30',
    features: [
      'Team collaboration and shared workspaces',
      'Third-party integrations (Slack, Notion, etc.)',
      'Native mobile apps for iOS and Android',
    ],
  },
]

export function Roadmap() {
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

    const cards = sectionRef.current?.querySelectorAll('.roadmap-card')
    cards?.forEach((card) => observer.observe(card))

    return () => observer.disconnect()
  }, [])

  return (
    <section id="roadmap" ref={sectionRef} className="py-24 bg-muted/30">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4">
            Product roadmap
          </h2>
          <p className="text-lg text-muted-foreground">
            We're constantly improving. Here's what we're working on next.
          </p>
        </div>

        {/* Roadmap Timeline */}
        <div className="max-w-5xl mx-auto">
          <div className="relative">
            {/* Vertical Timeline Line (Desktop) */}
            <div className="hidden md:block absolute left-1/2 top-0 bottom-0 w-0.5 bg-gradient-to-b from-[#90b493] via-[#728370] to-[#b2d4b6]" />

            {/* Roadmap Items */}
            <div className="space-y-12">
              {roadmapItems.map((item, index) => {
                const Icon = item.icon
                const isLeft = index % 2 === 0

                return (
                  <div
                    key={index}
                    className={`roadmap-card opacity-0 relative ${
                      isLeft ? 'md:pr-1/2' : 'md:pl-1/2 md:ml-auto'
                    }`}
                    style={{ animationDelay: `${index * 150}ms` }}
                  >
                    {/* Timeline Dot (Desktop) */}
                    <div className="hidden md:flex absolute left-1/2 top-8 -ml-4 w-8 h-8 rounded-full bg-background border-2 border-current items-center justify-center z-10">
                      <Icon className={`w-4 h-4 ${item.color} ${item.status === 'In Progress' ? 'animate-spin' : ''}`} />
                    </div>

                    {/* Card */}
                    <Card
                      className={`p-6 border-2 ${item.borderColor} ${
                        isLeft ? 'md:mr-8' : 'md:ml-8'
                      }`}
                    >
                      {/* Status Badge */}
                      <div className="flex items-center gap-3 mb-4">
                        <div className="md:hidden">
                          <Icon className={`w-5 h-5 ${item.color} ${item.status === 'In Progress' ? 'animate-spin' : ''}`} />
                        </div>
                        <Badge
                          variant="secondary"
                          className={`${item.bgColor} ${item.color} border-0`}
                        >
                          {item.status}
                        </Badge>
                      </div>

                      {/* Features List */}
                      <ul className="space-y-3">
                        {item.features.map((feature, featureIndex) => (
                          <li key={featureIndex} className="flex items-start gap-3">
                            <div className={`mt-1.5 w-1.5 h-1.5 rounded-full ${item.color.replace('text-', 'bg-')}`} />
                            <span className="text-sm leading-relaxed">{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </Card>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Bottom Note */}
        <div className="text-center mt-12">
          <p className="text-sm text-muted-foreground">
            Have a feature request?{' '}
            <a href="mailto:feedback@planir.ai" className="text-primary hover:underline">
              Let us know
            </a>
          </p>
        </div>
      </div>
    </section>
  )
}
