export interface WritingEvalResponse {
  scorePct: number;
  cefrEstimate: string;
  examScoreEstimate?: number;
  summary: string;
  strengths: string[];
  mistakes: { original: string; correction: string; reason: string }[];
  improvements: string[];
  rubric: { taskResponse: number; coherence: number; vocabulary: number; grammar: number };
  measuredWordCount: number;
  isAiEstimate: boolean;
  disclaimer: string;
}

export interface SpeakingEvalResponse {
  scorePct: number;
  cefrEstimate: string;
  examScoreEstimate?: number;
  summary: string;
  strengths: string[];
  corrections: { original: string; suggestion: string; note: string }[];
  improvements: string[];
  transcript: string;
  transcribedFromAudio: boolean;
  measuredWordCount: number;
  measuredDurationSeconds: number | null;
  measuredWordsPerMinute: number | null;
  wordComparison?: {
    results: { word: string; matched: boolean }[];
    wordMatchPct: number;
    matchedCount: number;
    totalWords: number;
  } | null;
  isAiEstimate: boolean;
  disclaimer: string;
}

export interface TalkResponse {
  reply: string;
  gentleCorrection: string;
  usefulPhrases: string[];
}

export interface PaymentStatusResponse {
  configured: boolean;
  razorpayConfigured: boolean;
  cashfreeConfigured: boolean;
  activeProvider: string | null;
  razorpayKeyId: string | null;
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const err = new Error(data?.error || `Request failed (${resp.status})`) as Error & {
      status?: number;
      pendingConfiguration?: boolean;
    };
    err.status = resp.status;
    err.pendingConfiguration = Boolean(data?.pendingConfiguration || data?.status === 'pending_configuration');
    throw err;
  }
  return data as T;
}

export async function getIntegrationStatus(): Promise<{
  aiConfigured: boolean;
  payments: PaymentStatusResponse;
}> {
  const resp = await fetch('/api/integrations/status');
  if (!resp.ok) {
    return {
      aiConfigured: false,
      payments: {
        configured: false,
        razorpayConfigured: false,
        cashfreeConfigured: false,
        activeProvider: null,
        razorpayKeyId: null,
      },
    };
  }
  return resp.json();
}

export function evaluateWriting(payload: {
  text: string;
  prompt?: string;
  context?: 'assessment' | 'practice' | 'ielts' | 'pte';
}) {
  return postJson<WritingEvalResponse>('/api/ai/evaluate-writing', payload);
}

export function evaluateSpeaking(payload: {
  audioBase64?: string;
  mimeType?: string;
  transcript?: string;
  prompt?: string;
  targetText?: string;
  durationSeconds?: number;
  context?: 'assessment' | 'practice' | 'pronunciation' | 'ielts' | 'pte';
}) {
  return postJson<SpeakingEvalResponse>('/api/ai/evaluate-speaking', payload);
}

export function sendTalkMessage(payload: {
  scenario: string;
  cefrLevel: string;
  history: { role: 'user' | 'assistant'; text: string }[];
  userMessage: string;
}) {
  return postJson<TalkResponse>('/api/ai/talk', payload);
}

export async function synthesizeSpeech(text: string, style?: string): Promise<string> {
  const data = await postJson<{ audioBase64: string; mimeType: string }>('/api/ai/tts', {
    text,
    style,
  });
  return `data:${data.mimeType};base64,${data.audioBase64}`;
}

export function createPaymentOrder(payload: {
  courseId: string;
  courseTitle: string;
  amountAud: number;
  userId: string;
}) {
  return postJson<{
    status: string;
    provider?: string;
    keyId?: string;
    orderId?: string;
    amount?: number;
    currency?: string;
    error?: string;
  }>('/api/payments/create-order', payload);
}

export function verifyPaymentOrder(payload: {
  provider: 'razorpay';
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
  courseId: string;
  userId: string;
}) {
  return postJson<{
    verified: boolean;
    paymentRef?: string;
    orderId?: string;
    receiptToken?: string;
    error?: string;
  }>('/api/payments/verify', payload);
}
