# AI Chat App

A simple Next.js application with chat and file upload functionality, ready to deploy on Vercel.

## Features

- 💬 AI chat interface
- 📎 File upload functionality
- 🎨 Modern, clean UI
- ⚡ Built with Next.js 14
- 🚀 Ready for Vercel deployment

## Getting Started

### Install Dependencies

```bash
npm install
```

### Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Deployment to Vercel

1. Push your code to a Git repository (GitHub, GitLab, or Bitbucket)
2. Import your repository in [Vercel](https://vercel.com)
3. Vercel will automatically detect Next.js and configure the build settings
4. Click "Deploy"

That's it! Your app will be live.

## Customization

### Adding Real AI Integration

To integrate with a real AI service (like OpenAI, Anthropic, etc.):

1. Add your API key to environment variables in Vercel
2. Update `app/api/chat/route.ts` to make requests to your AI provider
3. Example with OpenAI:

```typescript
const response = await fetch('https://api.openai.com/v1/chat/completions', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    model: 'gpt-3.5-turbo',
    messages: [...history, { role: 'user', content: message }],
  }),
})
```

### Adding Real File Storage

To add real file storage:

1. Set up a storage service (Vercel Blob, AWS S3, Cloudinary, etc.)
2. Update `app/api/upload/route.ts` to upload files to your storage service
3. Return the actual file URL

## Project Structure

```
├── app/
│   ├── api/
│   │   ├── chat/
│   │   │   └── route.ts      # Chat API endpoint
│   │   └── upload/
│   │       └── route.ts       # File upload API endpoint
│   ├── layout.tsx             # Root layout
│   ├── page.tsx               # Main page
│   └── globals.css            # Global styles
├── components/
│   └── ChatInterface.tsx      # Main chat component
├── package.json
└── next.config.js
```

## License

MIT

