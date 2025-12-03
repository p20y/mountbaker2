# Gemini Image Generator

A simple Next.js application that uses Google Gemini 3 Pro Image Preview (gemini-3-pro-image-preview) to generate images from text prompts and uploaded images. Ready to deploy on Vercel.

## Features

- 🎨 **Image Generation** - Generate images from text descriptions using Gemini 3 Pro Image Preview
- 📎 **File Upload** - Upload multiple images to use as input for image editing
- 🖼️ **Image Display** - View uploaded and generated images in the chat interface
- 💬 **Conversational Interface** - Simple chat UI for image generation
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

### Environment Variables

Create a `.env.local` file in the root directory:

```bash
GEMINI_API_KEY=your_api_key_here
```

Get your API key from [Google AI Studio](https://ai.google.dev/).

## Deployment to Vercel

1. Push your code to a Git repository (GitHub, GitLab, or Bitbucket)
2. Import your repository in [Vercel](https://vercel.com)
3. Add your `GEMINI_API_KEY` as an environment variable in Vercel project settings
4. Vercel will automatically detect Next.js and configure the build settings
5. Click "Deploy"

That's it! Your app will be live.

## How It Works

The app uses Google Gemini 3 Pro Image Preview (Nano Banana Pro) model for image generation:

1. **Text-to-Image**: Enter a text description and generate an image
2. **Image Editing**: Upload an image and provide text instructions to edit it
3. **Multi-Image Input**: Upload multiple images to compose new scenes

The generated images are displayed directly in the chat interface.

## API Reference

The app uses the [Gemini API for image generation](https://ai.google.dev/gemini-api/docs/image-generation). The implementation uses the `gemini-3-pro-image-preview` model.

## Project Structure

```
├── app/
│   ├── api/
│   │   ├── chat/
│   │   │   └── route.ts           # Chat API endpoint (legacy)
│   │   ├── generate-image/
│   │   │   └── route.ts           # Image generation API endpoint
│   │   └── upload/
│   │       └── route.ts           # File upload API endpoint
│   ├── layout.tsx                 # Root layout
│   ├── page.tsx                   # Main page
│   └── globals.css                # Global styles
├── components/
│   └── ChatInterface.tsx          # Main chat component with image display
├── package.json
└── next.config.js
```

## License

MIT

