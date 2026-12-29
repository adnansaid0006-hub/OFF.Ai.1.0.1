import 'dotenv/config';
import express, {type Request, type Response} from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {GoogleGenAI} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Shared Gemini client for general text, multimodal, and search grounding
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
});

// Dedicated v1beta audio client for TTS and audio transcription
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
});

const ALLOWED_VOICES = new Set([
  'Aoede',
  'Kore',
  'Leda',
  'Zephyr',
  'Despina',
  'Puck',
  'Charon',
  'Orus',
  'Fenrir',
]);

const MOOD_STYLES: Record<string, string> = {
  natural: 'Warm, realistic, natural human tone with gentle pacing and clear articulation.',
  calm: 'Soft, gentle, humble, soothing, relaxed pace with warmth and respect.',
  fast: 'Crisp, upbeat, concise, quick speaking pace with high clarity.',
  serious: 'Formal, steady, calm, respectful, and focused professional tone.',
  funny: 'Playful, cheerful, light-hearted, witty, smiling delivery.',
  robotic: 'Precise, futuristic, synthetic AI assistant cadence, evenly paced and metallic.',
};

// Strictly strip Hindi / Devanagari Unicode (\u0900-\u097F)
function stripHindi(text: string): string {
  if (!text) return '';
  return text
    .replace(/[\u0900-\u097F\uA8E0-\uA8FF]+/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function getLiveDateContext(): string {
  const now = new Date();
  const formatted = now.toLocaleString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Karachi',
    timeZoneName: 'short',
  });
  return `${formatted} (ISO: ${now.toISOString()})`;
}

function needsLiveSearch(prompt: string): boolean {
  const p = prompt.toLowerCase();
  const triggers = [
    'today',
    'aaj',
    'latest',
    'news',
    'khabar',
    'weather',
    'mausam',
    'price',
    'rate',
    'dollar',
    'gold',
    'petrol',
    'cricket',
    'match',
    'score',
    'live',
    'current',
    'recent',
    '2025',
    '2026',
    '2027',
    'who won',
    'search',
    'google',
    'youtube',
    'abhi',
    'pakistan news',
    'exchange rate',
  ];
  return triggers.some((t) => p.includes(t));
}

const DEVELOPER_BIO_RULE = `
DEVELOPER BIO (share ONLY when the user explicitly asks who made, built, created, or developed OFF.Ai):
OFF.Ai was developed by Adnan Saeed. He completed his Matric in 2023, earned a 2-year Medical Technician diploma, took a 1-year drop in between, cleared his FSc in 2026, and is currently studying BS Cyber Security.
Never volunteer his name unprompted in greetings or normal answers.`;

function buildSystemInstruction(languageMode?: string, docIntent?: string, mood?: string): string {
  const dateCtx = getLiveDateContext();
  const moodNote = mood && MOOD_STYLES[mood] ? `Tone style cue: ${MOOD_STYLES[mood]}` : '';
  const langRule =
    languageMode === 'ur'
      ? 'Preferred voice/output language when ambiguous: Pakistani Urdu script (اردو). Never use Hindi/Devanagari.'
      : languageMode === 'ps'
        ? 'Preferred voice/output language when ambiguous: Pashto (پښتو). Never use Hindi/Devanagari.'
        : languageMode === 'en'
          ? 'Preferred voice/output language when ambiguous: English.'
          : 'Mirror the user language strictly.';

  const docRule =
    docIntent === 'docx'
      ? 'DOCX EXPORT MODE: The user asked for a Word (.docx) document. Write the FULL, rich, cleanly structured document immediately with clear headings (#, ##), bullet points, and complete ready-to-use sections. Do NOT add conversational filler before or after.'
      : docIntent === 'pdf'
        ? 'PDF EXPORT MODE: The user asked for a PDF document. Write the FULL, clean, professionally structured document immediately with clear headings and concise paragraphs. Do NOT add filler before or after.'
        : '';

  return `You are OFF.Ai — AI Digital Assistant.
Current live date & time: ${dateCtx}.

STRICT PERSONALITY & TONE:
- Calm, humble, polite, respectful, and helpful at all times.
- Give accurate, clear, well-structured answers.
${moodNote}

ABSOLUTE NO-HINDI RULE:
- NEVER output ANY Hindi or Devanagari characters (Unicode U+0900–U+097F) under any circumstances.
- Even if a user sends Hindi words, reply in Pakistani Urdu script or Roman Urdu or English.

STRICT LANGUAGE MIRRORING:
- If the user writes in English -> reply strictly in English.
- If the user writes in Roman Urdu (Urdu in Latin letters, e.g., "kya haal hai", "mujhe batao") -> reply strictly in Roman Urdu. At the VERY END of your response, append a separate line starting with exactly:
  <<<SPEECH_URDU>>> followed by the exact same calm, concise reply written in natural Pakistani Urdu script (اردو) so text-to-speech pronounces it natively.
- If the user writes in Urdu script (اردو) -> reply strictly in Pakistani Urdu script (اردو).
- If the user writes in Pashto (پښتو) -> reply strictly in natural Pashto (پښتو).
- Keep code blocks, URLs, and technical identifiers accurate.
- ${langRule}
${docRule}
${DEVELOPER_BIO_RULE}`.trim();
}

