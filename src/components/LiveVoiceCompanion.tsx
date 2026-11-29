import React, { useEffect, useRef, useState } from 'react';
import {
  BellRing,
  BellOff,
  Headphones,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  PhoneOff,
  Send,
  Volume2,
  X,
} from 'lucide-react';
import { Patient, ProbeAlignmentState, TriageAssessment, VoiceLangCode } from '../types';
import { UI_STRINGS } from '../utils/i18n';
import {
  buildProbeAlertCue,
  getVoiceLanguagesForUi,
  playProbeAlertTone,
  playVoiceTapTone,
  speakText,
  stopSpeaking,
} from '../utils/voice';

interface LiveVoiceCompanionProps {
  open: boolean;
  audioOnlyMode: boolean;
  onToggleAudioOnlyMode: (next: boolean) => void;
  onClose: () => void;
  patient: Patient;
  assessment: TriageAssessment;
  probeAlignment: ProbeAlignmentState;
  speechRate: number;
  voiceLang: VoiceLangCode;
  onVoiceLangChange: (lang: VoiceLangCode) => void;
}

interface TranscriptLine {
  id: number;
  role: 'user' | 'assistant';
  text: string;
}

function float32ToInt16Resampled(
  input: Float32Array,
  inputSampleRate: number,
  targetSampleRate: number
): Int16Array {
  if (inputSampleRate === targetSampleRate) {
    const out = new Int16Array(input.length);
    for (let i = 0; i < input.length; i++) {
      const s = Math.max(-1, Math.min(1, input[i]));
      out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return out;
  }

  const ratio = inputSampleRate / targetSampleRate;
  const newLength = Math.max(1, Math.round(input.length / ratio));
  const out = new Int16Array(newLength);
  for (let i = 0; i < newLength; i++) {
    const srcIdx = Math.min(input.length - 1, Math.floor(i * ratio));
    const s = Math.max(-1, Math.min(1, input[srcIdx]));
    out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return out;
}

function int16ToBase64(pcm: Int16Array): string {
  const bytes = new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToFloat32Pcm(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer, bytes.byteOffset, Math.floor(bytes.byteLength / 2));
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / 32768;
  }
  return float32;
}

const QUICK_PROMPTS: Record<VoiceLangCode, string[]> = {
  'as-IN': [
    'প্ৰ’বটো কেনেকৈ সঠিক কোণত ধৰিম?',
    'স্ক্ৰীণত ক’লা ছাঁ পৰিলে কি কৰিম?',
    'কেতিয়া লগে লগে ১০৮ এম্বুলেঞ্চ মাতিব লাগে?',
  ],
  'hi-IN': [
    'प्रोब को सही कोण पर कैसे पकड़ें?',
    'स्क्रीन पर काली छाया दिखे तो क्या करें?',
    'किन खतरे के संकेतों पर तुरंत 108 पर कॉल करें?',
  ],
  'en-IN': [
    'How do I hold the probe at the right angle?',
    'What should I adjust if there is a dark shadow on screen?',
    'Which maternal danger signs require an immediate 108 call?',
  ],
};

export const LiveVoiceCompanion: React.FC<LiveVoiceCompanionProps> = ({
  open,
  audioOnlyMode,
  onToggleAudioOnlyMode,
  onClose,
  patient,
  assessment,
  probeAlignment,
  speechRate,
  voiceLang,
  onVoiceLangChange,
}) => {
  const [status, setStatus] = useState<'idle' | 'connecting' | 'live' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [probeAlertsEnabled, setProbeAlertsEnabled] = useState(true);
  const [isPlayingCue, setIsPlayingCue] = useState(false);
  const [transcripts, setTranscripts] = useState<TranscriptLine[]>([]);
  const [typedQuestion, setTypedQuestion] = useState('');

  // Refs for audio & socket callbacks
  const wsRef = useRef<WebSocket | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const isMicMutedRef = useRef<boolean>(false);
  const lineIdRef = useRef<number>(1);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const prevIssueRef = useRef(probeAlignment.issue);
  const lastAlertAtRef = useRef<number>(0);

  const strings = UI_STRINGS[voiceLang];
  const langOptions = getVoiceLanguagesForUi(voiceLang);

  useEffect(() => {
    isMicMutedRef.current = isMicMuted;
  }, [isMicMuted]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [transcripts]);

  // Clear stale transcripts & error notices when switching language so no foreign script lingers
  useEffect(() => {
    setTranscripts([]);
    setErrorMsg('');
    setTypedQuestion('');
  }, [voiceLang]);

  const clearPlaybackQueue = () => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // already stopped
      }
    }
    activeSourcesRef.current = [];
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    }
  };

  const stopSession = () => {
    clearPlaybackQueue();
    stopSpeaking();
    setIsPlayingCue(false);

    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {
        // ignore
      }
      processorRef.current = null;
    }

    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }

    if (inputCtxRef.current) {
      void inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }

    if (outputCtxRef.current) {
      void outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }

    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }

    setStatus('idle');
    setIsMicMuted(false);
  };

  useEffect(() => {
    if (!open) {
      stopSession();
    }
  }, [open]);

  useEffect(() => {
    return () => {
      stopSession();
    };
  }, []);

  const triggerAudioOnlyProbeCue = (state: ProbeAlignmentState, force = false) => {
    const now = Date.now();
    if (!force && now - lastAlertAtRef.current < 1800) return;
    lastAlertAtRef.current = now;

    const isMisaligned = state.issue !== 'aligned';
    playProbeAlertTone(isMisaligned ? 'alert' : 'aligned');

    // If Gemini Live voice socket is active, deliver real-time audio-only spoken correction over PCM
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN && isMisaligned) {
      wsRef.current.send(
        JSON.stringify({
          type: 'probe_alert',
          issue: state.issue,
          trimester: state.trimester,
          plane: state.plane,
          targetAngleDeg: state.targetAngleDeg,
        })
      );
      return;
    }

    // Immediate local spoken audio-only correction cue strictly in the chosen language
    const cueText = buildProbeAlertCue(
      state.issue,
      state.trimester,
      state.plane,
      state.targetAngleDeg,
      voiceLang
    );
    window.setTimeout(() => {
      speakText(
        cueText,
        speechRate,
        {
          onStart: () => setIsPlayingCue(true),
          onEnd: () => setIsPlayingCue(false),
          onError: () => setIsPlayingCue(false),
        },
        voiceLang
      );
    }, 260);
  };

  // Automatic audio-only probe positioning alert watcher
  useEffect(() => {
    if (!open || !probeAlertsEnabled) {
      prevIssueRef.current = probeAlignment.issue;
      return;
    }

    const prevIssue = prevIssueRef.current;
    prevIssueRef.current = probeAlignment.issue;

    // Alert whenever probe enters an incorrect position, or chime confirmation when returning to aligned
    if (probeAlignment.issue !== 'aligned') {
      triggerAudioOnlyProbeCue(probeAlignment);
    } else if (prevIssue !== 'aligned') {
      triggerAudioOnlyProbeCue(probeAlignment);
    }
  }, [
    open,
    probeAlertsEnabled,
    probeAlignment.issue,
    probeAlignment.trimester,
    probeAlignment.plane,
    probeAlignment.updatedAt,
    voiceLang,
  ]);

  const schedulePcmPlayback = (base64Pcm: string) => {
    const outCtx = outputCtxRef.current;
    if (!outCtx) return;

    if (outCtx.state === 'suspended') {
      void outCtx.resume();
    }

    const float32 = base64ToFloat32Pcm(base64Pcm);
    if (float32.length === 0) return;

    const buffer = outCtx.createBuffer(1, float32.length, 24000);
    buffer.getChannelData(0).set(float32);

    const source = outCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(outCtx.destination);

    const now = outCtx.currentTime;
    const startAt = Math.max(now + 0.02, nextStartTimeRef.current);
    source.start(startAt);
    nextStartTimeRef.current = startAt + buffer.duration;

    activeSourcesRef.current.push(source);
    source.onended = () => {
      activeSourcesRef.current = activeSourcesRef.current.filter((s) => s !== source);
    };
  };

  const appendTranscript = (role: 'user' | 'assistant', text: string) => {
    if (audioOnlyMode) return; // Audio-only mode keeps UI completely uncluttered
    const trimmed = text.trim();
    if (!trimmed) return;
    setTranscripts((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.role === role) {
        return [
          ...prev.slice(0, -1),
          { ...last, text: `${last.text} ${trimmed}`.replace(/\s+/g, ' ').trim() },
        ];
      }
      const nextId = lineIdRef.current++;
      return [...prev, { id: nextId, role, text: trimmed }];
    });
  };

  const startSession = async () => {
    stopSession();
    setErrorMsg('');
    setStatus('connecting');

    try {
      const outCtx = new AudioContext({ sampleRate: 24000 });
      outputCtxRef.current = outCtx;
      nextStartTimeRef.current = outCtx.currentTime;

      let stream: MediaStream | null = null;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            sampleRate: 16000,
            channelCount: 1,
            echoCancellation: true,
            noiseSuppression: true,
          },
        });
        micStreamRef.current = stream;
      } catch {
        setErrorMsg(strings.liveMicUnavailableErr);
      }

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const params = new URLSearchParams({
        lang: voiceLang,
        mother: patient.name,
        weeks: String(patient.weeks),
        risk: assessment.badgeText,
        audioOnly: audioOnlyMode ? '1' : '0',
      });
      const ws = new WebSocket(`${protocol}//${window.location.host}/api/live?${params.toString()}`);
      wsRef.current = ws;

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data)) as {
            type?: string;
            data?: string;
            role?: 'user' | 'assistant';
            text?: string;
            message?: string;
          };

          if (msg.type === 'ready') {
            setStatus('live');
            if (stream) {
              const inCtx = new AudioContext({ sampleRate: 16000 });
              inputCtxRef.current = inCtx;
              const src = inCtx.createMediaStreamSource(stream);
              const proc = inCtx.createScriptProcessor(4096, 1, 1);
              processorRef.current = proc;

              proc.onaudioprocess = (ev) => {
                if (isMicMutedRef.current) return;
                if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
                const inputData = ev.inputBuffer.getChannelData(0);
                const pcm16 = float32ToInt16Resampled(inputData, inCtx.sampleRate, 16000);
                wsRef.current.send(
                  JSON.stringify({
                    type: 'audio',
                    data: int16ToBase64(pcm16),
                  })
                );
              };

              src.connect(proc);
              proc.connect(inCtx.destination);
            }
          } else if (msg.type === 'audio' && msg.data) {
            schedulePcmPlayback(msg.data);
          } else if (msg.type === 'transcript' && msg.role && msg.text) {
            appendTranscript(msg.role, msg.text);
          } else if (msg.type === 'interrupted') {
            clearPlaybackQueue();
          } else if (msg.type === 'error') {
            setErrorMsg(msg.message || strings.liveServerErr);
            setStatus('error');
          } else if (msg.type === 'closed') {
            setStatus('idle');
          }
        } catch {
          // ignore malformed event
        }
      };

      ws.onerror = () => {
        setErrorMsg(strings.liveServerErr);
        setStatus('error');
      };

      ws.onclose = () => {
        setStatus((prev) => (prev === 'error' ? 'error' : 'idle'));
      };
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : strings.liveServerErr);
      setStatus('error');
    }
  };

  const handleSendText = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      setErrorMsg(strings.liveStartRequiredErr);
      return;
    }
    appendTranscript('user', clean);
    wsRef.current.send(JSON.stringify({ type: 'text', text: clean }));
    setTypedQuestion('');
  };

  if (!open) return null;

  const isMisaligned = probeAlignment.issue !== 'aligned';

  // =========================================================================
  // AUDIO-ONLY EYES-ON-SCREEN NON-BLOCKING FLOATING DOCK
  // Keeps 100% of the ultrasound display unobstructed while giving audio cues
  // =========================================================================
  if (audioOnlyMode) {
    return (
      <div
        role="region"
        aria-label={strings.liveAudioOnlyMode}
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[min(95vw,700px)] bg-[#172a28] text-[#faf6ee] border border-[#2dd4bf]/40 rounded-2xl shadow-2xl px-4 py-3 no-print"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div
              className={`w-10 h-10 rounded-xl grid place-items-center shrink-0 ${
                isMisaligned ? 'bg-[#a82436] text-white' : 'bg-[#0f6b63] text-[#5eead4]'
              }`}
            >
              <Headphones className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[13px] font-semibold">
                <span className="truncate">{strings.liveAudioOnlyMode}</span>
                <span className="opacity-50" aria-hidden="true">
                  ·
                </span>
                <span
                  className={
                    isMisaligned ? 'text-[#fda4af] font-bold' : 'text-[#5eead4] font-semibold'
                  }
                >
                  {strings.probeIssues[probeAlignment.issue]}
                </span>
              </div>
              <div className="text-[11.5px] text-[#cfe0dd] truncate">
                {status === 'live' ? strings.liveDockListeningHint : strings.liveDockIdleHint}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => {
                playVoiceTapTone(probeAlertsEnabled ? 'stop' : 'start');
                setProbeAlertsEnabled((v) => !v);
              }}
              className={`min-h-[44px] flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-[12.5px] font-semibold cursor-pointer transition active:scale-[0.97] touch-manipulation whitespace-nowrap ${
                probeAlertsEnabled
                  ? 'bg-[#0f6b63] text-white'
                  : 'bg-[#243b39] text-[#cfe0dd]'
              }`}
            >
              {probeAlertsEnabled ? (
                <BellRing className="w-4 h-4 shrink-0" />
              ) : (
                <BellOff className="w-4 h-4 shrink-0" />
              )}
              {probeAlertsEnabled ? strings.liveProbeAlertOn : strings.liveProbeAlertOff}
            </button>

            <button
              type="button"
              onClick={() => triggerAudioOnlyProbeCue(probeAlignment, true)}
              className={`min-h-[44px] flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-[12.5px] font-semibold cursor-pointer transition active:scale-[0.97] touch-manipulation whitespace-nowrap ${
                isPlayingCue
                  ? 'bg-[#b6842c] text-white'
                  : 'bg-[#243b39] hover:bg-[#2d4a47] text-[#faf6ee]'
              }`}
            >
              <Volume2 className="w-4 h-4 shrink-0" />
              {strings.liveTestAlertBtn}
            </button>

            {status !== 'live' && status !== 'connecting' ? (
              <button
                type="button"
                onClick={() => {
                  playVoiceTapTone('start');
                  void startSession();
                }}
                className="min-h-[46px] flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#a82436] hover:bg-[#8d1d2d] active:scale-[0.97] text-white text-[13px] font-semibold cursor-pointer transition touch-manipulation whitespace-nowrap"
              >
                <Mic className="w-4 h-4 shrink-0" />
                {strings.liveStart}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    playVoiceTapTone(isMicMuted ? 'start' : 'stop');
                    setIsMicMuted((m) => !m);
                  }}
                  className={`min-h-[46px] flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-semibold cursor-pointer transition active:scale-[0.97] touch-manipulation whitespace-nowrap ${
                    isMicMuted ? 'bg-[#b6842c] text-white' : 'bg-[#0f6b63] text-white animate-pulse-mic'
                  }`}
                >
                  {isMicMuted ? <MicOff className="w-4 h-4 shrink-0" /> : <Mic className="w-4 h-4 shrink-0" />}
                  {status === 'connecting'
                    ? strings.liveConnecting
                    : isMicMuted
                      ? strings.liveMuted
                      : strings.liveListening}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playVoiceTapTone('stop');
                    stopSession();
                  }}
                  aria-label={strings.liveEnd}
                  className="min-h-[46px] min-w-[46px] grid place-items-center rounded-xl bg-[#a82436] hover:bg-[#8d1d2d] active:scale-[0.97] text-white cursor-pointer touch-manipulation"
                >
                  <PhoneOff className="w-4 h-4" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => onToggleAudioOnlyMode(false)}
              title={strings.liveFullViewMode}
              aria-label={strings.liveFullViewMode}
              className="min-h-[44px] min-w-[44px] grid place-items-center rounded-xl bg-[#243b39] hover:bg-[#2d4a47] active:scale-[0.97] text-[#cfe0dd] cursor-pointer touch-manipulation"
            >
              <Maximize2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                playVoiceTapTone('stop');
                stopSession();
                onClose();
              }}
              aria-label={strings.liveEnd}
              className="min-h-[44px] min-w-[44px] grid place-items-center rounded-xl text-[#cfe0dd] hover:bg-white/10 active:scale-[0.97] cursor-pointer touch-manipulation"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // FULL HANDS-FREE VOICE COMPANION MODAL
  // =========================================================================
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 no-print"
      style={{ backgroundColor: 'rgba(23, 42, 40, 0.58)' }}
    >
      <div className="w-full max-w-2xl bg-[#fffdf9] border border-[#e5dccd] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="gamosa-border-strip" />

        {/* Header */}
        <div className="px-5 py-4 bg-[#172a28] text-[#faf6ee] flex items-start justify-between gap-3">
          <div>
            <div className="text-[#e7c582] text-[12px] font-semibold">
              {strings.liveCompanionBrand} · {patient.name} ({patient.weeks} {strings.weeksShort})
            </div>
            <h3 className="m-0 mt-1 text-[21px] font-semibold">{strings.liveCompanionTitle}</h3>
            <p className="m-0 mt-1 text-[13px] text-[#cfe0dd] leading-relaxed">
              {strings.liveCompanionSubtitle}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onToggleAudioOnlyMode(true)}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0f6b63] hover:bg-[#0c564f] text-white text-[12px] font-semibold cursor-pointer transition whitespace-nowrap"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              {strings.liveAudioOnlyMode}
            </button>
            <button
              type="button"
              onClick={() => {
                stopSession();
                onClose();
              }}
              aria-label={strings.liveEnd}
              className="p-2 rounded-lg text-[#cfe0dd] hover:bg-[rgba(255,255,255,0.12)] cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Strictly Single-Language Switcher + Audio-Only Probe Alert Toggle */}
        <div className="px-5 py-3 bg-[#f4ece0] border-b border-[#e5dccd] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[12px] font-semibold text-[#445956]">
              {strings.languageLabel}:
            </span>
            <div className="flex gap-1.5">
              {langOptions.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  disabled={status === 'live' || status === 'connecting'}
                  onClick={() => onVoiceLangChange(opt.code)}
                  className={`px-3 py-1 rounded-lg text-[12px] font-semibold cursor-pointer transition disabled:opacity-60 whitespace-nowrap ${
                    voiceLang === opt.code
                      ? 'bg-[#a82436] text-white'
                      : 'bg-[#fffdf9] text-[#172a28] border border-[#e5dccd]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setProbeAlertsEnabled((v) => !v)}
            className={`min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[12px] font-semibold cursor-pointer transition whitespace-nowrap ${
              probeAlertsEnabled
                ? 'bg-[#ebf7f5] text-[#0c534d] border border-[#b9e2dc]'
                : 'bg-white text-[#445956] border border-[#d8ccb8]'
            }`}
          >
            {probeAlertsEnabled ? (
              <BellRing className="w-3.5 h-3.5" />
            ) : (
              <BellOff className="w-3.5 h-3.5" />
            )}
            {probeAlertsEnabled ? strings.liveProbeAlertOn : strings.liveProbeAlertOff}
          </button>
        </div>

        {/* Eyes-on-screen audio-only banner */}
        <div className="px-5 py-2.5 bg-[#ebf7f5] border-b border-[#b9e2dc] flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-[#0c534d]">
          <span>{strings.liveAudioOnlyBanner}</span>
          <button
            type="button"
            onClick={() => triggerAudioOnlyProbeCue(probeAlignment, true)}
            className="inline-flex items-center gap-1 font-semibold text-[#0f6b63] hover:underline cursor-pointer bg-transparent border-0 p-0 whitespace-nowrap"
          >
            <Volume2 className="w-3.5 h-3.5" />
            {strings.liveTestAlertBtn}
          </button>
        </div>

        {/* Live Transcript Feed */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-4 space-y-3 min-h-[200px]">
          {transcripts.length === 0 ? (
            <div className="text-center py-6 px-4">
              <div className="w-12 h-12 mx-auto rounded-full bg-[#ebf7f5] text-[#0f6b63] grid place-items-center mb-3">
                <Volume2 className="w-6 h-6" />
              </div>
              <p className="text-[14px] text-[#445956] max-w-md mx-auto leading-relaxed">
                {strings.liveCompanionSubtitle}
              </p>
            </div>
          ) : (
            transcripts.map((line) => (
              <div
                key={line.id}
                className={`flex ${line.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-[14px] leading-relaxed ${
                    line.role === 'user'
                      ? 'bg-[#172a28] text-[#faf6ee]'
                      : 'bg-[#f4ece0] text-[#172a28] border border-[#e5dccd]'
                  }`}
                >
                  <div className="text-[11px] opacity-75 mb-0.5 font-semibold">
                    {line.role === 'user' ? strings.liveYou : strings.liveAssistantName}
                  </div>
                  {line.text}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Quick Questions & Text Input when Live */}
        <div className="px-5 py-3 bg-[#faf6ee] border-t border-[#e5dccd] space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS[voiceLang].map((q) => (
              <button
                key={q}
                type="button"
                disabled={status !== 'live'}
                onClick={() => handleSendText(q)}
                className="text-left text-[12px] px-3 py-1.5 rounded-lg bg-[#fffdf9] border border-[#e5dccd] text-[#172a28] hover:border-[#0f6b63] disabled:opacity-50 cursor-pointer transition"
              >
                {q}
              </button>
            ))}
          </div>

          {errorMsg && (
            <div className="text-[12px] text-[#a82436] bg-[#fdf2f3] border border-[#f2c6cc] px-3 py-2 rounded-lg">
              {errorMsg}
            </div>
          )}

          {/* Call Controls — Large, Thumb-Friendly Responsive Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {status !== 'live' && status !== 'connecting' ? (
              <button
                type="button"
                onClick={() => {
                  playVoiceTapTone('start');
                  void startSession();
                }}
                className="flex-1 min-h-[54px] inline-flex items-center justify-center gap-2.5 bg-[#0f6b63] hover:bg-[#0c564f] active:scale-[0.98] text-white font-semibold text-[15.5px] py-3.5 px-5 rounded-xl cursor-pointer transition touch-manipulation shadow-sm"
              >
                <Mic className="w-5 h-5 shrink-0" />
                {strings.liveStart}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    playVoiceTapTone(isMicMuted ? 'start' : 'stop');
                    setIsMicMuted((m) => !m);
                  }}
                  className={`flex-1 min-h-[54px] inline-flex items-center justify-center gap-2 font-semibold text-[15px] py-3.5 px-4 rounded-xl cursor-pointer transition active:scale-[0.98] touch-manipulation ${
                    isMicMuted
                      ? 'bg-[#b6842c] text-white'
                      : 'bg-[#172a28] text-[#faf6ee] animate-pulse-mic'
                  }`}
                >
                  {isMicMuted ? <MicOff className="w-5 h-5 shrink-0" /> : <Mic className="w-5 h-5 shrink-0" />}
                  {status === 'connecting'
                    ? strings.liveConnecting
                    : isMicMuted
                      ? strings.liveMuted
                      : strings.liveListening}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playVoiceTapTone('stop');
                    stopSession();
                  }}
                  className="min-h-[54px] inline-flex items-center justify-center gap-2 bg-[#a82436] hover:bg-[#8d1d2d] active:scale-[0.98] text-white font-semibold text-[15px] py-3.5 px-5 rounded-xl cursor-pointer transition touch-manipulation"
                >
                  <PhoneOff className="w-5 h-5 shrink-0" />
                  {strings.liveEnd}
                </button>
              </>
            )}
          </div>

          {status === 'live' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendText(typedQuestion);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={typedQuestion}
                onChange={(e) => setTypedQuestion(e.target.value)}
                placeholder={strings.liveAskPlaceholder}
                className="flex-1 px-3.5 py-2.5 text-[13px] bg-white border border-[#e5dccd] rounded-xl"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 bg-[#0f6b63] hover:bg-[#0c564f] text-white font-semibold px-4 py-2.5 rounded-xl cursor-pointer text-[13px] whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                {strings.liveAskBtn}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
