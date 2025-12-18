import {
  Navbar,
  Hero,
  // Features,
  // HowItWorks,
  // Roadmap,
  // FAQ,
  // CTA,
  Footer,
} from '@/components/landing'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'planir.ai - AI-Powered Task Planning & Scheduling',
  description: 'Focus on doing. We handle the planning. Intelligent AI scheduling for your tasks with smart calendar integration, priority management, and real-time sync.',
  keywords: ['task management', 'AI scheduling', 'productivity', 'planning', 'calendar', 'time management'],
  authors: [{ name: 'planir.ai' }],
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://planir.ai',
    title: 'planir.ai - AI-Powered Task Planning',
    description: 'Focus on doing. We handle the planning. Intelligent AI scheduling for your tasks.',
    siteName: 'planir.ai',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'planir.ai - AI-Powered Task Planning',
    description: 'Focus on doing. We handle the planning.',
  },
}

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main>
        <Hero />
        {/* <Features /> */}
        {/* <HowItWorks /> */}
        {/* <Roadmap /> */}
        {/* <FAQ /> */}
        {/* <CTA /> */}
      </main>
      <Footer />
    </div>
  )
}