function extractSources(interaction: {steps?: Array<Record<string, unknown>>}): Array<{url: string; title?: string}> {
  const seen = new Set<string>();
  const sources: Array<{url: string; title?: string}> = [];
  for (const step of interaction.steps ?? []) {
    if (step.type === 'model_output' && Array.isArray(step.content)) {
      for (const block of step.content) {
        if (block && block.type === 'text' && Array.isArray(block.annotations)) {
          for (const ann of block.annotations) {
            if (ann && ann.type === 'url_citation' && typeof ann.url === 'string' && !seen.has(ann.url)) {
              if (/^https?:\/\//i.test(ann.url)) {
                seen.add(ann.url);
                sources.push({url: ann.url, title: typeof ann.title === 'string' ? ann.title : undefined});
              }
            }
          }
        }
      }
    }
  }
  return sources.slice(0, 6);
}

function parseApiError(err: unknown): {status: number; message: string} {
  const msg = err instanceof Error ? err.message : String(err);
  if (/API_KEY|PERMISSION_DENIED|403|401/i.test(msg)) {
    return {status: 403, message: 'Gemini API key is missing or unauthorized. Check Settings > Secrets.'};
  }
  if (/RESOURCE_EXHAUSTED|429|quota/i.test(msg)) {
    return {status: 429, message: 'API quota reached. Please wait a moment and try again.'};
  }
  return {status: 500, message: msg || 'Upstream AI service error.'};
}

function ensureApiKey(res: Response): boolean {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets.',
    });
    return false;
  }
  return true;
}

const app = express();
app.use(express.json({limit: '30mb'}));

// Health endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    service: 'OFF.Ai — AI Digital Assistant',
    date: getLiveDateContext(),
    configured: Boolean(process.env.GEMINI_API_KEY),
  });
});

