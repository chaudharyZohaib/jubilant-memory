# AI Text Summarizer & Smart Rewriter - Vercel Version

This is a Vercel-ready React + Vite project using Groq API through a secure serverless API route.

## Features

- Paste article, blog, news, paragraph, poetry, or study notes
- Short summary
- Detailed brief
- Bullet points
- Rewrite text
- Simple explanation
- Key points
- Poetry meaning
- Related study/web links
- Copy result
- Download TXT result
- Safe fallback if Groq API is unavailable or rate-limited

## Tech Stack

- JavaScript
- React.js
- Vite
- Vercel Serverless Function
- Groq API

## Vercel Deployment

1. Upload the full project to GitHub.
2. Import the GitHub repo in Vercel.
3. Use these settings:

Build Command:
```bash
npm run build
```

Output Directory:
```text
dist
```

4. Add environment variables in Vercel:

```text
GROQ_API_KEY = your real Groq key
GROQ_MODEL = llama-3.1-8b-instant
```

5. Deploy.

## Important

Do not put your API key inside frontend files. Keep it only inside Vercel environment variables.
