'use client'

import { useState } from 'react'
import ChatInterface from '@/components/ChatInterface'

export default function Home() {
  return (
    <main style={{ width: '100%', maxWidth: '800px', margin: '0 auto' }}>
      <ChatInterface />
    </main>
  )
}