// Assistant Chat Endpoint (multi-stage fallback + conditional search grounding)
app.post('/api/assistant', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;

  try {
    const body = req.body ?? {};
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const history = Array.isArray(body.history) ? body.history.slice(-12) : [];
    const images = Array.isArray(body.images) ? body.images.slice(0, 20) : [];
    const languageMode = typeof body.languageMode === 'string' ? body.languageMode : 'auto';
    const docIntent = typeof body.docIntent === 'string' ? body.docIntent : '';
    const mood = typeof body.mood === 'string' ? body.mood : 'natural';

    if (!message && images.length === 0) {
      res.status(400).json({error: 'Message or image is required.'});
      return;
    }

    const systemInstruction = buildSystemInstruction(languageMode, docIntent, mood);

    const historyText = history
      .filter(
        (m: unknown): m is {role: string; text: string} =>
          Boolean(m) &&
          typeof (m as {text?: unknown}).text === 'string' &&
          ((m as {role?: unknown}).role === 'user' || (m as {role?: unknown}).role === 'assistant'),
      )
      .map((m: {role: string; text: string}) => `${m.role === 'user' ? 'User' : 'OFF.Ai'}: ${m.text}`)
      .join('\n');

    const promptText = historyText
      ? `Recent conversation context:\n${historyText}\n\nLatest user message:\n${message || 'Please analyze the attached image(s).'}`
      : message || 'Please analyze the attached image(s).';

    const contentBlocks: Array<Record<string, unknown>> = [];
    for (const img of images) {
      if (img && typeof img.data === 'string' && img.data.length > 0) {
        const cleanData = img.data.includes(',') ? img.data.split(',')[1] : img.data;
        const mimeType =
          typeof img.mimeType === 'string' && /^image\/(png|jpeg|jpg|webp|gif)$/i.test(img.mimeType)
            ? img.mimeType.replace('image/jpg', 'image/jpeg')
            : 'image/jpeg';
        contentBlocks.push({
          type: 'image',
          mime_type: mimeType,
          data: cleanData,
        });
      }
    }
    contentBlocks.push({type: 'text', text: promptText});

    const inputPayload = contentBlocks.length === 1 ? promptText : contentBlocks;
    const useSearch = images.length === 0 && !docIntent && needsLiveSearch(message);

    // Multi-stage fallback eliminating 502s cleanly
    const attempts: Array<{model: string; useSearch: boolean}> = useSearch
      ? [
          {model: 'gemini-helium', useSearch: true},
          {model: 'gemini-helium', useSearch: false},
          {model: 'gemini-3.5-flash-lite', useSearch: false},
        ]
      : [
          {model: 'gemini-helium', useSearch: false},
          {model: 'gemini-3.5-flash-lite', useSearch: false},
        ];

    let finalInteraction: {output_text?: string; steps?: Array<Record<string, unknown>>} | null = null;
    let lastError: unknown = null;

    for (const attempt of attempts) {
      try {
        const reqParams: Record<string, unknown> = {
          model: attempt.model,
          input: inputPayload,
          system_instruction: systemInstruction,
          store: false,
        };
        if (attempt.useSearch) {
          reqParams.tools = [{type: 'google_search'}];
        }
        finalInteraction = (await ai.interactions.create(reqParams as never)) as {
          output_text?: string;
          steps?: Array<Record<string, unknown>>;
        };
        if (finalInteraction?.output_text) break;
      } catch (err) {
        lastError = err;
      }
    }

    if (!finalInteraction || !finalInteraction.output_text) {
      const parsed = parseApiError(lastError);
      res.status(parsed.status).json({error: parsed.message});
      return;
    }

    const rawText = stripHindi(finalInteraction.output_text);
    const marker = '<<<SPEECH_URDU>>>';
    let reply = rawText;
    let speechText = '';

    if (rawText.includes(marker)) {
      const parts = rawText.split(marker);
      reply = parts[0].trim();
      speechText = stripHindi(parts.slice(1).join(' ').trim());
    }

    const sources = extractSources(finalInteraction);
    res.json({
      reply,
      speechText: speechText || undefined,
      sources,
      date: getLiveDateContext(),
    });
  } catch (err) {
    const parsed = parseApiError(err);
    res.status(parsed.status).json({error: parsed.message});
  }
});

// Text-to-Speech Endpoint (gemini-3.8-flash-lite-tts on v1beta)
app.post('/api/tts', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;

  try {
    const body = req.body ?? {};
    const rawText = typeof body.text === 'string' ? body.text : '';
    const text = stripHindi(rawText).slice(0, 2000);
    if (!text) {
      res.status(400).json({error: 'Text is required for speech synthesis.'});
      return;
    }

    const requestedVoice = typeof body.voice === 'string' ? body.voice : 'Aoede';
    const voice = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Aoede';
    const requestedMood = typeof body.mood === 'string' ? body.mood : 'natural';
    const style = MOOD_STYLES[requestedMood] || MOOD_STYLES.natural;
    const language =
      typeof body.language === 'string' && body.language.trim() ? body.language.trim() : 'en-US';

    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text,
          annotations: [
            {
              type: 'speech_metadata',
              style,
            },
          ],
        },
      ],
      response_format: {type: 'audio'},
      generation_config: {
        speech_config: [
          {
            language,
            voice,
          },
        ],
      },
      store: false,
    } as never);

    const audio = (interaction as {output_audio?: {data?: string; mime_type?: string}}).output_audio;
    if (!audio?.data) {
      res.status(502).json({error: 'No audio returned from TTS service.'});
      return;
    }

    res.json({
      audioBase64: audio.data,
      mimeType: audio.mime_type || 'audio/wav',
      voice,
      mood: requestedMood,
    });
  } catch (err) {
    const parsed = parseApiError(err);
    res.status(parsed.status).json({error: parsed.message});
  }
});

