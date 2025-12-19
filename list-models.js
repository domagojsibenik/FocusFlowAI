// List available Gemini models for this API key

const API_KEY = 'AIzaSyCiB7FdCbyrnBRwStlQQeRg6zt9IcQQCRA'

async function listModels() {
  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${API_KEY}`

  try {
    const response = await fetch(url)
    const data = await response.json()

    if (response.ok) {
      console.log('✅ Available models:\n')

      if (data.models && data.models.length > 0) {
        data.models.forEach(model => {
          console.log(`📦 ${model.name}`)
          console.log(`   Display Name: ${model.displayName}`)
          console.log(`   Supported methods: ${model.supportedGenerationMethods?.join(', ') || 'N/A'}`)
          console.log('')
        })
      } else {
        console.log('⚠️  No models found. Your API key might not have access to any models.')
        console.log('\nFull response:', JSON.stringify(data, null, 2))
      }
    } else {
      console.log('❌ Error listing models:')
      console.log(JSON.stringify(data, null, 2))
    }
  } catch (error) {
    console.log('❌ Error:', error.message)
  }
}

listModels()
