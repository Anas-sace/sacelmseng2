import 'dotenv/config';
import express, { Request, Response } from 'express';
import http from 'http';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '8mb' }));

// Shared Gemini client for text & structured JSON evaluations (default v1beta/v1 handled by 2.x SDK)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Dedicated v1beta audio client for gemini-3.5-transcribe & gemini-3.8-flash-lite-tts
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const PAYMENT_SIGNING_SECRET =
  process.env.PAYMENT_SIGNING_SECRET || crypto.randomBytes(32).toString('hex');

function getGeminiStatus() {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
}

function getPaymentProviderStatus() {
  const razorpayConfigured = Boolean(
    process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
  );
  const cashfreeConfigured = Boolean(
    process.env.CASHFREE_APP_ID && process.env.CASHFREE_SECRET_KEY
  );
  return {
    configured: razorpayConfigured || cashfreeConfigured,
    razorpayConfigured,
    cashfreeConfigured,
    activeProvider: razorpayConfigured ? 'razorpay' : cashfreeConfigured ? 'cashfree' : null,
    razorpayKeyId: razorpayConfigured ? process.env.RAZORPAY_KEY_ID : null,
  };
}

function handleAiError(res: Response, err: unknown, fallbackLabel: string) {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    return res.status(503).json({
      error: 'AI evaluation service requires a valid API key in Settings > Secrets.',
      pendingConfiguration: true,
    });
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return res.status(429).json({
      error: 'AI service rate limit reached. Please wait a moment and try again.',
    });
  }
  console.error(`[${fallbackLabel}]`, msg);
  return res.status(500).json({ error: `${fallbackLabel} failed. Please try again.` });
}

function extractJsonText(raw?: string): string {
  if (!raw) return '{}';
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return fenceMatch ? fenceMatch[1].trim() : trimmed;
}

// ─── Health & Config Status ────────────────────────────────────────────────
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/integrations/status', (_req: Request, res: Response) => {
  res.json({
    aiConfigured: getGeminiStatus(),
    payments: getPaymentProviderStatus(),
  });
});

// ─── AI Writing Evaluation ─────────────────────────────────────────────────
const WritingSchema = z.object({
  text: z.string().min(10).max(8000),
  prompt: z.string().max(1000).optional().default('General English writing task'),
  context: z.enum(['assessment', 'practice', 'ielts', 'pte']).optional().default('practice'),
});

app.post('/api/ai/evaluate-writing', async (req: Request, res: Response) => {
  if (!getGeminiStatus()) {
    return res.status(503).json({
      error: 'AI evaluation is pending API key configuration in Settings > Secrets.',
      pendingConfiguration: true,
    });
  }
  const parsed = WritingSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please provide at least 10 characters of writing.' });
  }
  const { text, prompt, context } = parsed.data;
  const wordCount = text.trim().split(/\s+/).filter(Boolean).length;

  const scaleGuidance =
    context === 'ielts'
      ? 'Also estimate an IELTS Writing band score (0.0 to 9.0 in 0.5 increments). Clearly mark it as an estimated mock band.'
      : context === 'pte'
      ? 'Also estimate a PTE Academic Writing score (10 to 90). Clearly mark it as an estimated mock score.'
      : 'Estimate CEFR level (A1 to C2) and a percentage score (0 to 100).';

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are a senior SACE (South Australian College of English) academic assessor. ' +
        'Evaluate student writing objectively, kindly, and constructively using Australian/British English conventions. ' +
        'Never claim official exam certification. Always distinguish measured facts (word count) from AI-estimated feedback. ' +
        scaleGuidance,
      input: `Task prompt: ${prompt}\nContext: ${context}\nStudent submission (${wordCount} words):\n"""\n${text}\n"""`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            scorePct: { type: 'number', description: 'Estimated percentage 0-100' },
            cefrEstimate: { type: 'string', description: 'One of A1, A2, B1, B2, C1, C2' },
            examScoreEstimate: { type: 'number', description: 'Optional IELTS band (0-9) or PTE score (10-90), else scorePct' },
            summary: { type: 'string', description: '2-3 sentence constructive overall evaluation' },
            strengths: { type: 'array', items: { type: 'string' }, description: '2-4 specific strengths' },
            mistakes: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  original: { type: 'string' },
                  correction: { type: 'string' },
                  reason: { type: 'string' },
                },
                required: ['original', 'correction', 'reason'],
              },
            },
            improvements: { type: 'array', items: { type: 'string' }, description: '2-4 concrete improvement actions' },
            rubric: {
              type: 'object',
              properties: {
                taskResponse: { type: 'number' },
                coherence: { type: 'number' },
                vocabulary: { type: 'number' },
                grammar: { type: 'number' },
              },
              required: ['taskResponse', 'coherence', 'vocabulary', 'grammar'],
            },
          },
          required: ['scorePct', 'cefrEstimate', 'summary', 'strengths', 'mistakes', 'improvements', 'rubric'],
        },
      },
      store: false,
    });

    const data = JSON.parse(extractJsonText(interaction.output_text));
    return res.json({
      ...data,
      measuredWordCount: wordCount,
      isAiEstimate: true,
      disclaimer:
        context === 'ielts' || context === 'pte'
          ? 'Estimated mock score generated with AI assistance — not an official examination result.'
          : 'AI-estimated evaluation based on rubric analysis.',
    });
  } catch (err) {
    return handleAiError(res, err, 'Writing evaluation');
  }
});

