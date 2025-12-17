import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import Image from 'next/image'
import { Button } from '@/components/ui/button'

export default async function Home() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) {
    redirect('/dashboard')
  }

  return (
    <div className="dark flex min-h-screen flex-col items-center justify-center bg-background px-4">
      <div className="text-center">
        <Image
          src="/logo.png"
          alt="planir.ai"
          width={80}
          height={80}
          className="mx-auto mb-6"
        />
        <Image
          src="/logo_text.png"
          alt="planir.ai"
          width={180}
          height={50}
          className="mx-auto mb-4"
        />
        <p className="mb-8 text-lg text-muted-foreground">
          Focus on doing. We handle the planning.
        </p>
        <div className="flex flex-col gap-4 sm:flex-row sm:justify-center">
          <Button asChild size="lg">
            <Link href="/signup">Get Started</Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="border-zinc-300 text-zinc-500 hover:text-zinc-700 hover:border-zinc-400">
            <Link href="/login">Sign In</Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