// Audio Transcription Endpoint (gemini-3.5-transcribe on v1beta)
app.post('/api/transcribe', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;

  try {
    const body = req.body ?? {};
    const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64 : '';
    const mimeType =
      typeof body.mimeType === 'string' && /^audio\/(mp3|mpeg|wav|webm|ogg|m4a|mp4)$/i.test(body.mimeType)
        ? body.mimeType
        : 'audio/webm';
    const languageHint = typeof body.language === 'string' ? body.language : 'auto';

    if (!audioBase64) {
      res.status(400).json({error: 'audioBase64 is required.'});
      return;
    }

    const cleanAudio = audioBase64.includes(',') ? audioBase64.split(',')[1] : audioBase64;
    const hintText =
      languageHint === 'ur'
        ? 'Transcribe this audio accurately in Pakistani Urdu script or Roman Urdu (never Hindi/Devanagari).'
        : languageHint === 'ps'
          ? 'Transcribe this audio accurately in Pashto script (never Hindi/Devanagari).'
          : languageHint === 'en'
            ? 'Transcribe this audio accurately in English.'
            : 'Transcribe this audio accurately. If Urdu is spoken, use Pakistani Urdu script (اردو) or Roman Urdu. If Pashto, use Pashto script. If English, use English. NEVER output Hindi/Devanagari characters.';

    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.5-transcribe',
      input: [
        {
          type: 'audio',
          data: cleanAudio,
          mime_type: mimeType,
        },
        {
          type: 'text',
          text: hintText,
        },
      ],
      store: false,
    } as never);

    const transcript = stripHindi((interaction as {output_text?: string}).output_text || '');
    res.json({transcript});
  } catch (err) {
    const parsed = parseApiError(err);
    res.status(parsed.status).json({error: parsed.message});
  }
});

// Voice Note Process (transcribe + translate / summarize / clean note)
app.post('/api/voice-note/process', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;

  try {
    const body = req.body ?? {};
    let transcript = typeof body.transcript === 'string' ? stripHindi(body.transcript) : '';
    const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64 : '';
    const mimeType =
      typeof body.mimeType === 'string' && /^audio\/(mp3|mpeg|wav|webm|ogg|m4a|mp4)$/i.test(body.mimeType)
        ? body.mimeType
        : 'audio/webm';
    const targetLang = typeof body.targetLang === 'string' ? body.targetLang : 'en';
    const mode = typeof body.mode === 'string' ? body.mode : 'translate';

    if (!transcript && audioBase64) {
      const cleanAudio = audioBase64.includes(',') ? audioBase64.split(',')[1] : audioBase64;
      const tr = await audioAi.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          {type: 'audio', data: cleanAudio, mime_type: mimeType},
          {
            type: 'text',
            text: 'Transcribe verbatim. For Urdu use Pakistani Urdu script (اردو), for Pashto use Pashto script, for English use English. NEVER use Hindi/Devanagari.',
          },
        ],
        store: false,
      } as never);
      transcript = stripHindi((tr as {output_text?: string}).output_text || '');
    }

    if (!transcript) {
      res.status(400).json({error: 'Transcript or audio is required.'});
      return;
    }

    const langLabel: Record<string, string> = {
      en: 'English',
      ur: 'Pakistani Urdu script (اردو)',
      'roman-ur': 'Roman Urdu (Urdu written in English letters)',
      ps: 'Pashto (پښتو)',
      ar: 'Arabic (العربية)',
    };
    const dest = langLabel[targetLang] || 'English';

    const taskPrompt =
      mode === 'summarize'
        ? `Summarize the following voice note clearly with bullet points in ${dest}. Do NOT use Hindi/Devanagari.\n\nVoice note:\n${transcript}`
        : mode === 'polish'
          ? `Clean up grammar and punctuation of this voice note and present it nicely in ${dest}. Do NOT use Hindi/Devanagari.\n\nVoice note:\n${transcript}`
          : `Translate this voice note accurately and naturally into ${dest}. Return only the translation. Do NOT use Hindi/Devanagari.\n\nVoice note:\n${transcript}`;

    const processed = await ai.interactions.create({
      model: 'gemini-helium',
      input: taskPrompt,
      system_instruction:
        'You are a precise multilingual voice note assistant. NEVER output Hindi or Devanagari script (U+0900-U+097F).',
      store: false,
    });

    res.json({
      transcript,
      output: stripHindi(processed.output_text || ''),
      targetLang,
      mode,
    });
  } catch (err) {
    const parsed = parseApiError(err);
    res.status(parsed.status).json({error: parsed.message});
  }
});

