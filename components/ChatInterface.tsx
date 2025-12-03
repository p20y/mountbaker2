'use client'

import { useState, useRef, useEffect } from 'react'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  fileUrl?: string
  fileName?: string
  fileNames?: string[]
  imageUrl?: string // Base64 image data URL
  uploadedImages?: string[] // Base64 image data URLs for uploaded images
}

export default function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([])
  const [isUploading, setIsUploading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (files.length > 0) {
      setUploadedFiles((prev) => [...prev, ...files])
    }
  }

  const removeFile = (index: number) => {
    setUploadedFiles((prev) => prev.filter((_, i) => i !== index))
  }

  const handleUpload = async () => {
    if (uploadedFiles.length === 0) return

    setIsUploading(true)
    const uploadedFileNames: string[] = []
    const errors: string[] = []

    try {
      // Upload files one by one
      for (const file of uploadedFiles) {
        const formData = new FormData()
        formData.append('file', file)

        try {
          const response = await fetch('/api/upload', {
            method: 'POST',
            body: formData,
          })

          if (response.ok) {
            uploadedFileNames.push(file.name)
          } else {
            errors.push(file.name)
          }
        } catch (error) {
          console.error(`Upload error for ${file.name}:`, error)
          errors.push(file.name)
        }
      }

      if (uploadedFileNames.length > 0) {
        const fileList = uploadedFileNames.join(', ')
        const userMessage: Message = {
          id: Date.now().toString(),
          role: 'user',
          content: `Uploaded ${uploadedFileNames.length} file(s): ${fileList}`,
          fileNames: uploadedFileNames,
        }
        setMessages((prev) => [...prev, userMessage])
      }

      if (errors.length > 0) {
        alert(`Failed to upload: ${errors.join(', ')}`)
      }

      setUploadedFiles([])
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    } catch (error) {
      console.error('Upload error:', error)
      alert('File upload failed')
    } finally {
      setIsUploading(false)
    }
  }

  const handleSend = async () => {
    if (!input.trim() && uploadedFiles.length === 0) return

    // Prepare uploaded images for display
    const uploadedImageUrls: string[] = []
    for (const file of uploadedFiles) {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader()
        const imageUrl = await new Promise<string>((resolve) => {
          reader.onload = (e) => resolve(e.target?.result as string)
          reader.readAsDataURL(file)
        })
        uploadedImageUrls.push(imageUrl)
      }
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input || 'Generate image',
      uploadedImages: uploadedImageUrls.length > 0 ? uploadedImageUrls : undefined,
      fileNames: uploadedFiles.map(f => f.name),
    }
    setMessages((prev) => [...prev, userMessage])
    const currentInput = input
    setInput('')
    setIsLoading(true)

    try {
      // Send to API with all files (images, PDFs, etc.)
      const formData = new FormData()
      formData.append('message', currentInput || 'Generate an image')
      
      // Add all uploaded files (images, PDFs, and other supported formats)
      for (const file of uploadedFiles) {
        formData.append('files', file)
      }

      const response = await fetch('/api/generate-image', {
        method: 'POST',
        body: formData,
      })

      if (response.ok) {
        const data = await response.json()
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: data.text || (data.image ? 'Image generated successfully' : 'Response received'),
          imageUrl: data.image ? `data:image/png;base64,${data.image}` : undefined,
        }
        setMessages((prev) => [...prev, assistantMessage])
        setUploadedFiles([])
        if (fileInputRef.current) {
          fileInputRef.current.value = ''
        }
      } else {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error occurred' }))
        const errorMessage = errorData.error || 'Failed to generate image'
        
        // Show error as a message in the chat
        const errorMsg: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: `❌ Error: ${errorMessage}`,
        }
        setMessages((prev) => [...prev, errorMsg])
      }
    } catch (error: any) {
      console.error('Image generation error:', error)
      const errorMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: '❌ Error: Failed to generate image. Please try again.',
      }
      setMessages((prev) => [...prev, errorMsg])
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div
      style={{
        background: 'white',
        borderRadius: '12px',
        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
        display: 'flex',
        flexDirection: 'column',
        height: '90vh',
        maxHeight: '800px',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '20px',
          borderBottom: '1px solid #e5e7eb',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
        }}
      >
        <h1 style={{ fontSize: '24px', fontWeight: '600', marginBottom: '4px' }}>
          Gemini Multimodal Chat
        </h1>
        <p style={{ fontSize: '14px', opacity: 0.9 }}>
          Chat with Gemini - Upload images, PDFs, or generate images from text
        </p>
      </div>

      {/* Messages */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        {messages.length === 0 && (
          <div
            style={{
              textAlign: 'center',
              color: '#6b7280',
              marginTop: '40px',
            }}
          >
            <p>Upload files (images, PDFs) or describe what you want to generate</p>
          </div>
        )}
        {messages.map((message) => (
          <div
            key={message.id}
            style={{
              display: 'flex',
              justifyContent: message.role === 'user' ? 'flex-end' : 'flex-start',
            }}
          >
            <div
              style={{
                maxWidth: '70%',
                padding: '12px 16px',
                borderRadius: '12px',
                background:
                  message.role === 'user'
                    ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                    : '#f3f4f6',
                color: message.role === 'user' ? 'white' : '#1f2937',
                wordWrap: 'break-word',
              }}
            >
              {/* Show uploaded images in user messages */}
              {message.uploadedImages && message.uploadedImages.length > 0 && (
                <div
                  style={{
                    marginBottom: '8px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                  }}
                >
                  {message.uploadedImages.map((imgUrl, idx) => (
                    <img
                      key={idx}
                      src={imgUrl}
                      alt={`Uploaded ${idx + 1}`}
                      style={{
                        maxWidth: '100%',
                        maxHeight: '200px',
                        borderRadius: '8px',
                        objectFit: 'contain',
                      }}
                    />
                  ))}
                </div>
              )}
              {(message.fileName || message.fileNames) && (
                <div
                  style={{
                    marginBottom: '8px',
                    padding: '8px',
                    background: 'rgba(255, 255, 255, 0.2)',
                    borderRadius: '6px',
                    fontSize: '12px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                  }}
                >
                  {message.fileName && <div>📎 {message.fileName}</div>}
                  {message.fileNames && message.fileNames.map((name, idx) => (
                    <div key={idx}>📎 {name}</div>
                  ))}
                </div>
              )}
              {message.content && (
                <div style={{ whiteSpace: 'pre-wrap', marginBottom: message.imageUrl ? '8px' : '0' }}>
                  {message.content}
                </div>
              )}
              {/* Show generated image in assistant messages */}
              {message.imageUrl && (
                <div style={{ marginTop: '8px' }}>
                  <img
                    src={message.imageUrl}
                    alt="Generated"
                    style={{
                      maxWidth: '100%',
                      maxHeight: '400px',
                      borderRadius: '8px',
                      objectFit: 'contain',
                      border: '1px solid rgba(0, 0, 0, 0.1)',
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        ))}
        {isLoading && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-start',
            }}
          >
            <div
              style={{
                padding: '12px 16px',
                borderRadius: '12px',
                background: '#f3f4f6',
                color: '#6b7280',
              }}
            >
              Thinking...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* File Upload */}
      <div
        style={{
          padding: '12px 20px',
          borderTop: '1px solid #e5e7eb',
          background: '#f9fafb',
        }}
      >
        <div style={{ marginBottom: '8px' }}>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' }}>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,.pdf"
              onChange={handleFileSelect}
              style={{ display: 'none' }}
              id="file-upload"
            />
            <label
              htmlFor="file-upload"
              style={{
                padding: '8px 16px',
                background: '#e5e7eb',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '14px',
                border: 'none',
                display: 'inline-block',
              }}
            >
              📎 Choose Files
            </label>
            {uploadedFiles.length > 0 && (
              <button
                onClick={handleUpload}
                disabled={isUploading}
                style={{
                  padding: '8px 16px',
                  background: isUploading ? '#d1d5db' : '#10b981',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: isUploading ? 'not-allowed' : 'pointer',
                  fontSize: '14px',
                  fontWeight: '500',
                }}
              >
                {isUploading ? 'Uploading...' : `Upload ${uploadedFiles.length} file(s)`}
              </button>
            )}
          </div>
          {uploadedFiles.length > 0 && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '6px',
                marginTop: '8px',
              }}
            >
              {uploadedFiles.map((file, index) => (
                <div
                  key={index}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 10px',
                    background: '#e5e7eb',
                    borderRadius: '6px',
                    fontSize: '12px',
                  }}
                >
                  <span style={{ color: '#6b7280' }}>
                    {file.type === 'application/pdf' ? '📄' : file.type.startsWith('image/') ? '🖼️' : '📎'} {file.name}
                  </span>
                  <button
                    onClick={() => removeFile(index)}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: '#ef4444',
                      fontSize: '16px',
                      padding: '0',
                      lineHeight: '1',
                    }}
                    title="Remove file"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Input */}
        <div style={{ display: 'flex', gap: '8px' }}>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type your message or describe what you want..."
            style={{
              flex: 1,
              padding: '12px 16px',
              border: '1px solid #d1d5db',
              borderRadius: '8px',
              fontSize: '14px',
              outline: 'none',
            }}
            disabled={isLoading}
          />
          <button
            onClick={handleSend}
            disabled={isLoading || (!input.trim() && uploadedFiles.length === 0)}
            style={{
              padding: '12px 24px',
              background:
                isLoading || (!input.trim() && uploadedFiles.length === 0)
                  ? '#d1d5db'
                  : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor:
                isLoading || (!input.trim() && uploadedFiles.length === 0)
                  ? 'not-allowed'
                  : 'pointer',
              fontSize: '14px',
              fontWeight: '500',
            }}
          >
            Send
          </button>
        </div>
      </div>
    </div>
  )
}

