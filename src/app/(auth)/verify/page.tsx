'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { createClient } from '@/lib/supabase/client'

export default function VerifyPage() {
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [email, setEmail] = useState<string | null>(null)
  const [authType, setAuthType] = useState<string | null>(null)
  const [resendCooldown, setResendCooldown] = useState(0)
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const pendingEmail = sessionStorage.getItem('pendingEmail')
    const type = sessionStorage.getItem('authType')
    if (!pendingEmail) {
      router.push('/login')
      return
    }
    setEmail(pendingEmail)
    setAuthType(type)
  }, [router])

  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000)
      return () => clearTimeout(timer)
    }
  }, [resendCooldown])

  const handleInputChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return

    const newOtp = [...otp]
    newOtp[index] = value.slice(-1)
    setOtp(newOtp)

    // Move to next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus()
    }

    // Auto-submit when all digits are entered
    if (newOtp.every((digit) => digit) && newOtp.join('').length === 6) {
      handleVerify(newOtp.join(''))
    }
  }

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus()
    }
  }

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault()
    const pastedData = e.clipboardData.getData('text').slice(0, 6)
    if (!/^\d+$/.test(pastedData)) return

    const newOtp = [...otp]
    pastedData.split('').forEach((char, index) => {
      if (index < 6) newOtp[index] = char
    })
    setOtp(newOtp)

    if (newOtp.every((digit) => digit)) {
      handleVerify(newOtp.join(''))
    }
  }

  const handleVerify = async (code: string) => {
    if (!email) return
    setIsLoading(true)
    setError(null)

    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email,
        token: code,
        type: 'email',
      })

      if (error) throw error

      // Clear session storage
      sessionStorage.removeItem('pendingEmail')
      sessionStorage.removeItem('authType')

      // Check if user needs onboarding (new signup)
      if (authType === 'signup' && data.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('onboarding_completed')
          .eq('id', data.user.id)
          .single()

        if (!profile?.onboarding_completed) {
          router.push('/onboarding')
          return
        }
      }

      router.push('/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid code. Please try again.')
      setOtp(['', '', '', '', '', ''])
      inputRefs.current[0]?.focus()
    } finally {
      setIsLoading(false)
    }
  }

  const handleResend = async () => {
    if (!email || resendCooldown > 0) return
    setIsLoading(true)
    setError(null)

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: authType === 'signup',
        },
      })

      if (error) throw error
      setResendCooldown(60)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to resend code')
    } finally {
      setIsLoading(false)
    }
  }

  if (!email) {
    return null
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
            Check your email
          </h1>
          <p className="mb-8 text-sm text-muted-foreground">
            We sent a 6-digit code to <span className="text-foreground">{email}</span>
          </p>

          {/* OTP Input */}
          <div className="mb-6 flex justify-between gap-2">
            {otp.map((digit, index) => (
              <Input
                key={index}
                ref={(el) => { inputRefs.current[index] = el }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleInputChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onPaste={handlePaste}
                className="h-14 w-12 text-center text-xl font-semibold"
                disabled={isLoading}
              />
            ))}
          </div>

          {error && (
            <p className="mb-4 text-sm text-destructive">{error}</p>
          )}

          <Button
            onClick={() => handleVerify(otp.join(''))}
            className="w-full"
            disabled={isLoading || otp.some((d) => !d)}
          >
            {isLoading ? 'Verifying...' : 'Verify'}
          </Button>

          {/* Resend */}
          <p className="mt-6 text-center text-sm text-muted-foreground">
            Didn&apos;t receive the code?{' '}
            <button
              onClick={handleResend}
              disabled={resendCooldown > 0 || isLoading}
              className="text-foreground underline hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend'}
            </button>
          </p>

          {/* Back */}
          <p className="mt-4 text-center text-sm text-muted-foreground">
            <button
              onClick={() => router.back()}
              className="text-foreground underline hover:text-primary"
            >
              Use a different email
            </button>
          </p>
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