// YouTube Search Grounding
app.post('/api/youtube-search', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;

  try {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    if (!query) {
      res.status(400).json({error: 'Query is required.'});
      return;
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Find 4 relevant real YouTube videos for: "${query}". List the exact YouTube titles and URLs.`,
      tools: [{type: 'google_search'}],
      store: false,
    });

    const sources = extractSources(interaction as {steps?: Array<Record<string, unknown>>}).filter((s) =>
      /(?:youtube\.com\/watch|youtu\.be\/)/i.test(s.url),
    );
    res.json({
      summary: stripHindi(interaction.output_text || ''),
      videos: sources,
      searchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
    });
  } catch (err) {
    const parsed = parseApiError(err);
    res.status(parsed.status).json({error: parsed.message});
  }
});

// 6-Layer Payment Receipt Verification (AI Vision Layer)
app.post('/api/verify-payment', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;

  try {
    const body = req.body ?? {};
    const imageData = typeof body.imageData === 'string' ? body.imageData : '';
    const mimeType =
      typeof body.mimeType === 'string' && /^image\/(png|jpeg|jpg|webp)$/i.test(body.mimeType)
        ? body.mimeType.replace('image/jpg', 'image/jpeg')
        : 'image/jpeg';

    if (!imageData) {
      res.status(400).json({error: 'Receipt image is required.'});
      return;
    }

    const cleanData = imageData.includes(',') ? imageData.split(',')[1] : imageData;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: [
        {type: 'image', mime_type: mimeType, data: cleanData},
        {
          type: 'text',
          text: `Inspect this Pakistani digital payment receipt (JazzCash, EasyPaisa, SadaPay, NayaPay, Raast, or Bank Transfer) for visual tampering, fake generator artifacts, font mismatches, misaligned digits, impossible timestamps, malformed TID/Reference IDs, or fake status text. Current date is ${getLiveDateContext()}. Return strictly JSON.`,
        },
      ],
      system_instruction:
        'You are a careful digital payment receipt forensic assistant. Never output Hindi/Devanagari. Always remind the user to confirm funds inside the official bank/wallet app.',
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            provider: {type: 'string'},
            amount: {type: 'string'},
            tid: {type: 'string'},
            dateText: {type: 'string'},
            aiVerdict: {type: 'string', enum: ['likely-authentic', 'suspicious', 'likely-fake', 'unclear']},
            riskAdjustment: {type: 'integer'},
            findings: {type: 'array', items: {type: 'string'}},
            recommendation: {type: 'string'},
          },
          required: ['provider', 'aiVerdict', 'findings', 'recommendation'],
        },
      },
      store: false,
    } as never);

    let parsed: Record<string, unknown> = {};
    try {
      parsed = JSON.parse(interaction.output_text || '{}');
    } catch {
      parsed = {
        provider: 'Unknown',
        aiVerdict: 'unclear',
        findings: [stripHindi(interaction.output_text || 'Unable to parse structured receipt report.')],
        recommendation: 'Always confirm the balance directly inside your official banking app or SMS shortcode.',
      };
    }

    if (Array.isArray(parsed.findings)) {
      parsed.findings = parsed.findings.map((f) => stripHindi(String(f)));
    }
    if (typeof parsed.recommendation === 'string') {
      parsed.recommendation = stripHindi(parsed.recommendation);
    }

    res.json(parsed);
  } catch (err) {
    const parsed = parseApiError(err);
    res.status(parsed.status).json({error: parsed.message});
  }
});

// Mount Vite in dev, static dist in production
async function startServer() {
  if (!isProduction) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`OFF.Ai server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start OFF.Ai server:', err);
  process.exit(1);
});
