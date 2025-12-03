import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const { message, history } = await request.json()

    if (!message) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      )
    }

    // Simple echo response for demo purposes
    // In a real app, you would integrate with an AI API like OpenAI, Anthropic, etc.
    const response = `I received your message: "${message}". This is a simple demo response. To integrate with a real AI service, you would add your API key and make a request to the AI provider's API.`

    return NextResponse.json({ response })
  } catch (error) {
    console.error('Chat API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

