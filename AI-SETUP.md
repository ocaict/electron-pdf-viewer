# AI Setup Guide

This PDF viewer includes AI features powered by either **Groq** or **Google Gemini**. You need at least one API key to use the AI features.

## Recommended: Groq (Free & Fast)

Groq offers a very generous free tier with fast inference speeds.

### Getting a Groq API Key:

1. Visit [https://console.groq.com](https://console.groq.com)
2. Sign up for a free account (you can use Google, GitHub, or email)
3. Once logged in, go to [API Keys](https://console.groq.com/keys)
4. Click "Create API Key"
5. Give it a name (e.g., "PDF Viewer")
6. Copy the API key

### Free Tier Limits:

- **14,400 requests per day**
- **30 requests per minute**
- Very fast inference (much faster than Gemini)
- Models: Llama 3.3 70B, Mixtral, Gemma, and more

### Add to .env file:

```
GROQ_API_KEY=gsk_your_actual_key_here
```

---

## Alternative: Google Gemini

If you prefer Google's Gemini API:

### Getting a Gemini API Key:

1. Visit [https://aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
2. Sign in with your Google account
3. Click "Create API Key"
4. Copy the API key

### Free Tier Limits:

- **1,500 requests per day**
- **15 requests per minute**
- Models: Gemini 2.0 Flash, Gemini Pro

### Add to .env file:

```
GEMINI_API_KEY=AIza_your_actual_key_here
```

---

## Priority

The app will use **Groq** if a valid key is found, otherwise it will fall back to **Gemini**.

You can have both keys in your `.env` file, and the app will automatically choose the best available option.

---

## Features

Once configured, you can:

- **Summarize PDFs**: Get a concise summary of the entire document
- **Ask Questions**: Ask questions about the PDF content
- **Chat**: Have a conversation about the document

---

## Troubleshooting

### "API key not configured" error

- Make sure you've added at least one API key to the `.env` file
- Ensure there are no extra spaces or quotes around the key
- Restart the application after adding the key

### "Quota exceeded" error

- You've hit the daily or per-minute limit
- Wait for the quota to reset (usually resets daily)
- Consider using Groq for higher limits

### Rate Limits

- **Groq**: 14,400/day, 30/minute
- **Gemini**: 1,500/day, 15/minute

---

## Example .env file

```env
# Groq (Recommended)
GROQ_API_KEY=gsk_abc123xyz789

# Gemini (Alternative)
GEMINI_API_KEY=AIzaSyAbc123Xyz789
```

Choose one or add both for automatic fallback!
