/**
 * Quick script to verify auth setup
 * Run with: npx tsx scripts/test-auth-setup.ts
 */

// Check environment variables
console.log('🔍 Checking Environment Variables...\n')

const requiredVars = {
  'NEXT_PUBLIC_SUPABASE_URL': process.env.NEXT_PUBLIC_SUPABASE_URL,
  'NEXT_PUBLIC_SUPABASE_ANON_KEY': process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  'SUPABASE_SERVICE_ROLE_KEY': process.env.SUPABASE_SERVICE_ROLE_KEY,
}

let allPresent = true

for (const [key, value] of Object.entries(requiredVars)) {
  if (!value) {
    console.log(`❌ ${key} - MISSING`)
    allPresent = false
  } else {
    const masked = value.substring(0, 10) + '...' + value.substring(value.length - 4)
    console.log(`✅ ${key} - ${masked}`)
  }
}

console.log('\n' + '='.repeat(50))

if (allPresent) {
  console.log('✅ All environment variables are set!')
  console.log('\n📋 Next Steps:')
  console.log('1. Make sure Google OAuth is configured in Supabase Dashboard')
  console.log('2. Run: npm run dev')
  console.log('3. Test the auth flows (see below)')
} else {
  console.log('❌ Some environment variables are missing!')
  console.log('\n📝 Add missing variables to .env.local')
}

console.log('\n' + '='.repeat(50))
