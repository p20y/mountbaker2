import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      )
    }

    // For demo purposes, we'll just return file info
    // In a real app, you would upload to a storage service like:
    // - Vercel Blob Storage
    // - AWS S3
    // - Cloudinary
    // - etc.

    const fileInfo = {
      name: file.name,
      size: file.size,
      type: file.type,
    }

    // In a production app, you would:
    // 1. Upload the file to storage
    // 2. Get the URL
    // 3. Return the URL
    // For now, we'll return a placeholder URL
    const url = `/uploads/${Date.now()}-${file.name}`

    return NextResponse.json({
      url,
      ...fileInfo,
      message: 'File uploaded successfully (demo mode)',
    })
  } catch (error) {
    console.error('Upload API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

