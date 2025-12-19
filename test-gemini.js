// Quick test to see which Gemini models are available with your API key

const API_KEY = 'AIzaSyCiB7FdCbyrnBRwStlQQeRg6zt9IcQQCRA'

// Test different model names
const models = [
  'gemini-1.5-flash',
  'gemini-1.5-flash-latest',
  'gemini-1.5-flash-001',
  'gemini-1.5-flash-002',
  'gemini-pro',
  'gemini-1.5-pro'
]

async function testModel(modelName) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${API_KEY}`

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [{ text: 'Say hello' }]
        }]
      })
    })

    const data = await response.json()

    if (response.ok) {
      console.log(`✅ ${modelName} - WORKS!`)
      console.log(`   Response: ${data.candidates[0]?.content?.parts[0]?.text}\n`)
      return true
    } else {
      console.log(`❌ ${modelName} - ${response.status} ${data.error?.message || 'Error'}`)
      return false
    }
  } catch (error) {
    console.log(`❌ ${modelName} - ${error.message}`)
    return false
  }
}

console.log('Testing Gemini API models...\n')

for (const model of models) {
  await testModel(model)
}
