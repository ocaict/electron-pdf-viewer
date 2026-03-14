const { GoogleGenAI } = require("@google/genai");
const Groq = require("groq-sdk");

let genAI = null;
let groqClient = null;

// Determine which AI provider to use
function getProvider() {
  const geminiKey = process.env.GEMINI_API_KEY;
  const groqKey = process.env.GROQ_API_KEY;

  if (groqKey && groqKey !== "your_api_key_here") {
    return "groq";
  } else if (geminiKey && geminiKey !== "your_api_key_here") {
    return "gemini";
  }

  throw new Error(
    "No AI API key configured. Please add GROQ_API_KEY or GEMINI_API_KEY to .env file.",
  );
}

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your_api_key_here") {
    throw new Error("GEMINI_API_KEY not configured.");
  }
  if (!genAI) {
    genAI = new GoogleGenAI(apiKey);
  }
  return genAI;
}

function getGroqClient() {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey || apiKey === "your_api_key_here") {
    throw new Error("GROQ_API_KEY not configured.");
  }
  if (!groqClient) {
    groqClient = new Groq({ apiKey });
  }
  return groqClient;
}

function chunkText(text, maxChars = 3000) {
  const chunks = [];
  let currentChunk = "";

  const paragraphs = text.split(/\n\n+/);

  for (const paragraph of paragraphs) {
    if ((currentChunk + paragraph).length > maxChars) {
      if (currentChunk) {
        chunks.push(currentChunk.trim());
        currentChunk = "";
      }
      if (paragraph.length > maxChars) {
        const sentences = paragraph.split(/(?<=[.!?])\s+/);
        for (const sentence of sentences) {
          if ((currentChunk + sentence).length > maxChars) {
            if (currentChunk) chunks.push(currentChunk.trim());
            currentChunk = sentence;
          } else {
            currentChunk += " " + sentence;
          }
        }
      } else {
        currentChunk = paragraph;
      }
    } else {
      currentChunk += "\n\n" + paragraph;
    }
  }

  if (currentChunk.trim()) {
    chunks.push(currentChunk.trim());
  }

  return chunks;
}

async function generateWithGroq(prompt) {
  const client = getGroqClient();
  const completion = await client.chat.completions.create({
    messages: [{ role: "user", content: prompt }],
    model: "llama-3.3-70b-versatile", // Fast and capable model
    temperature: 0.7,
    max_tokens: 2048,
  });

  return completion.choices[0]?.message?.content || "";
}

async function generateWithGemini(prompt) {
  const client = getGeminiClient();
  const result = await client.models.generateContent({
    model: "gemini-2.0-flash",
    contents: [{ text: prompt }],
  });

  return result.text;
}

async function generate(prompt) {
  const provider = getProvider();

  if (provider === "groq") {
    return await generateWithGroq(prompt);
  } else {
    return await generateWithGemini(prompt);
  }
}

async function summarize(text) {
  const chunks = chunkText(text, 4000);
  let fullSummary = "";

  for (let i = 0; i < chunks.length; i++) {
    const prompt = `You are a PDF summarization assistant. Summarize the following section of a PDF document. 
Focus on key points, main ideas, and important details. Keep the summary concise but informative.

Section ${i + 1} of ${chunks.length}:

${chunks[i]}

Provide a summary of this section:`;

    const result = await generate(prompt);
    fullSummary += `\n\n--- Section ${i + 1} ---\n${result}`;
  }

  if (chunks.length > 1) {
    const finalPrompt = `Combine these section summaries into one coherent summary:

${fullSummary}

Provide a final consolidated summary:`;

    const finalResult = await generate(finalPrompt);
    return finalResult;
  }

  return fullSummary.replace(/^--- Section \d+ ---\n/, "").trim();
}

async function askQuestion(text, question) {
  const chunks = chunkText(text, 4000);
  const relevantChunks = [];

  // For simplicity, use first few chunks or all if small
  const chunksToUse = chunks.slice(0, Math.min(3, chunks.length));

  const context = chunksToUse.join("\n\n---\n\n");

  const answerPrompt = `You are a helpful PDF assistant. Using the following text from a PDF document, answer the user's question thoroughly and accurately.

Text from PDF:
${context}

User's Question: ${question}

Provide a clear, detailed answer based on the text above. If the answer isn't in the text, say so clearly.`;

  const result = await generate(answerPrompt);
  return result;
}

async function explainText(text) {
  const prompt = `Explain the following text in simple, clear terms. Break down any complex concepts and provide context if needed.

Text to explain:
${text}

Provide a clear explanation:`;

  const result = await generate(prompt);
  return result;
}

function checkApiKey() {
  try {
    getProvider();
    return true;
  } catch (e) {
    return false;
  }
}

module.exports = {
  summarize,
  askQuestion,
  explainText,
  checkApiKey,
  chunkText,
};