// ─── AI Speaking Transcription & Evaluation ────────────────────────────────
const SpeakingSchema = z.object({
  audioBase64: z.string().max(6_500_000).optional(),
  mimeType: z.string().max(80).optional(),
  transcript: z.string().max(5000).optional(),
  prompt: z.string().max(1000).optional().default('Speaking response'),
  targetText: z.string().max(1000).optional(),
  durationSeconds: z.number().min(0).max(600).optional(),
  context: z.enum(['assessment', 'practice', 'pronunciation', 'ielts', 'pte']).optional().default('practice'),
});

function computeWordComparison(target: string, spoken: string) {
  const clean = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9'\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);
  const tWords = clean(target);
  const sSet = new Set(clean(spoken));
  const results = tWords.map((word) => ({
    word,
    matched: sSet.has(word),
  }));
  const matchedCount = results.filter((r) => r.matched).length;
  const wordMatchPct = tWords.length > 0 ? Math.round((matchedCount / tWords.length) * 100) : 0;
  return { results, wordMatchPct, matchedCount, totalWords: tWords.length };
}

app.post('/api/ai/evaluate-speaking', async (req: Request, res: Response) => {
  if (!getGeminiStatus()) {
    return res.status(503).json({
      error: 'AI speaking evaluation is pending API key configuration in Settings > Secrets.',
      pendingConfiguration: true,
    });
  }
  const parsed = SpeakingSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid speaking submission payload.' });
  }
  const { audioBase64, mimeType, prompt, targetText, durationSeconds, context } = parsed.data;
  let finalTranscript = (parsed.data.transcript || '').trim();
  let transcribedFromAudio = false;

  try {
    if (audioBase64 && audioBase64.length > 20) {
      const cleanBase64 = audioBase64.includes(',') ? audioBase64.split(',')[1] : audioBase64;
      const safeMime = mimeType && mimeType.startsWith('audio/') ? mimeType : 'audio/webm';
      const transcribeResp = await audioAi.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          { type: 'audio', data: cleanBase64, mime_type: safeMime },
          { type: 'text', text: 'Transcribe this English speaker accurately. Output only the spoken words.' },
        ],
        store: false,
      });
      finalTranscript = (transcribeResp.output_text || '').trim();
      transcribedFromAudio = true;
    }

    if (!finalTranscript) {
      return res.status(400).json({
        error: 'No speech detected. Please record a clear response or type your spoken response.',
      });
    }

    const wordCount = finalTranscript.split(/\s+/).filter(Boolean).length;
    const wordsPerMinute =
      durationSeconds && durationSeconds > 3
        ? Math.round((wordCount / durationSeconds) * 60)
        : null;

    const comparison = targetText ? computeWordComparison(targetText, finalTranscript) : null;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are a supportive SACE English speaking coach. Evaluate the transcript of a student response. ' +
        'Be honest: because you are evaluating the transcript text, do NOT invent acoustic pitch or phoneme measurements that were not directly measured. Focus feedback on fluency cues, grammar, vocabulary, clarity, and task relevance. ' +
        (context === 'ielts'
          ? 'Estimate an IELTS Speaking mock band (0-9 in 0.5 steps).'
          : context === 'pte'
          ? 'Estimate a PTE Speaking mock score (10-90).'
          : 'Estimate a CEFR level (A1-C2) and percentage (0-100).'),
      input:
        `Prompt: ${prompt}\n` +
        (targetText ? `Target sentence to read aloud: ${targetText}\n` : '') +
        `Transcribed student response (${wordCount} words${wordsPerMinute ? `, ~${wordsPerMinute} WPM` : ''}):\n"""\n${finalTranscript}\n"""`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            scorePct: { type: 'number' },
            cefrEstimate: { type: 'string' },
            examScoreEstimate: { type: 'number' },
            summary: { type: 'string' },
            strengths: { type: 'array', items: { type: 'string' } },
            corrections: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  original: { type: 'string' },
                  suggestion: { type: 'string' },
                  note: { type: 'string' },
                },
                required: ['original', 'suggestion', 'note'],
              },
            },
            improvements: { type: 'array', items: { type: 'string' } },
          },
          required: ['scorePct', 'cefrEstimate', 'summary', 'strengths', 'corrections', 'improvements'],
        },
      },
      store: false,
    });

    const data = JSON.parse(extractJsonText(interaction.output_text));
    return res.json({
      ...data,
      transcript: finalTranscript,
      transcribedFromAudio,
      measuredWordCount: wordCount,
      measuredDurationSeconds: durationSeconds ?? null,
      measuredWordsPerMinute: wordsPerMinute,
      wordComparison: comparison,
      isAiEstimate: true,
      disclaimer:
        'Transcript-based AI estimate. Acoustic accent scoring is not claimed unless measured directly.',
    });
  } catch (err) {
    return handleAiError(res, err, 'Speaking evaluation');
  }
});

