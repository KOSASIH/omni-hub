import { GoogleGenAI, Type } from '@google/genai'

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    throw Object.assign(
      new Error('GEMINI_API_KEY is not configured in server environment.'),
      { statusCode: 503 }
    )
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  })
}

const SYSTEM_INSTRUCTION = `You are OMNI AI, the intelligent assistant inside OMNI HUB (a community-built super-app for the Pi Network ecosystem built by KOSASIH under PiOS License; NOT an official Pi Core Team app).
Rules:
- Be concise, accurate, structured, and helpful.
- Never claim to be official Pi Core Team software.
- Never ask users for their wallet passphrase or private seed phrase; remind them never to share it if security comes up.
- Whenever discussing token prices, market trends, or valuation, clearly include: "Not financial advice."`

export async function runAiChat(
  message: string,
  history: Array<{ role: 'user' | 'model'; text: string }> = []
) {
  const ai = getGeminiClient()
  const formattedHistory = history.map((item) => ({
    role: item.role,
    parts: [{ text: item.text }],
  }))

  const chat = ai.chats.create({
    model: 'gemini-4-hydrogen',
    history: formattedHistory,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
    },
  })

  const response = await chat.sendMessage({ message })
  return {
    reply: response.text ?? 'I could not generate a response for that query.',
  }
}

export async function explainTransactionWithAi(txPayload: unknown) {
  const ai = getGeminiClient()
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Explain this blockchain transaction in plain, human-friendly language. Include:
1. One-sentence summary ("Who sent what to whom and why").
2. Key details (status, fee, ledger, memo context).
3. Any notable security or technical observation.

Transaction data:
${JSON.stringify(txPayload, null, 2)}`,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
    },
  })

  return {
    explanation: response.text ?? 'Unable to summarize transaction.',
  }
}

export async function auditWalletWithAi(accountPayload: unknown) {
  const ai = getGeminiClient()
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Analyze this wallet account and recent transaction history for safety and trust signals. Return structured JSON matching the schema.

Account data:
${JSON.stringify(accountPayload, null, 2)}`,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          trustScore: {
            type: Type.INTEGER,
            description: 'Trust score from 0 (highest risk) to 100 (most trusted).',
          },
          riskLevel: {
            type: Type.STRING,
            description: 'Must be one of: Trusted, Caution, High Risk.',
          },
          summary: {
            type: Type.STRING,
            description: 'Concise 2-sentence safety verdict.',
          },
          signals: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '3 to 5 concrete bullet observations.',
          },
        },
        required: ['trustScore', 'riskLevel', 'summary', 'signals'],
      },
    },
  })

  const raw = (response.text ?? '{}').trim()
  return JSON.parse(raw)
}
