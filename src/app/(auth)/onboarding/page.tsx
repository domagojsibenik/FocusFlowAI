'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createClient } from '@/lib/supabase/client'

export default function OnboardingPage() {
  const [fullName, setFullName] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    // Check if user is authenticated
    const checkAuth = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
      }
    }
    checkAuth()
  }, [router, supabase.auth])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: fullName,
          onboarding_completed: true,
        })
        .eq('id', user.id)

      if (error) throw error

      router.push('/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen">
      {/* Left side - Form */}
      <div className="flex w-full flex-col justify-center px-8 lg:w-1/2 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          {/* Logo */}
          <div className="mb-8">
            <Image
              src="/logo.png"
              alt="planir.ai"
              width={48}
              height={48}
              className="mb-6"
            />
          </div>

          {/* Heading */}
          <h1 className="mb-2 text-2xl font-semibold text-foreground">
            Welcome to planir.ai
          </h1>
          <p className="mb-8 text-sm text-muted-foreground">
            Let&apos;s set up your account. Tell us a bit about yourself.
          </p>

          {/* Form */}
          <form onSubmit={handleSubmit}>
            <div className="mb-6">
              <Label htmlFor="fullName" className="mb-2 block text-sm">
                Full Name
              </Label>
              <Input
                id="fullName"
                type="text"
                placeholder="Enter your name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>

            {error && (
              <p className="mb-4 text-sm text-destructive">{error}</p>
            )}

            <Button
              type="submit"
              className="w-full"
              disabled={isLoading || !fullName.trim()}
            >
              {isLoading ? 'Setting up...' : 'Get Started'}
            </Button>
          </form>
        </div>
      </div>

      {/* Right side - Showcase (hidden on mobile) */}
      <div className="hidden lg:flex lg:w-1/2 lg:items-center lg:justify-center lg:bg-gradient-to-br lg:from-[#90b493]/20 lg:to-[#4b514a]/40">
        <div className="text-center">
          <Image
            src="/logo_text.png"
            alt="planir.ai"
            width={200}
            height={60}
            className="mx-auto mb-4 opacity-80"
          />
          <p className="text-lg text-muted-foreground">
            Focus on doing. We handle the planning.
          </p>
        </div>
      </div>
    </div>
  )
}