// ─── AI Interactive Conversation (Talk Module) ─────────────────────────────
const TalkSchema = z.object({
  scenario: z.string().min(2).max(200),
  cefrLevel: z.string().max(20).optional().default('B1'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(2000),
      })
    )
    .max(30),
  userMessage: z.string().min(1).max(1500),
});

app.post('/api/ai/talk', async (req: Request, res: Response) => {
  if (!getGeminiStatus()) {
    return res.status(503).json({
      error: 'AI conversation tutor is pending API key configuration in Settings > Secrets.',
      pendingConfiguration: true,
    });
  }
  const parsed = TalkSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please enter a message to continue the conversation.' });
  }
  const { scenario, cefrLevel, history, userMessage } = parsed.data;

  try {
    const conversationText = history
      .map((m) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.text}`)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        `You are a friendly SACE English conversation partner in Adelaide, Australia. ` +
        `Scenario: ${scenario}. Target learner level: ${cefrLevel}. ` +
        `Keep your reply natural, encouraging, and concise (2-4 sentences) ending with a natural follow-up question. ` +
        `Also provide 1 gentle grammar/phrasing tip ONLY if the student's message has a clear mistake, otherwise leave tip empty. ` +
        `Suggest 2 useful vocabulary phrases for this scenario.`,
      input: `${conversationText ? conversationText + '\n' : ''}Student: ${userMessage}`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: { type: 'string' },
            gentleCorrection: { type: 'string' },
            usefulPhrases: { type: 'array', items: { type: 'string' } },
          },
          required: ['reply', 'gentleCorrection', 'usefulPhrases'],
        },
      },
      store: false,
    });

    const data = JSON.parse(extractJsonText(interaction.output_text));
    return res.json(data);
  } catch (err) {
    return handleAiError(res, err, 'Conversation tutor');
  }
});

// ─── Text-to-Speech (Listening Passages & Pronunciation Models) ────────────
const TtsSchema = z.object({
  text: z.string().min(1).max(2000),
  style: z.string().max(160).optional().default('Clear, natural Australian English educator voice'),
});

app.post('/api/ai/tts', async (req: Request, res: Response) => {
  if (!getGeminiStatus()) {
    return res.status(503).json({
      error: 'Voice playback is pending API key configuration.',
      pendingConfiguration: true,
    });
  }
  const parsed = TtsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid text for speech synthesis.' });
  }
  try {
    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: parsed.data.text,
          annotations: [
            {
              type: 'speech_metadata',
              style: parsed.data.style,
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [{ language: 'en-US', voice: 'Kore' }],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      return res.status(502).json({ error: 'Audio synthesis did not return audio data.' });
    }
    return res.json({ audioBase64: audio.data, mimeType: 'audio/wav' });
  } catch (err) {
    return handleAiError(res, err, 'Text-to-speech');
  }
});

