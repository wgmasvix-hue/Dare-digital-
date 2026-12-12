import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI } from '@google/genai';

type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string };

function toChatMessages(input: unknown, systemInstruction: string): ChatMessage[] {
  const messages: ChatMessage[] = [{ role: 'system', content: systemInstruction }];
  if (Array.isArray(input)) {
    for (const item of input) {
      if (typeof item === 'string') {
        messages.push({ role: 'user', content: item });
        continue;
      }
      const entry = item as { role?: string; parts?: unknown; text?: string };
      const role = entry.role === 'model' || entry.role === 'assistant' ? 'assistant' : 'user';
      const parts = Array.isArray(entry.parts)
        ? entry.parts.map((part) => typeof part === 'string' ? part : (part as { text?: string })?.text || '').join('\n')
        : typeof entry.parts === 'string' ? entry.parts : entry.text || JSON.stringify(entry);
      messages.push({ role, content: parts });
    }
  } else if (typeof input === 'string') {
    messages.push({ role: 'user', content: input });
  } else if (input != null) {
    messages.push({ role: 'user', content: JSON.stringify(input) });
  }
  return messages;
}

async function runDeepSeek(messages: ChatMessage[], jsonMode: boolean, temperature: number): Promise<string> {
  const key = process.env.DEEPSEEK_API_KEY;
  if (!key) throw new Error('DEEPSEEK_API_KEY is not configured');
  const response = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages,
      temperature,
      ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
    }),
  });
  const payload = await response.json() as { choices?: Array<{ message?: { content?: string } }>; error?: { message?: string } };
  if (!response.ok) throw new Error(payload.error?.message || `DeepSeek returned HTTP ${response.status}`);
  const answer = payload.choices?.[0]?.message?.content;
  if (!answer) throw new Error('DeepSeek returned an empty response');
  return answer;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const functionName = Array.isArray(req.query.functionName) ? req.query.functionName[0] : req.query.functionName;
  if (!['dara-ai', 'ai-chat', 'gemini', 'search-books'].includes(String(functionName))) {
    return res.status(404).json({ error: 'Unknown AI endpoint' });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
  const rawMessage = body.message ?? body.contents;
  if (rawMessage == null || rawMessage === '') {
    return res.status(400).json({ error: 'A message is required' });
  }

  const jsonMode = body.responseMimeType === 'application/json' || body.config?.responseMimeType === 'application/json' || functionName === 'search-books';
  const systemInstruction = functionName === 'search-books'
    ? 'You are DARA, an academic librarian. Extract keywords, faculty, and level. Return JSON: {"keywords":[],"faculty":"All","level":"All"}. Faculties: STEM, Agriculture, Health, Business, Education, Engineering, Law, Humanities, AI & Future Tech. Levels: Certificate, Diploma, HND, Degree, Masters, PhD.'
    : String(body.context || body.config?.systemInstruction || 'You are DARA, the Digital Academic Research Assistant for Zimbabwe. Be accurate, explain concepts clearly, support academic integrity, cite uncertainty, and use relevant Zimbabwean examples.');

  const messages = toChatMessages(rawMessage, systemInstruction);
  const temperature = typeof body.temperature === 'number' ? Math.max(0, Math.min(2, body.temperature)) : 0.7;
  const provider = body.provider || 'auto';

  try {
    let reply = '';
    if (provider === 'deepseek' || provider === 'auto') {
      try {
        reply = await runDeepSeek(messages, jsonMode, temperature);
      } catch (error) {
        if (provider === 'deepseek' || !process.env.GEMINI_API_KEY) throw error;
        console.warn('DARE AI: DeepSeek unavailable; trying Gemini.', error);
      }
    }

    if (!reply && (provider === 'gemini' || provider === 'auto' || !process.env.DEEPSEEK_API_KEY)) {
      const key = process.env.GEMINI_API_KEY;
      if (!key) throw new Error('No AI provider is configured. Add DEEPSEEK_API_KEY or GEMINI_API_KEY to Vercel server environment variables.');
      const ai = new GoogleGenAI({ apiKey: key });
      const prompt = typeof rawMessage === 'string' ? rawMessage : JSON.stringify(rawMessage);
      const response = await ai.models.generateContent({
        model: body.model || 'gemini-2.5-flash',
        contents: prompt,
        config: {
          systemInstruction,
          ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
          temperature,
        },
      });
      reply = response.text || '';
    }

    if (!reply.trim()) throw new Error('The AI provider returned an empty response');
    return res.status(200).json({ reply, text: reply, provider: reply ? (provider === 'deepseek' ? 'deepseek' : 'configured') : 'unknown' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'AI request failed';
    console.error('DARE AI request failed:', message);
    return res.status(503).json({ error: message, reply: null });
  }
}
