'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

/**
 * Request OTP for login with strict identity separation
 * Prevents users from mixing Google and Email auth methods
 */
export async function requestLoginOtp(email: string) {
  try {
    // Step 1: Use admin client to check if user exists and their auth method
    const supabaseAdmin = createAdminClient()

    // Use listUsers to find user by email (admin API)
    const { data: { users }, error: userError } = await supabaseAdmin.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    })

    // Find user with matching email
    const userData = users?.find(u => u.email?.toLowerCase() === email.toLowerCase())

    // Step 2: If user exists, check their auth provider
    if (userData && !userError) {
      // Check if user signed up with Google
      const isGoogleUser = userData.app_metadata?.provider === 'google' ||
        userData.identities?.some((identity) => identity.provider === 'google')

      if (isGoogleUser) {
        return {
          error: 'This email is linked to Google Login. Please use "Continue with Google" instead.',
        }
      }
    }

    // Step 3: User is either new or existing email user - proceed with OTP
    const supabase = await createClient()
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: false, // Login only - no new signups
      },
    })

    if (error) {
      // Handle specific error for non-existent users
      if (error.message.includes('User not found') || error.message.includes('No user')) {
        return {
          error: 'No account found with this email. Please sign up first.',
        }
      }
      return { error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error('Login OTP error:', error)
    return {
      error: error instanceof Error ? error.message : 'Failed to send login code',
    }
  }
}

/**
 * Request OTP for signup with strict identity separation
 * Prevents duplicate signups and auth method mixing
 */
export async function requestSignupOtp(email: string) {
  try {
    // Step 1: Use admin client to check if user already exists
    const supabaseAdmin = createAdminClient()

    // Use listUsers to find user by email (admin API)
    const { data: { users }, error: userError } = await supabaseAdmin.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    })

    // Find user with matching email
    const userData = users?.find(u => u.email?.toLowerCase() === email.toLowerCase())

    // Step 2: If user exists (with any method), block signup
    if (userData && !userError) {
      // Check auth method
      const isGoogleUser = userData.app_metadata?.provider === 'google' ||
        userData.identities?.some((identity) => identity.provider === 'google')

      if (isGoogleUser) {
        return {
          error: 'An account with this email already exists via Google Login. Please log in with Google.',
        }
      } else {
        return {
          error: 'An account with this email already exists. Please log in instead.',
        }
      }
    }

    // Step 3: User doesn't exist - allow signup
    const supabase = await createClient()
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true, // Allow new user creation
      },
    })

    if (error) {
      return { error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error('Signup OTP error:', error)
    return {
      error: error instanceof Error ? error.message : 'Failed to send signup code',
    }
  }
}

/**
 * Verify OTP code
 */
export async function verifyOtp(email: string, token: string) {
  try {
    const supabase = await createClient()
    const { error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: 'email',
    })

    if (error) {
      return { error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error('Verify OTP error:', error)
    return {
      error: error instanceof Error ? error.message : 'Failed to verify code',
    }
  }
}
