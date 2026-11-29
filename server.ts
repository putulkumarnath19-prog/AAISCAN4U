import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, Modality, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function createAiClient(apiVersion: 'v1beta' | 'v1' = 'v1beta'): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const LANG_STRICT_RULES: Record<string, { name: string; rule: string }> = {
  'as-IN': {
    name: 'Assamese (অসমীয়া)',
    rule: 'Respond STRICTLY and EXCLUSIVELY in natural Assamese (অসমীয়া) script. NEVER mix English or Hindi words or letters into your response.',
  },
  'hi-IN': {
    name: 'Hindi (हिन्दी)',
    rule: 'Respond STRICTLY and EXCLUSIVELY in natural Hindi (हिन्दी) Devanagari script. NEVER mix English or Assamese words or letters into your response.',
  },
  'en-IN': {
    name: 'English',
    rule: 'Respond STRICTLY and EXCLUSIVELY in simple everyday English. NEVER mix Assamese or Hindi words into your response.',
  },
};

const FALLBACK_SCAN_REPLY: Record<
  string,
  { spokenReply: string; probeAction: string; recommendedNextStep: string }
> = {
  'as-IN': {
    spokenReply: 'পেটত পৰ্যাপ্ত গৰম জেল লগাই প্ৰ’বটো পোনকৈ ৯০ ডিগ্ৰীত ধৰক আৰু খুব লাহে লাহে ঘূৰাওক।',
    probeAction: 'কলমৰ দৰে ৯০° পোনকৈ ধৰক আৰু ৰঙা চিন ওপৰলৈ ৰাখক।',
    recommendedNextStep: 'ছবি স্পষ্ট হ’লে স্কেন ক্লিক বুটাম টিপক।',
  },
  'hi-IN': {
    spokenReply: 'पेट पर पर्याप्त गर्म जेल लगाकर प्रोब को सीधा 90 डिग्री पर पकड़ें और बहुत धीरे सरकाएं।',
    probeAction: 'पेन की तरह सीधा 90° पकड़ें और लाल निशान ऊपर रखें।',
    recommendedNextStep: 'तस्वीर साफ दिखने पर स्कैन क्लिक बटन दबाएं।',
  },
  'en-IN': {
    spokenReply: 'Hold the probe gently upright at 90 degrees with plenty of warm gel and glide slowly.',
    probeAction: 'Hold probe like a pen at 90° with red notch pointing up.',
    recommendedNextStep: 'Tap Capture Scan when the picture looks clear.',
  },
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '18mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Gemini Audio Transcription endpoint using gemini-3.5-transcribe
  app.post('/api/transcribe', async (req, res) => {
    try {
      const { audioBase64, mimeType, language } = req.body as {
        audioBase64?: string;
        mimeType?: string;
        language?: string;
      };

      if (!audioBase64 || typeof audioBase64 !== 'string') {
        res.status(400).json({ error: 'Missing audioBase64 payload.' });
        return;
      }

      const safeMime =
        typeof mimeType === 'string' && mimeType.startsWith('audio/')
          ? mimeType.split(';')[0]
          : 'audio/webm';

      const langInfo = LANG_STRICT_RULES[language || 'as-IN'] || LANG_STRICT_RULES['as-IN'];

      const ai = createAiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                data: audioBase64,
                mimeType: safeMime,
              },
            },
            {
              text: `Accurately transcribe this maternal healthcare voice note spoken by an Assam ASHA/ANM health worker or expectant mother in ${langInfo.name}. ${langInfo.rule} Output only the clean spoken transcription without commentary.`,
            },
          ],
        },
      });

      const transcript = (response.text || '').trim();
      res.json({ text: transcript });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Audio transcription failed.';
      console.error('[/api/transcribe] Error:', message);
      res.status(500).json({ error: message });
    }
  });

  // Dedicated Friendly AI Ultrasound Probe & Scan Capture Assistant (text + optional live scan frame)
  app.post('/api/scan-assist', async (req, res) => {
    try {
      const {
        question = '',
        stepNumber = 2,
        lang = 'as-IN',
        scanImageBase64,
        patientContext,
        history = [],
      } = req.body as {
        question?: string;
        stepNumber?: number;
        lang?: string;
        scanImageBase64?: string;
        patientContext?: {
          name?: string;
          weeks?: number;
          presentation?: string;
          placenta?: string;
          fluid?: string;
          heart?: number;
        };
        history?: { role: 'user' | 'assistant'; text: string }[];
      };

      const langInfo = LANG_STRICT_RULES[lang] || LANG_STRICT_RULES['as-IN'];
      const fallback = FALLBACK_SCAN_REPLY[lang] || FALLBACK_SCAN_REPLY['en-IN'];
      const stepLabels: Record<number, string> = {
        1: 'Step 1: Prepare Mother & Apply Warm Gel',
        2: 'Step 2: Hold the Convex Ultrasound Probe Properly (Pen Grip, Marker Notch, 90-degree Angle)',
        3: 'Step 3: Slow Abdominal Sweep to Locate Baby & Heartbeat',
        4: 'Step 4: Live Scan Alignment & Clicking a Perfect Clear Ultrasound Image',
        5: 'Step 5: Saving Scan & Booking Follow-up Doctor Appointment',
      };

      const stepContext = stepLabels[stepNumber] || stepLabels[2];
      const motherSummary = patientContext?.name
        ? `Mother: ${patientContext.name}, ${patientContext.weeks ?? 28} weeks pregnant, expected presentation ${patientContext.presentation || 'Cephalic'}, placenta ${patientContext.placenta || 'Anterior'}, fluid ${patientContext.fluid || 'Normal'}, FHR ${patientContext.heart ?? 140} bpm.`
        : 'Routine rural antenatal ultrasound check.';

      const recentHistory = (Array.isArray(history) ? history : [])
        .slice(-6)
        .map((h) => `${h.role === 'user' ? 'ASHA Worker' : 'AI Guide'}: ${String(h.text || '').slice(0, 260)}`)
        .join('\n');

      const systemInstruction = [
        'You are "Aai-Xokhi Scan Guide", a warm, patient, encouraging, and clinically accurate AI Ultrasound Probe Assistant helping rural Assam ASHA/ANM health workers who have limited technical experience.',
        langInfo.rule,
        'Every single field in your JSON response (spokenReply, probeAction, checklist items, recommendedNextStep) MUST strictly be written ONLY in that single selected language without mixing any other language.',
        'Your main job is to guide her hand-by-hand on: (1) comfortable mother positioning (small pillow under right hip after 20 weeks), (2) applying plenty of warm gel so there is no air shadow, (3) holding the convex probe gently like a pen with the pinky finger resting on the mother\'s belly for stability, (4) pointing the probe marker notch toward the mother\'s head for vertical sweep or toward her right side for horizontal sweep, (5) keeping the probe straight upright at 90 degrees (or tilted 20 degrees into pelvis in 1st trimester) with gentle even contact, (6) sweeping slowly from just above the pubic bone upward, and (7) clicking/capturing a crisp, centered ultrasound frame.',
        'If an ultrasound image is attached, inspect the image carefully and give specific, honest, reassuring feedback on brightness, centering, clarity, and any tiny probe adjustment needed.',
        'Always remind her gently that this tool assists scan capture and screening, and any unusual finding or danger sign should be reviewed by the assigned doctor or referred via 108.',
      ].join(' ');

      const userPrompt = [
        `Current guided scan step: ${stepContext}.`,
        motherSummary,
        recentHistory ? `Recent conversation:\n${recentHistory}` : '',
        `ASHA Worker request: ${question.trim() || 'Please guide me step by step on how to hold the probe properly and capture a perfect ultrasound scan right now.'}`,
        scanImageBase64
          ? 'An ultrasound screen capture is attached. Check its visual clarity, centering, and brightness, set scanQuality to "good" if clear or "adjust" if a small probe adjustment helps, and tell her in simple friendly words what you see and what to do next.'
          : 'No scan image attached; set scanQuality to "not_checked" and give warm, accurate hands-on probe guidance.',
      ]
        .filter(Boolean)
        .join('\n\n');

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
      if (scanImageBase64 && typeof scanImageBase64 === 'string') {
        const cleanBase64 = scanImageBase64.includes(',')
          ? scanImageBase64.split(',')[1]
          : scanImageBase64;
        if (cleanBase64.length > 100) {
          parts.push({
            inlineData: {
              mimeType: 'image/png',
              data: cleanBase64,
            },
          });
        }
      }
      parts.push({ text: userPrompt });

      const ai = createAiClient('v1beta');
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              spokenReply: {
                type: Type.STRING,
                description:
                  'Friendly, warm, very simple 2 to 4 sentence explanation strictly in the single requested language only.',
              },
              probeAction: {
                type: Type.STRING,
                description:
                  'One short, crystal-clear hand/probe instruction (under 14 words) strictly in the single requested language only.',
              },
              checklist: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  'Exactly 3 short, easy step-by-step action points strictly in the single requested language only.',
              },
              scanQuality: {
                type: Type.STRING,
                description: 'One of: good, adjust, not_checked',
              },
              recommendedNextStep: {
                type: Type.STRING,
                description:
                  'Short encouraging next action (under 14 words) strictly in the single requested language only.',
              },
            },
            required: ['spokenReply', 'probeAction', 'checklist', 'scanQuality', 'recommendedNextStep'],
          },
        },
      });

      const rawText = (response.text || '{}').trim();
      const parsed = JSON.parse(rawText) as {
        spokenReply?: string;
        probeAction?: string;
        checklist?: string[];
        scanQuality?: string;
        recommendedNextStep?: string;
      };

      const safeQuality =
        parsed.scanQuality === 'good' || parsed.scanQuality === 'adjust'
          ? parsed.scanQuality
          : 'not_checked';

      res.json({
        spokenReply: parsed.spokenReply || fallback.spokenReply,
        probeAction: parsed.probeAction || fallback.probeAction,
        checklist: Array.isArray(parsed.checklist) ? parsed.checklist.slice(0, 4) : [],
        scanQuality: safeQuality,
        recommendedNextStep: parsed.recommendedNextStep || fallback.recommendedNextStep,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Scan assistant could not respond right now.';
      console.error('[/api/scan-assist] Error:', message);
      res.status(500).json({ error: message });
    }
  });

  // Multi-turn Gemini Maternal Care Chatbot endpoint (SSE streaming)
  app.post('/api/chat', async (req, res) => {
    const {
      messages = [],
      message,
      lang = 'as-IN',
      mode = 'general',
      rolePersona = 'mother',
      patientContext,
    } = req.body as {
      messages?: { role: 'user' | 'model'; text: string }[];
      message?: string;
      lang?: string;
      mode?: 'general' | 'fast';
      rolePersona?: 'mother' | 'asha' | 'doctor';
      patientContext?: {
        name?: string;
        age?: number;
        weeks?: number;
        village?: string;
        bp?: string;
        hb?: string;
        heart?: number;
        presentation?: string;
        placenta?: string;
        fluid?: string;
        riskLevel?: string;
        dangerSigns?: string[];
      };
    };

    if (!message || typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ error: 'Message text is required.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');

    const sendEvent = (payload: Record<string, unknown>) => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    try {
      const langInfo = LANG_STRICT_RULES[lang] || LANG_STRICT_RULES['as-IN'];
      const model = mode === 'fast' ? 'gemini-3.1-flash-lite' : 'gemini-4-hydrogen';

      const roleInstructions: Record<string, string> = {
        mother:
          'Act as Aai-Xokhi, a warm, gentle, reassuring maternal wellness companion speaking directly to an expectant mother and her family in Assam. Use simple, caring everyday words and locally familiar Assamese foods and customs.',
        asha:
          'Act as Aai-Xokhi Field Coach for an Assam ASHA / ANM community health worker. Provide clear, structured checklists for home visits, antenatal vitals screening, counseling points, and referral preparation.',
        doctor:
          'Act as Aai-Xokhi Clinical Reference Assistant for a rural Medical Officer reviewing antenatal triage cases. Summarize maternal risk indicators, guideline-aligned follow-up checks, and FRU referral considerations concisely.',
      };

      const contextParts: string[] = [];
      if (patientContext?.name) {
        contextParts.push(
          `Active patient on screen: ${patientContext.name}, age ${patientContext.age ?? '—'}, ${patientContext.weeks ?? '—'} weeks gestation, village ${patientContext.village || 'Assam'}.`
        );
        contextParts.push(
          `Vitals & scan: BP ${patientContext.bp || '—'}, Hb ${patientContext.hb || '—'} g/dL, FHR ${patientContext.heart ?? '—'} bpm, presentation ${patientContext.presentation || '—'}, placenta ${patientContext.placenta || '—'}, fluid ${patientContext.fluid || '—'}, triage ${patientContext.riskLevel || '—'}.`
        );
        if (Array.isArray(patientContext.dangerSigns) && patientContext.dangerSigns.length > 0) {
          contextParts.push(`Marked danger signs: ${patientContext.dangerSigns.join(', ')}.`);
        }
      }

      const systemInstruction = [
        roleInstructions[rolePersona] || roleInstructions.mother,
        langInfo.rule,
        'Keep responses clear, structured with short paragraphs or bullet points, and easy to read on a phone screen.',
        'Always advise calling 108 (Mrityunjoy ambulance) or visiting the nearest hospital/FRU immediately if any maternal danger sign (bleeding, severe headache, blurred vision, convulsions, reduced fetal movements, severe abdominal pain, high fever) is present.',
        'Remind users that your guidance is educational and supportive, not a substitute for an in-person doctor examination.',
        ...contextParts,
      ].join(' ');

      const history = (Array.isArray(messages) ? messages : [])
        .filter(
          (m) =>
            m &&
            (m.role === 'user' || m.role === 'model') &&
            typeof m.text === 'string' &&
            m.text.trim().length > 0
        )
        .slice(-20)
        .map((m) => ({
          role: m.role,
          parts: [{ text: m.text.trim() }],
        }));

      const ai = createAiClient('v1beta');
      const chat = ai.chats.create({
        model,
        config: {
          systemInstruction,
        },
        history,
      });

      const stream = await chat.sendMessageStream({
        message: message.trim(),
      });

      for await (const chunk of stream) {
        const chunkText = chunk.text;
        if (chunkText) {
          sendEvent({ text: chunkText });
        }
      }

      sendEvent({ done: true, model });
      res.end();
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Chat response failed.';
      console.error('[/api/chat] Error:', errMsg);
      sendEvent({ error: errMsg });
      res.end();
    }
  });

  // Mount Vite dev middleware in development or static dist in production
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = http.createServer(app);

  // WebSocket bridge for Gemini Live API (gemini-3.8-live) on /api/live
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const urlPath = (request.url || '').split('?')[0];
    if (urlPath === '/api/live') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  wss.on('connection', async (clientWs: WebSocket, request) => {
    const reqUrl = new URL(request.url || '/api/live', 'http://localhost');
    const langCode = reqUrl.searchParams.get('lang') || 'as-IN';
    const motherName = (reqUrl.searchParams.get('mother') || '').slice(0, 80);
    const weeks = (reqUrl.searchParams.get('weeks') || '').slice(0, 10);
    const riskLevel = (reqUrl.searchParams.get('risk') || '').slice(0, 20);
    const audioOnly = reqUrl.searchParams.get('audioOnly') === '1';
    const langInfo = LANG_STRICT_RULES[langCode] || LANG_STRICT_RULES['as-IN'];

    let liveSession: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null = null;
    let isClosing = false;

    const sendToClient = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    try {
      const ai = createAiClient('v1beta');

      const contextLine = motherName
        ? `Current selected mother on screen: ${motherName}${weeks ? ` (${weeks} weeks gestation)` : ''}${riskLevel ? `, current triage status: ${riskLevel}` : ''}.`
        : '';

      const systemInstruction = [
        `You are Aai-Scan's warm, calm, hands-free Ultrasound Probe & Maternal Care Voice Guide.`,
        langInfo.rule,
        `CRITICAL: Speak ONLY in ${langInfo.name}. Do NOT switch languages or mix English words into Assamese or Hindi.`,
        audioOnly
          ? `AUDIO-ONLY EYES-ON-SCREEN MODE IS ACTIVE: The ASHA worker is looking strictly at the ultrasound display. When you receive a [PROBE_ALERT] cue, immediately speak one crisp, calm, reassuring 1-sentence hand correction so she can adjust her probe without ever looking away from the ultrasound monitor.`
          : `Help rural Assam ASHA workers hold the ultrasound probe properly: warm gel, pen grip with pinky resting on belly, 90 degrees straight (or 20 degrees pelvic tilt in 1st trimester), red marker notch toward head or right side, and slow steady sweep.`,
        `Also answer maternal care questions clearly and advise calling 108 or visiting the assigned doctor immediately for any danger sign. Remind them you provide supportive guidance and are not a substitute for a qualified doctor.`,
        contextLine,
      ]
        .filter(Boolean)
        .join(' ');

      liveSession = await ai.live.connect({
        model: 'gemini-3.8-live',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Zephyr' },
            },
          },
          systemInstruction,
          inputAudioTranscription: {},
          outputAudioTranscription: {},
        },
        callbacks: {
          onopen: () => {
            // Wait until ai.live.connect resolves before signaling ready
          },
          onmessage: (msg) => {
            const sc = msg.serverContent;
            if (!sc) return;

            if (sc.interrupted) {
              sendToClient({ type: 'interrupted' });
            }

            if (sc.inputTranscription?.text) {
              sendToClient({
                type: 'transcript',
                role: 'user',
                text: sc.inputTranscription.text,
              });
            }

            if (sc.outputTranscription?.text) {
              sendToClient({
                type: 'transcript',
                role: 'assistant',
                text: sc.outputTranscription.text,
              });
            }

            if (sc.modelTurn?.parts) {
              for (const part of sc.modelTurn.parts) {
                if (part.inlineData?.data && part.inlineData.mimeType?.startsWith('audio/pcm')) {
                  sendToClient({
                    type: 'audio',
                    data: part.inlineData.data,
                  });
                }
              }
            }

            if (sc.turnComplete) {
              sendToClient({ type: 'turnComplete' });
            }
          },
          onerror: (err) => {
            const detail = err?.message || 'Live voice session encountered an error.';
            console.error('[Live API] Session error:', detail);
            sendToClient({
              type: 'error',
              message: detail,
            });
          },
          onclose: () => {
            if (!isClosing) {
              sendToClient({ type: 'closed' });
            }
          },
        },
      });
      sendToClient({ type: 'ready' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to start live voice session.';
      console.error('[Live API] Connect error:', message);
      sendToClient({ type: 'error', message });
      clientWs.close();
      return;
    }

    clientWs.on('message', (raw) => {
      if (!liveSession) return;
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          data?: string;
          text?: string;
          issue?: string;
          trimester?: number;
          plane?: string;
          targetAngleDeg?: number;
        };

        if (msg.type === 'audio' && msg.data) {
          liveSession.sendRealtimeInput({
            audio: {
              data: msg.data,
              mimeType: 'audio/pcm;rate=16000',
            },
          });
        } else if (msg.type === 'text' && msg.text) {
          liveSession.sendClientContent({
            turns: [{ role: 'user', parts: [{ text: msg.text }] }],
            turnComplete: true,
          });
        } else if (msg.type === 'probe_alert' && msg.issue) {
          const alertInstruction = `[PROBE_ALERT] Probe sensor reports "${msg.issue}" during trimester ${msg.trimester || 3}, ${msg.plane || 'sagittal'} view (target angle ${msg.targetAngleDeg || 90} degrees). Speak ONE short, calm, immediate audio-only correction cue strictly in ${langInfo.name} (under 18 words) so the ASHA worker can fix her hand position without looking away from the ultrasound display.`;
          liveSession.sendClientContent({
            turns: [{ role: 'user', parts: [{ text: alertInstruction }] }],
            turnComplete: true,
          });
        }
      } catch (err) {
        console.error('[Live API] Message parse error:', err);
      }
    });

    clientWs.on('close', () => {
      isClosing = true;
      if (liveSession) {
        try {
          liveSession.close();
        } catch {
          // ignore close error
        }
        liveSession = null;
      }
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Aai-Scan server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Aai-Scan server:', err);
  process.exit(1);
});