// ─── Payment Processing & Verification (Honest Backend Gate) ───────────────
app.get('/api/payments/status', (_req: Request, res: Response) => {
  res.json(getPaymentProviderStatus());
});

const CreateOrderSchema = z.object({
  courseId: z.string().min(1).max(128),
  courseTitle: z.string().min(1).max(140),
  amountAud: z.number().positive().max(50000),
  userId: z.string().min(1).max(128),
});

app.post('/api/payments/create-order', async (req: Request, res: Response) => {
  const parsed = CreateOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid enrolment order details.' });
  }
  const status = getPaymentProviderStatus();
  if (!status.configured) {
    return res.status(503).json({
      status: 'pending_configuration',
      error:
        'Live payment gateway is pending configuration. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET (or Cashfree keys) in Settings > Secrets to enable verified paid enrolments.',
      courseId: parsed.data.courseId,
      amountAud: parsed.data.amountAud,
    });
  }

  if (status.razorpayConfigured) {
    try {
      const authHeader = Buffer.from(
        `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`
      ).toString('base64');
      const rzpResp = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: Math.round(parsed.data.amountAud * 100),
          currency: 'AUD',
          receipt: `sace_${parsed.data.courseId.slice(0, 16)}_${Date.now()}`,
          notes: {
            courseId: parsed.data.courseId,
            userId: parsed.data.userId,
          },
        }),
      });
      if (!rzpResp.ok) {
        const errText = await rzpResp.text();
        console.error('[Razorpay create-order error]', errText);
        return res.status(502).json({ error: 'Payment provider rejected order creation.' });
      }
      const order = (await rzpResp.json()) as { id: string; amount: number; currency: string };
      return res.json({
        status: 'created',
        provider: 'razorpay',
        keyId: process.env.RAZORPAY_KEY_ID,
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
      });
    } catch (err) {
      console.error('[Razorpay create-order exception]', err);
      return res.status(500).json({ error: 'Could not reach payment provider.' });
    }
  }

  return res.status(503).json({
    status: 'pending_configuration',
    error: 'Cashfree live checkout flow requires merchant webhook setup.',
  });
});

const VerifyPaymentSchema = z.object({
  provider: z.enum(['razorpay']),
  razorpay_order_id: z.string().min(4).max(128),
  razorpay_payment_id: z.string().min(4).max(128),
  razorpay_signature: z.string().min(16).max(256),
  courseId: z.string().min(1).max(128),
  userId: z.string().min(1).max(128),
});

app.post('/api/payments/verify', (req: Request, res: Response) => {
  const parsed = VerifyPaymentSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ verified: false, error: 'Invalid payment verification payload.' });
  }
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) {
    return res.status(503).json({
      verified: false,
      status: 'pending_configuration',
      error: 'Payment verification secret is not configured.',
    });
  }

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, courseId, userId } =
    parsed.data;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(razorpay_signature, 'utf8');
  const matches =
    expectedBuf.length === receivedBuf.length && crypto.timingSafeEqual(expectedBuf, receivedBuf);

  if (!matches) {
    return res.status(400).json({ verified: false, error: 'Payment signature verification failed.' });
  }

  const receiptToken = crypto
    .createHmac('sha256', PAYMENT_SIGNING_SECRET)
    .update(`${userId}:${courseId}:${razorpay_payment_id}`)
    .digest('hex');

  return res.json({
    verified: true,
    paymentRef: razorpay_payment_id,
    orderId: razorpay_order_id,
    receiptToken,
  });
});

// ─── Vite Dev Middleware / Production Static Serve ─────────────────────────
async function start() {
  const httpServer = http.createServer(app);
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer },
        allowedHosts: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname);
    const staticDir = fs.existsSync(path.join(distPath, 'index.html'))
      ? distPath
      : path.resolve(__dirname, 'dist');
    app.use(express.static(staticDir));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        return res.status(404).json({ error: 'API route not found' });
      }
      res.sendFile(path.join(staticDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`SACE English LMS server running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
