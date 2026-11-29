import React, { useEffect, useRef, useState } from 'react';
import {
  AudioWaveform,
  Heart,
  MessageCircle,
  Send,
  Sparkles,
  Stethoscope,
  Trash2,
  UserRound,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { AppSettings, Patient, TriageAssessment, VoiceLangCode } from '../types';
import { UI_STRINGS } from '../utils/i18n';
import { speakText, stopSpeaking } from '../utils/voice';

interface MaternalChatbotProps {
  open: boolean;
  onClose: () => void;
  onSwitchToLiveVoice: () => void;
  patient: Patient;
  assessment: TriageAssessment;
  settings: AppSettings;
  voiceLang: VoiceLangCode;
  onVoiceLangChange: (lang: VoiceLangCode) => void;
}

type RolePersona = 'mother' | 'asha' | 'doctor';
type ChatMode = 'general' | 'fast';

interface ChatMessage {
  id: number;
  role: 'user' | 'model';
  text: string;
  time: string;
  modelUsed?: string;
}

const ROLE_OPTIONS: {
  id: RolePersona;
  label: Record<VoiceLangCode, string>;
  icon: React.ReactNode;
}[] = [
  {
    id: 'mother',
    label: {
      'as-IN': 'মাতৃ সহায়ক',
      'hi-IN': 'माँ साथी',
      'en-IN': 'Mother’s Guide',
    },
    icon: <Heart className="w-3.5 h-3.5" />,
  },
  {
    id: 'asha',
    label: {
      'as-IN': 'আশা / এএনএম',
      'hi-IN': 'आशा / एएनएम',
      'en-IN': 'ASHA Helper',
    },
    icon: <UserRound className="w-3.5 h-3.5" />,
  },
  {
    id: 'doctor',
    label: {
      'as-IN': 'চিকিৎসা সূচক',
      'hi-IN': 'क्लिनिकल गाइड',
      'en-IN': 'Clinical Ref',
    },
    icon: <Stethoscope className="w-3.5 h-3.5" />,
  },
];

const STARTER_PROMPTS: Record<VoiceLangCode, string[]> = {
  'as-IN': [
    'এই মাতৃগৰাকীৰ বৰ্তমান ৰিপ’ৰ্ট সহজকৈ বুজাই দিয়ক।',
    'অসমত সহজে পোৱা কোনবোৰ খাদ্যে হিম’গ্লবিন বঢ়ায়?',
    'কোনবোৰ বিপদৰ লক্ষণ দেখিলে লগে লগে ১০৮-ত ফোন কৰিব লাগে?',
  ],
  'hi-IN': [
    'इस माँ की वर्तमान जांच रिपोर्ट सरल भाषा में समझाएं।',
    'हीमोग्लोबिन बढ़ाने के लिए घर के पौष्टिक आहार क्या हैं?',
    'किन खतरे के संकेतों पर तुरंत 108 एम्बुलेंस बुलानी चाहिए?',
  ],
  'en-IN': [
    'Explain this mother’s current screening status in simple terms.',
    'What locally available Assam foods help improve hemoglobin?',
    'What home-visit checklist should an ASHA worker cover today?',
  ],
};

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export const MaternalChatbot: React.FC<MaternalChatbotProps> = ({
  open,
  onClose,
  onSwitchToLiveVoice,
  patient,
  assessment,
  settings,
  voiceLang,
  onVoiceLangChange,
}) => {
  const [rolePersona, setRolePersona] = useState<RolePersona>('mother');
  const [chatMode, setChatMode] = useState<ChatMode>('general');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [speakingMsgId, setSpeakingMsgId] = useState<number | null>(null);

  const msgIdRef = useRef(1);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isStreaming]);

  useEffect(() => {
    if (!open) {
      stopSpeaking();
      setSpeakingMsgId(null);
    }
  }, [open]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      stopSpeaking();
    };
  }, []);

  if (!open) return null;

  const strings = UI_STRINGS[voiceLang];

  const handleToggleSpeakMessage = (msg: ChatMessage) => {
    if (speakingMsgId === msg.id) {
      stopSpeaking();
      setSpeakingMsgId(null);
      return;
    }
    setSpeakingMsgId(msg.id);
    speakText(
      msg.text,
      settings.speechRate,
      {
        onStart: () => setSpeakingMsgId(msg.id),
        onEnd: () => setSpeakingMsgId(null),
        onError: () => setSpeakingMsgId(null),
      },
      voiceLang
    );
  };

  const handleSendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isStreaming) return;

    setErrorMsg('');
    setInput('');
    stopSpeaking();
    setSpeakingMsgId(null);

    const priorHistory = messages.map((m) => ({ role: m.role, text: m.text }));
    const userMsg: ChatMessage = {
      id: msgIdRef.current++,
      role: 'user',
      text: trimmed,
      time: nowTimeLabel(),
    };
    const botMsgId = msgIdRef.current++;
    const botPlaceholder: ChatMessage = {
      id: botMsgId,
      role: 'model',
      text: '',
      time: nowTimeLabel(),
    };

    setMessages((prev) => [...prev, userMsg, botPlaceholder]);
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: priorHistory,
          message: trimmed,
          lang: voiceLang,
          mode: chatMode,
          rolePersona,
          patientContext: {
            name: patient.name,
            age: patient.age,
            weeks: patient.weeks,
            village: patient.village,
            bp: patient.bp,
            hb: patient.hb,
            heart: patient.heart,
            presentation: patient.presentation,
            placenta: patient.placenta,
            fluid: patient.fluid,
            riskLevel: assessment.badgeText,
            dangerSigns: patient.dangerSigns,
          },
        }),
      });

      if (!response.ok || !response.body) {
        const errData = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(errData.error || `Chat server returned HTTP ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let sseBuffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        sseBuffer += decoder.decode(value, { stream: true });

        const lines = sseBuffer.split('\n');
        sseBuffer = lines.pop() || '';

        for (const line of lines) {
          const cleanLine = line.trim();
          if (!cleanLine.startsWith('data:')) continue;
          const jsonText = cleanLine.slice(5).trim();
          if (!jsonText) continue;

          try {
            const payload = JSON.parse(jsonText) as {
              text?: string;
              done?: boolean;
              model?: string;
              error?: string;
            };

            if (payload.error) {
              throw new Error(payload.error);
            }
            if (payload.text) {
              setMessages((prev) =>
                prev.map((m) => (m.id === botMsgId ? { ...m, text: m.text + payload.text } : m))
              );
            }
            if (payload.done && payload.model) {
              setMessages((prev) =>
                prev.map((m) => (m.id === botMsgId ? { ...m, modelUsed: payload.model } : m))
              );
            }
          } catch (parseErr) {
            if (parseErr instanceof Error && parseErr.message !== 'Unexpected end of JSON input') {
              throw parseErr;
            }
          }
        }
      }
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;
      const msg = err instanceof Error ? err.message : 'Unable to get a response right now.';
      setErrorMsg(msg);
      setMessages((prev) => prev.filter((m) => m.id !== botMsgId || m.text.trim().length > 0));
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  const handleClearHistory = () => {
    abortRef.current?.abort();
    stopSpeaking();
    setSpeakingMsgId(null);
    setMessages([]);
    setErrorMsg('');
    setIsStreaming(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end p-0 sm:p-4"
      style={{ backgroundColor: 'rgba(23, 42, 40, 0.52)' }}
    >
      <div className="w-full sm:max-w-[540px] h-full sm:h-[92vh] bg-[#fffdf9] border border-[#e5dccd] sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        <div className="gamosa-border-strip shrink-0" />

        {/* Header */}
        <div className="px-5 py-4 bg-[#172a28] text-[#faf6ee] flex items-start justify-between gap-3 shrink-0">
          <div>
            <div className="flex items-center gap-1.5 text-[#e7c582] text-[11px] font-semibold uppercase tracking-[0.14em]">
              <MessageCircle className="w-3.5 h-3.5" />
              Aai-Xokhi Chat • {patient.name} ({patient.weeks}w)
            </div>
            <h3 className="m-0 mt-1 text-[20px] font-semibold">{strings.chatTitle}</h3>
            <p className="m-0 mt-0.5 text-[12px] text-[#cfe0dd] leading-relaxed">
              {strings.chatSubtitle}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                onClose();
                onSwitchToLiveVoice();
              }}
              title="Switch to real-time voice conversation"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#a82436] hover:bg-[#8d1d2d] text-white text-[11px] font-semibold cursor-pointer transition"
            >
              <AudioWaveform className="w-3.5 h-3.5" />
              Live Voice
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Aai-Xokhi chat"
              className="p-2 rounded-lg text-[#cfe0dd] hover:bg-[rgba(255,255,255,0.12)] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Role Persona, Language & Speed Controls */}
        <div className="px-4 py-3 bg-[#f4ece0] border-b border-[#e5dccd] space-y-2.5 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {ROLE_OPTIONS.map((role) => (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => setRolePersona(role.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-semibold cursor-pointer transition ${
                    rolePersona === role.id
                      ? 'bg-[#172a28] text-[#faf6ee]'
                      : 'bg-[#fffdf9] text-[#172a28] border border-[#e5dccd] hover:bg-[#faf6ee]'
                  }`}
                >
                  {role.icon}
                  {role.label[voiceLang]}
                </button>
              ))}
            </div>

            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleClearHistory}
                title="Clear conversation history"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#445956] hover:text-[#a82436] cursor-pointer px-2 py-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-1">
              {(
                [
                  { code: 'as-IN', label: 'অসমীয়া' },
                  { code: 'hi-IN', label: 'हिन्दी' },
                  { code: 'en-IN', label: 'English' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => onVoiceLangChange(opt.code)}
                  className={`px-2 py-1 rounded-md font-semibold cursor-pointer transition ${
                    voiceLang === opt.code
                      ? 'bg-[#a82436] text-white'
                      : 'bg-[#fffdf9] text-[#445956] border border-[#e5dccd]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setChatMode('general')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md font-semibold cursor-pointer transition ${
                  chatMode === 'general'
                    ? 'bg-[#0f6b63] text-white'
                    : 'bg-[#fffdf9] text-[#445956] border border-[#e5dccd]'
                }`}
              >
                <Sparkles className="w-3 h-3" />
                Balanced
              </button>
              <button
                type="button"
                onClick={() => setChatMode('fast')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md font-semibold cursor-pointer transition ${
                  chatMode === 'fast'
                    ? 'bg-[#b6842c] text-white'
                    : 'bg-[#fffdf9] text-[#445956] border border-[#e5dccd]'
                }`}
              >
                <Zap className="w-3 h-3" />
                Fast
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Multi-Turn Conversation Thread */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5">
          {messages.length === 0 ? (
            <div className="py-6 px-3 text-center space-y-4">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-[#ebf7f5] text-[#0f6b63] grid place-items-center">
                <MessageCircle className="w-6 h-6" />
              </div>
              <div>
                <div className="font-serif-display text-[18px] font-semibold text-[#172a28]">
                  {strings.chatWelcomeHeading}
                </div>
                <p className="text-[13px] text-[#445956] mt-1 max-w-sm mx-auto leading-relaxed">
                  {strings.chatWelcomeBody}
                </p>
              </div>

              <div className="space-y-2 text-left max-w-md mx-auto">
                {STARTER_PROMPTS[voiceLang].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => handleSendMessage(prompt)}
                    className="w-full text-left px-3.5 py-2.5 rounded-xl bg-[#faf6ee] hover:bg-[#f4ece0] border border-[#e5dccd] text-[13px] text-[#172a28] cursor-pointer transition"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-[14px] leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? 'bg-[#172a28] text-[#faf6ee]'
                        : 'bg-[#faf6ee] text-[#172a28] border border-[#e5dccd]'
                    }`}
                  >
                    {msg.text || (isStreaming ? 'Thinking...' : '')}
                  </div>
                  <div className="flex items-center gap-2 mt-1 px-1 text-[11px] text-[#667774]">
                    <span>{msg.time}</span>
                    {!isUser && msg.text.trim().length > 0 && (
                      <button
                        type="button"
                        onClick={() => handleToggleSpeakMessage(msg)}
                        className="inline-flex items-center gap-1 text-[#0f6b63] hover:text-[#0c564f] font-semibold cursor-pointer"
                      >
                        {speakingMsgId === msg.id ? (
                          <>
                            <VolumeX className="w-3.5 h-3.5" />
                            Stop
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5" />
                            Listen
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Composer */}
        <div className="px-4 py-3 bg-[#faf6ee] border-t border-[#e5dccd] space-y-2 shrink-0">
          {errorMsg && (
            <div className="text-[12px] text-[#a82436] bg-[#fdf2f3] border border-[#f2c6cc] px-3 py-2 rounded-lg">
              {errorMsg}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSendMessage(input);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              disabled={isStreaming}
              onChange={(e) => setInput(e.target.value)}
              placeholder={strings.chatInputPlaceholder}
              className="flex-1 px-3.5 py-2.5 text-[14px] bg-white border border-[#d8ccb8] rounded-xl disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isStreaming || !input.trim()}
              className="inline-flex items-center justify-center gap-1.5 bg-[#0f6b63] hover:bg-[#0c564f] disabled:opacity-50 text-white font-semibold px-4 py-2.5 rounded-xl cursor-pointer transition text-[13px]"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
