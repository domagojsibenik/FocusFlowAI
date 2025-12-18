'use client'

import { useEffect, useRef } from 'react'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'

const faqs = [
  {
    question: 'How does AI scheduling work?',
    answer: 'Our AI analyzes your tasks based on priority levels, estimated duration, and available time slots. It automatically schedules tasks in optimal time blocks, ensuring high-priority items are completed first while maintaining a balanced workload throughout your day.',
  },
  {
    question: 'Is my data secure?',
    answer: 'Yes. We use Supabase with Row Level Security (RLS) enabled, ensuring users can only access their own data. All data is encrypted in transit and at rest. We never share your information with third parties.',
  },
  {
    question: 'Can I integrate with my existing calendar?',
    answer: 'Currently, planir.ai has its own built-in calendar with drag-and-drop functionality and real-time sync. Calendar integration with Google Calendar, Outlook, and Apple Calendar is on our roadmap for future releases.',
  },
  {
    question: 'What are the priority levels?',
    answer: 'We offer four priority levels: None (no marker), ! (low priority), !! (medium priority), and !!! (high priority). The AI scheduler prioritizes high-priority tasks when creating your schedule.',
  },
  {
    question: 'Is there a free plan?',
    answer: 'Yes! We offer a free forever plan with all core features including AI scheduling, calendar view, task management, and real-time sync. No credit card required to get started.',
  },
  {
    question: 'Can I use planir.ai on mobile?',
    answer: 'The web app is fully responsive and works on mobile browsers. Native iOS and Android apps are planned for future releases and are on our product roadmap.',
  },
  {
    question: 'How do I reschedule tasks?',
    answer: 'Simply drag and drop tasks in the calendar view to reschedule them. You can also resize tasks to adjust their duration. All changes sync in real-time across your devices.',
  },
  {
    question: 'What happens if I don\'t complete a task?',
    answer: 'Incomplete tasks remain in your system and can be rescheduled. The AI will consider them in future scheduling runs, giving priority to overdue high-priority tasks.',
  },
]

export function FAQ() {
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('animate-fade-in-up')
        }
      },
      { threshold: 0.1 }
    )

    if (sectionRef.current) {
      observer.observe(sectionRef.current)
    }

    return () => observer.disconnect()
  }, [])

  return (
    <section id="faq" ref={sectionRef} className="py-24 opacity-0">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4">
            Frequently asked questions
          </h2>
          <p className="text-lg text-muted-foreground">
            Everything you need to know about planir.ai
          </p>
        </div>

        {/* FAQ Accordion */}
        <div className="max-w-3xl mx-auto">
          <Accordion type="single" collapsible className="w-full space-y-4">
            {faqs.map((faq, index) => (
              <AccordionItem
                key={index}
                value={`item-${index}`}
                className="border border-border/50 rounded-lg px-6 data-[state=open]:border-primary/30 transition-colors"
              >
                <AccordionTrigger className="text-left hover:no-underline py-4">
                  <span className="font-semibold">{faq.question}</span>
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground pb-4">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>

        {/* Additional Help */}
        <div className="text-center mt-12">
          <p className="text-muted-foreground">
            Still have questions?{' '}
            <a href="mailto:support@planir.ai" className="text-primary hover:underline font-medium">
              Contact support
            </a>
          </p>
        </div>
      </div>
    </section>
  )
}
