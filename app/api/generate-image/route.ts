import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const message = formData.get('message') as string
    const files = formData.getAll('files') as File[]

    if (!message) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      )
    }

    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY is not configured' },
        { status: 500 }
      )
    }

    // Prepare request body for REST API
    const parts: any[] = []
    
    // Add uploaded files (images, PDFs, and other supported formats)
    for (const file of files) {
      if (file) {
        const arrayBuffer = await file.arrayBuffer()
        const buffer = Buffer.from(arrayBuffer)
        const base64Data = buffer.toString('base64')
        
        // Determine MIME type
        let mimeType = file.type
        
        // Handle PDFs specifically
        if (file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf') {
          mimeType = 'application/pdf'
        }
        // Handle images
        else if (file.type.startsWith('image/')) {
          mimeType = file.type
        }
        // Default to file type or application/octet-stream
        else if (!mimeType) {
          mimeType = 'application/octet-stream'
        }

        parts.push({
          inlineData: {
            data: base64Data,
            mimeType: mimeType,
          },
        })
      }
    }
    
    // Add text prompt
    parts.push({ text: message })

    // Always use gemini-3-pro-image-preview as primary model
    // Fallback to other models only if it fails
    const hasPDFs = files.some(f => 
      f.name.toLowerCase().endsWith('.pdf') || f.type === 'application/pdf'
    )
    
    // Generate response using REST API directly
    let response
    let modelUsed = 'gemini-3-pro-image-preview'
    let imageData: string | null = null
    let textResponse: string | null = null
    let lastError: string | null = null
    
    // Always try gemini-3-pro-image-preview first, with fallbacks
    // Using only valid image generation model names
    const models = [
      'gemini-3-pro-image-preview',
      'gemini-3-pro-preview'
    ]
    
    for (const model of models) {
      try {
        console.log(`Attempting image generation with ${model}`)
        
        const apiResponse = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              contents: [{
                parts: parts,
              }],
              generationConfig: {
                temperature: 0.3,
              },
            }),
          }
        )

        if (!apiResponse.ok) {
          const errorData = await apiResponse.json().catch(() => ({}))
          const errorMessage = errorData.error?.message || errorData.error?.code || `HTTP ${apiResponse.status}`
          lastError = errorMessage
          
          console.error(`${model} failed:`, {
            status: apiResponse.status,
            error: errorData.error,
            message: errorMessage
          })
          
          // Handle different error cases
          if (apiResponse.status === 503 || errorData.error?.status === 'UNAVAILABLE' || errorMessage.includes('overloaded')) {
            console.log(`${model} unavailable or overloaded, trying next model`)
            // Continue to next model if available
            if (model !== models[models.length - 1]) {
              continue
            }
            // If it's the last model and it's overloaded, throw a user-friendly error
            throw new Error('The model is currently overloaded. Please try again in a few moments.')
          } else if (apiResponse.status === 404 || errorMessage.includes('not found') || errorMessage.includes('not supported')) {
            // Model not found or not supported, try next model
            console.log(`${model} not found or not supported, trying next model`)
            if (model !== models[models.length - 1]) {
              continue
            }
            throw new Error(errorMessage || `Model not found or not supported`)
          }
          
          // For other errors, throw if it's the last model, otherwise continue
          if (model === models[models.length - 1]) {
            throw new Error(errorMessage || `API returned ${apiResponse.status}`)
          }
          console.log(`${model} failed with error: ${errorMessage}, trying next model`)
          continue
        }

        response = await apiResponse.json()
        modelUsed = model
        console.log(`Successfully got response from ${model}`)
        break
      } catch (error: any) {
        console.error(`Error with ${model}:`, error.message || error)
        lastError = error.message || String(error)
        if (model === models[models.length - 1]) {
          // Last model failed - throw with detailed error
          throw new Error(lastError || 'Model request failed')
        }
        // Try next model
        continue
      }
    }

    if (!response) {
      throw new Error(lastError || 'All models failed. Please check your API key and try again.')
    }

    // Extract the generated image from the response
    try {
      // Check response structure
      if (!response || !response.candidates || !response.candidates[0]) {
        console.error('Invalid response structure:', response)
        throw new Error('Invalid response from API')
      }

      const candidate = response.candidates[0]
      
      // Check for finish reason that might indicate an issue
      if (candidate.finishReason && candidate.finishReason !== 'STOP') {
        console.warn('Finish reason:', candidate.finishReason)
      }

      if (candidate.content && candidate.content.parts) {
        let thinkingText: string[] = []
        
        for (const part of candidate.content.parts) {
          // Check for thinking process (thought parts)
          if ((part as any).thought || (part as any).thoughtMetadata) {
            if (part.text !== undefined && part.text !== null) {
              thinkingText.push(String(part.text))
            }
            continue // Skip thinking parts for now, we'll include them separately
          }
          
          // Check for text response (non-thinking)
          if (part.text !== undefined && part.text !== null) {
            textResponse = String(part.text)
          }
          
          // Check for image data in various possible formats
          if (part.inlineData) {
            if (part.inlineData.data) {
              imageData = String(part.inlineData.data)
            }
          } else if ((part as any).inline_data) {
            if ((part as any).inline_data.data) {
              imageData = String((part as any).inline_data.data)
            }
          } else if ((part as any).image) {
            imageData = String((part as any).image)
          }
        }
        
        // Combine thinking text if available
        if (thinkingText.length > 0) {
          const thinking = thinkingText.join('\n')
          // Prepend thinking to text response or include separately
          if (textResponse) {
            textResponse = `[Thinking Process]\n${thinking}\n\n[Response]\n${textResponse}`
          } else {
            textResponse = `[Thinking Process]\n${thinking}`
          }
        }
      } else {
        console.error('No content or parts in response:', candidate)
      }

      // If we have text but no image, log it for debugging
      if (textResponse && !imageData) {
        console.warn('Got text response but no image:', textResponse)
      }

    } catch (parseError: any) {
      console.error('Error parsing response:', parseError)
      console.error('Response object:', JSON.stringify(response, null, 2))
      throw new Error(`Failed to parse response: ${parseError.message}`)
    }

    // Accept both text and image responses as valid
    // The model can return text-only responses for various reasons (PDFs, questions, etc.)
    
    // If we have an image, return it (with optional text)
    if (imageData) {
      return NextResponse.json({
        image: imageData, // base64 encoded image
        text: textResponse || 'Image generated successfully',
        model: modelUsed,
      })
    }
    
    // If we have text but no image, that's also valid (for PDFs, questions, etc.)
    if (textResponse) {
      return NextResponse.json({
        text: textResponse,
        model: modelUsed,
      })
    }
    
    // Only error if we have neither image nor text
    const errorDetails = {
      hasCandidates: !!response.candidates,
      candidateCount: response.candidates?.length || 0,
      hasContent: !!(response.candidates?.[0]?.content),
      hasParts: !!(response.candidates?.[0]?.content?.parts),
      partsCount: response.candidates?.[0]?.content?.parts?.length || 0,
      finishReason: response.candidates?.[0]?.finishReason
    }
    
    console.error('No response data found. Details:', errorDetails)
    
    return NextResponse.json(
      { 
        error: 'No response generated. Please try again.',
        details: errorDetails
      },
      { status: 500 }
    )
  } catch (error: any) {
    console.error('Image generation error:', error)
    
    // Handle specific error cases
    let errorMessage = 'Failed to generate image'
    let statusCode = 500
    
    if (error.code === 503 || error.status === 'UNAVAILABLE') {
      errorMessage = 'The model is currently overloaded. Please try again in a few moments.'
      statusCode = 503
    } else if (error.message) {
      errorMessage = error.message
    } else if (error.error?.message) {
      errorMessage = error.error.message
    }
    
    return NextResponse.json(
      { error: errorMessage },
      { status: statusCode }
    )
  }
}

