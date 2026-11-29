import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AudioWaveform,
  CheckCircle2,
  Mic,
  MicOff,
  Play,
  Plus,
  Save,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DANGER_SIGNS } from '../data/defaultPatients';
import { HERITAGE_IMAGES } from '../data/heritageImages';
import { AppSettings, Patient, VoiceLangCode } from '../types';
import { UI_STRINGS } from '../utils/i18n';
import { evaluateTriage } from '../utils/triage';
import {
  buildSpokenSummary,
  getSimulatedVoiceNote,
  getSpeechRecognitionCtor,
  speakText,
  SpeechRecognitionInstance,
  stopSpeaking,
  VOICE_LANGUAGES,
} from '../utils/voice';
import { UltrasoundCanvas } from './UltrasoundCanvas';

interface AshaTabProps {
  patients: Patient[];
  selectedId: number;
  settings: AppSettings;
  voiceLang: VoiceLangCode;
  onVoiceLangChange: (lang: VoiceLangCode) => void;
  onSelectPatient: (id: number) => void;
  onUpdatePatient: (updated: Patient, mode?: 'ashaUpdate' | 'doctorUpdate') => void;
  onAddPatient: (patient: Patient) => void;
  onNavigateMotherCard: () => void;
  onOpenLiveVoice: () => void;
}

const SCAN_STEPS = [
  {
    pct: 25,
    title: 'Step 1 of 4 — Lower Abdominal Sweep',
    desc: 'Apply gel gently and sweep above the pubic bone to check fetal presentation and placental edge.',
  },
  {
    pct: 55,
    title: 'Step 2 of 4 — Mid-Abdomen Biometry',
    desc: 'Hold probe steady at umbilicus level to estimate gestational age and amniotic fluid pockets.',
  },
  {
    pct: 85,
    title: 'Step 3 of 4 — Cardiac Activity Lock',
    desc: 'Angle slightly toward fetal chest to measure steady fetal heart rate (bpm).',
  },
  {
    pct: 100,
    title: 'Step 4 of 4 — Triage Assessment Ready',
    desc: 'Guided probe sweep complete. Review risk verdict, metrics, and read aloud instructions below.',
  },
];

async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not encode audio recording.'));
    reader.readAsDataURL(blob);
  });
}

export const AshaTab: React.FC<AshaTabProps> = ({
  patients,
  selectedId,
  settings,
  voiceLang,
  onVoiceLangChange,
  onSelectPatient,
  onUpdatePatient,
  onAddPatient,
  onNavigateMotherCard,
  onOpenLiveVoice,
}) => {
  const patient = patients.find((p) => p.id === selectedId) || patients[0];
  const strings = UI_STRINGS[voiceLang];

  // Add new mother form toggle
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAge, setNewAge] = useState('25');
  const [newWeeks, setNewWeeks] = useState('30');
  const [newVillage, setNewVillage] = useState('');
  const [newPhone, setNewPhone] = useState('');

  // Guided scan simulation state
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanStepIdx, setScanStepIdx] = useState(0);
  const [saveToast, setSaveToast] = useState('');
  const scanTimerRef = useRef<number | null>(null);

  // Voice Symptom & Probe Intake state (Web Speech API)
  const [isListening, setIsListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState('');
  const [simIndex, setSimIndex] = useState(0);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  // Gemini 3.5 Transcribe audio recording state
  const [isRecordingAi, setIsRecordingAi] = useState(false);
  const [isTranscribingAi, setIsTranscribingAi] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Voice Readout Summary state (speechSynthesis)
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechError, setSpeechError] = useState('');

  useEffect(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    setIsListening(false);
    setIsRecordingAi(false);
    setVoiceStatus('');
    stopSpeaking();
    setIsSpeaking(false);
    setSpeechError('');
    if (scanTimerRef.current) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    setIsScanning(false);
    setScanProgress(patient?.scanned ? 100 : 0);
    setScanStepIdx(patient?.scanned ? 3 : 0);
  }, [selectedId]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (scanTimerRef.current) {
        window.clearInterval(scanTimerRef.current);
      }
      stopSpeaking();
    };
  }, []);

  if (!patient) {
    return (
      <div className="bg-[#fffdf9] border border-[#e5dccd] rounded-2xl p-10 text-center">
        <h2 className="text-xl font-semibold mt-0">No mothers registered yet</h2>
        <p className="text-[#445956] text-sm">Add a maternal record to begin ASHA/ANM screening.</p>
      </div>
    );
  }

  const assessment = evaluateTriage(patient);
  const activeLangMeta = VOICE_LANGUAGES.find((l) => l.code === voiceLang);

  const totalMothers = patients.length;
  const highRiskCount = patients.filter((p) => evaluateTriage(p).level === 'high').length;
  const pendingReviewCount = patients.filter(
    (p) => p.doctorStatus === 'Pending' || p.doctorStatus === 'Urgent'
  ).length;
  const scannedCount = patients.filter((p) => p.scanned).length;

  const updateField = <K extends keyof Patient>(field: K, value: Patient[K]) => {
    onUpdatePatient({ ...patient, [field]: value }, 'ashaUpdate');
  };

  const toggleDangerSign = (sign: string) => {
    const exists = patient.dangerSigns.includes(sign);
    const nextSigns = exists
      ? patient.dangerSigns.filter((s) => s !== sign)
      : [...patient.dangerSigns, sign];
    onUpdatePatient({ ...patient, dangerSigns: nextSigns }, 'ashaUpdate');
  };

  const appendNoteToRemarks = (textToAppend: string) => {
    const clean = textToAppend.trim();
    if (!clean) return;
    const existing = patient.remarks.trim();
    const combined = existing ? `${existing}\n${clean}` : clean;
    onUpdatePatient({ ...patient, remarks: combined }, 'ashaUpdate');
  };

  const handleToggleMic = () => {
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      setVoiceStatus('Listening stopped.');
      return;
    }

    const SpeechRecognitionCtor = getSpeechRecognitionCtor();
    if (!SpeechRecognitionCtor) {
      setVoiceStatus(
        'Browser speech recognition is unavailable here. Use "Record & Transcribe (AI Audio)" or "Simulate Voice Input".'
      );
      return;
    }

    try {
      stopSpeaking();
      setIsSpeaking(false);

      const recognition = new SpeechRecognitionCtor();
      recognition.lang = voiceLang;
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;
      recognitionRef.current = recognition;

      let finalCaptured = '';

      recognition.onstart = () => {
        setIsListening(true);
        setVoiceStatus(
          `Listening in ${activeLangMeta?.shortLabel || voiceLang}... Speak symptoms or probe notes clearly.`
        );
      };

      recognition.onresult = (event) => {
        let interim = '';
        let finalizedChunk = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) {
            finalizedChunk += transcript;
          } else {
            interim += transcript;
          }
        }
        if (interim) {
          setVoiceStatus(`Hearing: "${interim.trim()}"`);
        }
        if (finalizedChunk.trim()) {
          finalCaptured += (finalCaptured ? ' ' : '') + finalizedChunk.trim();
          appendNoteToRemarks(`[Voice ${voiceLang}] ${finalizedChunk.trim()}`);
          setVoiceStatus(`Transcribed & saved to patient notes (${voiceLang}).`);
        }
      };

      recognition.onerror = (ev) => {
        setIsListening(false);
        recognitionRef.current = null;
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
          setVoiceStatus(
            'Microphone permission was blocked. Use "Simulate Voice Input" for an instant demo.'
          );
        } else if (ev.error === 'no-speech') {
          setVoiceStatus('No speech detected. Try speaking closer or use "Simulate Voice Input".');
        } else {
          setVoiceStatus(
            `Voice capture notice (${ev.error}). You can use AI Audio Record or Simulate Voice Input.`
          );
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
        if (!finalCaptured) {
          setVoiceStatus((prev) =>
            prev.startsWith('Listening') ? 'Voice session ended.' : prev
          );
        }
      };

      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceStatus('Could not start microphone. Please use "Simulate Voice Input".');
    }
  };

  // Gemini 3.5 Transcribe audio capture -> POST /api/transcribe
  const handleToggleGeminiTranscribe = async () => {
    if (isTranscribingAi) return;

    if (isRecordingAi && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecordingAi(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setVoiceStatus('Audio recording is not supported in this browser. Use Simulate Voice Input.');
      return;
    }

    try {
      stopSpeaking();
      setIsSpeaking(false);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        audioChunksRef.current = [];

        if (blob.size < 200) {
          setVoiceStatus('Recording was too short. Please hold and speak clearly.');
          return;
        }

        setIsTranscribingAi(true);
        setVoiceStatus(strings.transcribingGemini);

        try {
          const audioBase64 = await blobToBase64(blob);
          const res = await fetch('/api/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64,
              mimeType: blob.type || 'audio/webm',
              language: voiceLang,
            }),
          });
          const data = (await res.json()) as { text?: string; error?: string };
          if (!res.ok) {
            throw new Error(data.error || 'Transcription request failed.');
          }
          if (data.text && data.text.trim()) {
            appendNoteToRemarks(`[AI Audio ${voiceLang}] ${data.text.trim()}`);
            setVoiceStatus(`AI transcription saved to notes (${voiceLang}).`);
          } else {
            setVoiceStatus('No clear speech detected in recording. Please try again.');
          }
        } catch (err) {
          setVoiceStatus(
            err instanceof Error ? err.message : 'Unable to transcribe audio right now.'
          );
        } finally {
          setIsTranscribingAi(false);
        }
      };

      recorder.start();
      setIsRecordingAi(true);
      setVoiceStatus(
        `Recording ${activeLangMeta?.shortLabel || voiceLang} audio... Click Stop to transcribe.`
      );
    } catch {
      setIsRecordingAi(false);
      setVoiceStatus(
        'Microphone permission blocked. Use "Simulate Voice Input" to test instantly.'
      );
    }
  };

  const handleSimulateVoice = () => {
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
    }
    const sample = getSimulatedVoiceNote(voiceLang, simIndex);
    setSimIndex((prev) => prev + 1);
    appendNoteToRemarks(`[Simulated Voice ${voiceLang}] ${sample}`);
    setVoiceStatus(
      `Simulated ${activeLangMeta?.shortLabel || voiceLang} voice note added and saved.`
    );
  };

  const handleSaveClinical = () => {
    const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const nextTimeline = [
      {
        time: `Today, ${nowLabel}`,
        text: `Clinical notes saved (BP ${patient.bp || '—'}, Hb ${patient.hb || '—'} g/dL, ${patient.dangerSigns.length} warning sign${patient.dangerSigns.length === 1 ? '' : 's'}).`,
      },
      ...patient.timeline,
    ].slice(0, 12);

    onUpdatePatient({ ...patient, timeline: nextTimeline }, 'ashaUpdate');
    setSaveToast('Clinical details & voice notes saved.');
    window.setTimeout(() => setSaveToast(''), 2800);
  };

  const handleRunGuidedScan = () => {
    if (isScanning) return;
    stopSpeaking();
    setIsSpeaking(false);

    setIsScanning(true);
    setScanProgress(10);
    setScanStepIdx(0);

    let step = 0;
    scanTimerRef.current = window.setInterval(() => {
      step += 1;
      if (step < SCAN_STEPS.length) {
        setScanStepIdx(step);
        setScanProgress(SCAN_STEPS[step].pct);
      }

      if (step >= SCAN_STEPS.length - 1) {
        if (scanTimerRef.current) {
          window.clearInterval(scanTimerRef.current);
          scanTimerRef.current = null;
        }
        setIsScanning(false);
        const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const computed = evaluateTriage(patient);
        const updatedPatient: Patient = {
          ...patient,
          scanned: true,
          lastScanTime: `Today, ${nowLabel}`,
          doctorStatus:
            computed.level === 'high'
              ? 'Urgent'
              : patient.doctorStatus === 'Reviewed'
                ? 'Reviewed'
                : 'Pending',
          timeline: [
            {
              time: `Today, ${nowLabel}`,
              text: `Guided scan finished — ${computed.badgeText} (${patient.presentation}, FHR ${patient.heart} bpm).`,
            },
            ...patient.timeline,
          ].slice(0, 12),
        };
        onUpdatePatient(updatedPatient, 'ashaUpdate');
      }
    }, 850);
  };

  const handleToggleReadAloud = () => {
    setSpeechError('');
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }

    const summary = buildSpokenSummary(
      patient,
      assessment,
      'asha',
      settings.emergencyNumber,
      voiceLang
    );
    setIsSpeaking(true);
    speakText(
      summary,
      settings.speechRate,
      {
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
        onError: (msg) => {
          setIsSpeaking(false);
          setSpeechError(msg);
        },
      },
      voiceLang
    );
  };

  const handleCreateMother = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newVillage.trim()) return;
    const wk = Math.min(42, Math.max(8, parseInt(newWeeks, 10) || 28));
    const ageVal = Math.min(50, Math.max(16, parseInt(newAge, 10) || 24));
    const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const created: Patient = {
      id: Date.now(),
      name: newName.trim(),
      age: ageVal,
      weeks: wk,
      village: newVillage.trim(),
      phone: newPhone.trim(),
      bp: '120/80',
      weight: '55',
      hb: '10.8',
      heart: 142,
      presentation: 'Cephalic',
      ega: `${wk}w 0d`,
      placenta: 'Anterior',
      fluid: 'Normal',
      dangerSigns: [],
      remarks: '',
      scanned: false,
      lastScanTime: '',
      doctorStatus: 'Pending',
      doctorNotes: '',
      timeline: [
        {
          time: `Today, ${nowLabel}`,
          text: `Registered at ${settings.facilityName} by ${settings.workerName}.`,
        },
      ],
    };

    onAddPatient(created);
    setNewName('');
    setNewVillage('');
    setNewPhone('');
    setShowAddForm(false);
  };

  const riskTextClass = (level: 'low' | 'medium' | 'high') =>
    level === 'high'
      ? 'text-[#a82436]'
      : level === 'medium'
        ? 'text-[#9a6312]'
        : 'text-[#0f6b63]';

  const verdictStyle =
    assessment.level === 'high'
      ? 'bg-[#fdf2f3] border border-[#f2c6cc] text-[#7c1927]'
      : assessment.level === 'medium'
        ? 'bg-[#fbf4e4] border border-[#ebd4a4] text-[#7a4d0c]'
        : 'bg-[#ebf7f5] border border-[#b9e2dc] text-[#0c534d]';

  const currentStep = SCAN_STEPS[scanStepIdx] || SCAN_STEPS[0];

  return (
    <div className="space-y-6">
      {/* Artistic ASHA Field Intro with Assam Courtyard Care Photo */}
      <section className="bg-[#fffdf9] border border-[#e5dccd] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 p-6 md:p-7 flex flex-col justify-center">
          <div className="text-[11px] uppercase tracking-[0.16em] font-semibold text-[#a82436]">
            {settings.facilityName} • {settings.workerName}
          </div>
          <h2 className="text-[28px] md:text-[34px] font-semibold tracking-tight leading-[1.15] mt-1.5 mb-2 text-[#172a28]">
            {strings.ashaTitle}
          </h2>
          <p className="text-[#445956] text-[14px] leading-relaxed m-0 max-w-2xl">
            {strings.ashaSubtitle}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-5 border-t border-[#efe7d8]">
            <div>
              <div className="font-mono-vitals text-[26px] font-semibold text-[#172a28]">
                {totalMothers}
              </div>
              <div className="text-[12px] text-[#445956]">Registered Mothers</div>
            </div>
            <div>
              <div className="font-mono-vitals text-[26px] font-semibold text-[#a82436]">
                {highRiskCount}
              </div>
              <div className="text-[12px] text-[#445956]">High-Risk Alerts</div>
            </div>
            <div>
              <div className="font-mono-vitals text-[26px] font-semibold text-[#b6842c]">
                {pendingReviewCount}
              </div>
              <div className="text-[12px] text-[#445956]">Doctor Queue</div>
            </div>
            <div>
              <div className="font-mono-vitals text-[26px] font-semibold text-[#0f6b63]">
                {scannedCount}
              </div>
              <div className="text-[12px] text-[#445956]">Scans Done</div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[210px] bg-[#e9dfd0]">
          <img
            src={HERITAGE_IMAGES.ashaCare}
            alt="Assamese ASHA health worker caring for an expectant mother in a sunlit courtyard"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#172a28]/85 via-[#172a28]/40 to-transparent p-4 flex items-end justify-between gap-2">
            <span className="text-[12px] text-[#faf6ee]/95 font-medium">
              {strings.cardHeritage2Title}
            </span>
            <button
              type="button"
              onClick={onOpenLiveVoice}
              className="inline-flex items-center gap-1.5 bg-[#faf6ee] hover:bg-white text-[#172a28] text-[12px] font-semibold px-3 py-1.5 rounded-lg cursor-pointer transition shrink-0"
            >
              <AudioWaveform className="w-3.5 h-3.5 text-[#a82436]" />
              Aai-Xokhi Live
            </button>
          </div>
        </div>
      </section>

      {/* Main Two-Column Screening Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Left Column: Catchment Registry + Guided Probe Scan + Triage Result */}
        <div className="space-y-6">
          {/* Patient Registry Card */}
          <div className="bg-[#fffdf9] border border-[#e5dccd] p-5 md:p-6 rounded-2xl">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="m-0 text-[19px] font-semibold text-[#172a28]">
                  Mothers in Catchment
                </h3>
                <p className="text-[#445956] text-[13px] m-0 mt-0.5">
                  Select a mother to record symptoms or run a guided sweep
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddForm((prev) => !prev)}
                className="inline-flex items-center gap-1.5 bg-[#0f6b63] hover:bg-[#0c564f] text-white font-semibold text-[13px] px-3.5 py-2.5 rounded-xl cursor-pointer transition"
              >
                <Plus className="w-4 h-4" />
                {showAddForm ? 'Cancel' : 'Add Mother'}
              </button>
            </div>

            {showAddForm && (
              <form
                onSubmit={handleCreateMother}
                className="bg-[#faf6ee] border border-[#e5dccd] rounded-xl p-4 mb-4 space-y-2.5"
              >
                <div className="font-semibold text-[14px] text-[#172a28]">Register New Mother</div>
                <div>
                  <label className="font-semibold text-[12px] block text-[#445956]">Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Pranita Devi"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full p-2.5 border border-[#d8ccb8] rounded-xl mt-1 bg-white text-[14px]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-[12px] block text-[#445956]">
                      Age (yrs)
                    </label>
                    <input
                      type="number"
                      min={16}
                      max={50}
                      value={newAge}
                      onChange={(e) => setNewAge(e.target.value)}
                      className="w-full p-2.5 border border-[#d8ccb8] rounded-xl mt-1 bg-white text-[14px] font-mono-vitals"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-[12px] block text-[#445956]">
                      Gestation (wks)
                    </label>
                    <input
                      type="number"
                      min={8}
                      max={42}
                      value={newWeeks}
                      onChange={(e) => setNewWeeks(e.target.value)}
                      className="w-full p-2.5 border border-[#d8ccb8] rounded-xl mt-1 bg-white text-[14px] font-mono-vitals"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-[12px] block text-[#445956]">Village</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., Jagiroad"
                      value={newVillage}
                      onChange={(e) => setNewVillage(e.target.value)}
                      className="w-full p-2.5 border border-[#d8ccb8] rounded-xl mt-1 bg-white text-[14px]"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-[12px] block text-[#445956]">Phone</label>
                    <input
                      type="text"
                      placeholder="10-digit mobile"
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      className="w-full p-2.5 border border-[#d8ccb8] rounded-xl mt-1 bg-white text-[14px] font-mono-vitals"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full bg-[#0f6b63] hover:bg-[#0c564f] text-white font-semibold py-2.5 px-4 rounded-xl cursor-pointer"
                >
                  Save Mother Record
                </button>
              </form>
            )}

            <div className="divide-y divide-[#efe7d8] border-t border-[#efe7d8]">
              {patients.map((p) => {
                const t = evaluateTriage(p);
                const isSelected = p.id === patient.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectPatient(p.id)}
                    className={`w-full text-left flex justify-between items-center gap-3 py-3.5 px-3.5 transition cursor-pointer ${
                      isSelected
                        ? 'bg-[#ebf7f5] border-l-4 border-[#0f6b63]'
                        : 'hover:bg-[#faf6ee]'
                    }`}
                  >
                    <div>
                      <div className="text-[15px] font-semibold text-[#172a28]">{p.name}</div>
                      <div className="text-[12px] text-[#445956] mt-0.5 font-mono-vitals">
                        {p.age}y • {p.weeks}w • {p.village}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className={`text-[12px] font-bold ${riskTextClass(t.level)}`}>
                        {t.badgeText}
                      </div>
                      <div className="text-[11px] text-[#445956] mt-0.5">{p.doctorStatus}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Guided Probe Sweep + Triage Result Panel */}
          <div className="bg-[#fffdf9] border border-[#e5dccd] p-5 md:p-6 rounded-2xl">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="m-0 text-[19px] font-semibold text-[#172a28]">
                  Guided Probe Sweep
                </h3>
                <p className="text-[#445956] text-[13px] m-0 mt-0.5">
                  Patient: <strong className="text-[#172a28]">{patient.name}</strong> ({patient.weeks}w)
                </p>
              </div>
              <span className="text-[12px] font-semibold text-[#0f6b63]">
                {patient.scanned ? 'Scan Ready' : 'Not Scanned'}
              </span>
            </div>

            <UltrasoundCanvas patient={patient} isScanning={isScanning} progress={scanProgress} />

            <div className="p-4 bg-[#faf6ee] border border-[#e5dccd] rounded-xl my-3.5">
              <strong className="block text-[#0f6b63] text-[15px] mb-1">
                {isScanning
                  ? currentStep.title
                  : patient.scanned
                    ? 'Guided Sweep Completed'
                    : 'Ready to Begin Guided Sweep'}
              </strong>
              <p className="m-0 text-[13px] text-[#445956]">
                {isScanning
                  ? currentStep.desc
                  : patient.scanned
                    ? `Last scan: ${patient.lastScanTime || 'Recorded'}. Repeat sweep or listen to spoken instructions below.`
                    : 'Tap "Run Guided Scan" to walk through the 4-step abdominal sweep and generate triage guidance.'}
              </p>
            </div>

            <div className="h-2 bg-[#ebe2d2] rounded-full overflow-hidden mb-4">
              <div
                className="h-full bg-[#0f6b63] transition-all duration-300"
                style={{ width: `${scanProgress}%` }}
              />
            </div>

            <button
              type="button"
              disabled={isScanning}
              onClick={handleRunGuidedScan}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#0f6b63] hover:bg-[#0c564f] disabled:opacity-65 text-white font-semibold text-[15px] py-3 px-4 rounded-xl cursor-pointer transition mb-4"
            >
              {isScanning ? (
                <>
                  <Activity className="w-5 h-5 animate-pulse" />
                  Scanning Sweep in Progress... ({scanProgress}%)
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  {patient.scanned ? 'Re-run Guided Scan' : 'Run Guided Scan'}
                </>
              )}
            </button>

            {/* Triage Result Panel (#resultPanel) */}
            <div id="resultPanel">
              <div className={`p-4 rounded-xl mb-4 ${verdictStyle}`}>
                <div className="font-semibold text-[16px] mb-1.5">{assessment.title}</div>
                <ul className="m-0 pl-5 text-[13px] space-y-1">
                  {assessment.reasons.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>

              {/* 4 Scan Metrics */}
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="bg-[#faf6ee] border border-[#e5dccd] rounded-xl p-3">
                  <small className="block text-[#445956] mb-0.5 text-[12px]">Fetal Heart Rate</small>
                  <strong className="text-[16px] text-[#172a28] font-mono-vitals">
                    {patient.heart} bpm
                  </strong>
                </div>
                <div className="bg-[#faf6ee] border border-[#e5dccd] rounded-xl p-3">
                  <small className="block text-[#445956] mb-0.5 text-[12px]">Presentation</small>
                  <strong className="text-[16px] text-[#172a28]">{patient.presentation}</strong>
                </div>
                <div className="bg-[#faf6ee] border border-[#e5dccd] rounded-xl p-3">
                  <small className="block text-[#445956] mb-0.5 text-[12px]">Est. Gestation</small>
                  <strong className="text-[16px] text-[#172a28] font-mono-vitals">
                    {patient.ega}
                  </strong>
                </div>
                <div className="bg-[#faf6ee] border border-[#e5dccd] rounded-xl p-3">
                  <small className="block text-[#445956] mb-0.5 text-[12px]">Placenta & Fluid</small>
                  <strong className="text-[16px] text-[#172a28]">
                    {patient.placenta} • {patient.fluid}
                  </strong>
                </div>
              </div>

              {/* Recommended Next Steps + Read Aloud */}
              <div className="bg-[#faf6ee] border border-[#e5dccd] rounded-xl p-4">
                <div className="font-semibold text-[14px] text-[#172a28] mb-2">
                  Recommended Next Steps (ASHA / ANM)
                </div>
                <ol className="m-0 pl-5 text-[13px] text-[#354845] space-y-1.5">
                  {assessment.nextSteps.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ol>

                <button
                  type="button"
                  onClick={handleToggleReadAloud}
                  className={`w-full mt-3.5 inline-flex items-center justify-center gap-2 text-white font-semibold py-3 px-4 rounded-xl cursor-pointer transition ${
                    isSpeaking
                      ? 'bg-[#b6842c] hover:bg-[#996d22]'
                      : 'bg-[#172a28] hover:bg-[#233f3c]'
                  }`}
                >
                  {isSpeaking ? (
                    <>
                      <VolumeX className="w-5 h-5" />
                      Stop Reading
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-5 h-5" />
                      Read Aloud Instructions ({activeLangMeta?.shortLabel || voiceLang})
                    </>
                  )}
                </button>
                {speechError && (
                  <div className="text-[12px] text-[#a82436] mt-2">{speechError}</div>
                )}
              </div>

              <button
                type="button"
                onClick={onNavigateMotherCard}
                className="w-full mt-3 bg-[#f4ece0] hover:bg-[#eadcc7] text-[#172a28] font-semibold py-2.5 px-4 rounded-xl cursor-pointer text-[14px] transition"
              >
                Open Mother’s Card Summary →
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Clinical Intake, Danger Signs & Voice Symptom Intake */}
        <div className="bg-[#fffdf9] border border-[#e5dccd] p-5 md:p-6 rounded-2xl">
          <div className="flex items-start justify-between gap-2 pb-4 border-b border-[#efe7d8] mb-4">
            <div>
              <h3 className="m-0 text-[20px] font-semibold text-[#172a28]">
                Clinical Intake — {patient.name}
              </h3>
              <p className="text-[#445956] text-[13px] m-0 mt-0.5 font-mono-vitals">
                {patient.village} • {patient.age} yrs • {patient.weeks} weeks
              </p>
            </div>
            <span className={`text-[13px] font-bold ${riskTextClass(assessment.level)}`}>
              {assessment.badgeText}
            </span>
          </div>

          {/* Vitals Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-4">
            <div>
              <label htmlFor="bp" className="font-semibold text-[12px] text-[#445956] block">
                Blood Pressure (mmHg)
              </label>
              <input
                id="bp"
                type="text"
                placeholder="e.g., 126/82"
                value={patient.bp}
                onChange={(e) => updateField('bp', e.target.value)}
                className="w-full p-2.5 border border-[#d8ccb8] rounded-xl mt-1 bg-white font-mono-vitals"
              />
            </div>
            <div>
              <label htmlFor="hb" className="font-semibold text-[12px] text-[#445956] block">
                Hemoglobin (g/dL)
              </label>
              <input
                id="hb"
                type="text"
                placeholder="e.g., 10.2"
                value={patient.hb}
                onChange={(e) => updateField('hb', e.target.value)}
                className="w-full p-2.5 border border-[#d8ccb8] rounded-xl mt-1 bg-white font-mono-vitals"
              />
            </div>
            <div>
              <label htmlFor="weight" className="font-semibold text-[12px] text-[#445956] block">
                Weight (kg)
              </label>
              <input
                id="weight"
                type="text"
                placeholder="e.g., 58"
                value={patient.weight}
                onChange={(e) => updateField('weight', e.target.value)}
                className="w-full p-2.5 border border-[#d8ccb8] rounded-xl mt-1 bg-white font-mono-vitals"
              />
            </div>
            <div>
              <label htmlFor="phone" className="font-semibold text-[12px] text-[#445956] block">
                Family Contact Phone
              </label>
              <input
                id="phone"
                type="text"
                placeholder="e.g., 98541-22014"
                value={patient.phone}
                onChange={(e) => updateField('phone', e.target.value)}
                className="w-full p-2.5 border border-[#d8ccb8] rounded-xl mt-1 bg-white font-mono-vitals"
              />
            </div>
          </div>

          {/* Probe Observations */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-4 border-t border-[#efe7d8] mb-5">
            <div>
              <label htmlFor="weeksEdit" className="font-semibold text-[12px] text-[#445956] block">
                Gestation Period (weeks)
              </label>
              <input
                id="weeksEdit"
                type="number"
                min={8}
                max={42}
                value={patient.weeks}
                onChange={(e) => {
                  const wk = Math.min(42, Math.max(8, parseInt(e.target.value, 10) || 8));
                  onUpdatePatient({ ...patient, weeks: wk, ega: `${wk}w 0d` }, 'ashaUpdate');
                }}
                className="w-full p-2.5 border border-[#d8ccb8] rounded-xl mt-1 bg-white font-mono-vitals"
              />
            </div>
            <div>
              <label htmlFor="egaEdit" className="font-semibold text-[12px] text-[#445956] block">
                Est. Gestation (EGA)
              </label>
              <input
                id="egaEdit"
                type="text"
                placeholder="e.g., 20w 2d"
                value={patient.ega}
                onChange={(e) => updateField('ega', e.target.value)}
                className="w-full p-2.5 border border-[#d8ccb8] rounded-xl mt-1 bg-white font-mono-vitals"
              />
            </div>
            <div>
              <label htmlFor="heart" className="font-semibold text-[12px] text-[#445956] block">
                Fetal Heart Rate (bpm)
              </label>
              <input
                id="heart"
                type="number"
                min={80}
                max={210}
                value={patient.heart}
                onChange={(e) => updateField('heart', parseInt(e.target.value, 10) || 140)}
                className="w-full p-2.5 border border-[#d8ccb8] rounded-xl mt-1 bg-white font-mono-vitals"
              />
            </div>
            <div>
              <label
                htmlFor="presentation"
                className="font-semibold text-[12px] text-[#445956] block"
              >
                Fetal Presentation
              </label>
              <select
                id="presentation"
                value={patient.presentation}
                onChange={(e) =>
                  updateField('presentation', e.target.value as Patient['presentation'])
                }
                className="w-full p-2.5 border border-[#d8ccb8] rounded-xl mt-1 bg-white"
              >
                <option value="Cephalic">Cephalic (Head down)</option>
                <option value="Breech">Breech</option>
                <option value="Transverse">Transverse</option>
              </select>
            </div>
            <div>
              <label htmlFor="placenta" className="font-semibold text-[12px] text-[#445956] block">
                Placenta Position
              </label>
              <select
                id="placenta"
                value={patient.placenta}
                onChange={(e) => updateField('placenta', e.target.value as Patient['placenta'])}
                className="w-full p-2.5 border border-[#d8ccb8] rounded-xl mt-1 bg-white"
              >
                <option value="Anterior">Anterior</option>
                <option value="Posterior">Posterior</option>
                <option value="Low-lying">Low-lying</option>
              </select>
            </div>
            <div>
              <label htmlFor="fluid" className="font-semibold text-[12px] text-[#445956] block">
                Amniotic Fluid
              </label>
              <select
                id="fluid"
                value={patient.fluid}
                onChange={(e) => updateField('fluid', e.target.value as Patient['fluid'])}
                className="w-full p-2.5 border border-[#d8ccb8] rounded-xl mt-1 bg-white"
              >
                <option value="Normal">Normal</option>
                <option value="Low">Low</option>
                <option value="High">High</option>
              </select>
            </div>
          </div>

          {/* Danger Signs Checklist */}
          <div className="mb-5">
            <label className="font-semibold text-[13px] text-[#172a28] block mb-2">
              Maternal Danger Signs Checklist
            </label>
            <div className="bg-[#fdf2f3] border border-[#f2c6cc] p-4 rounded-xl text-[#6e1a26] space-y-2.5">
              {DANGER_SIGNS.map((sign) => {
                const checked = patient.dangerSigns.includes(sign);
                return (
                  <label
                    key={sign}
                    className="flex items-start gap-2.5 font-normal text-[13px] cursor-pointer select-none"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleDangerSign(sign)}
                      className="w-4 h-4 mt-0.5 accent-[#a82436] shrink-0"
                    />
                    <span className={checked ? 'font-bold text-[#a82436]' : ''}>{sign}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Voice Symptom & Probe Intake (Web Speech API + Gemini Audio Transcribe + Demo Sim) */}
          <div className="mb-4">
            <label htmlFor="remarks" className="font-semibold text-[13px] text-[#172a28] block">
              Patient Symptoms & Probe Notes
            </label>

            <div className="bg-[#ebf7f5] border border-[#b9e2dc] rounded-xl p-4 my-2 space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[12px] font-bold text-[#0c534d]">
                  Voice Symptom & Probe Intake (Assamese / Hindi / English)
                </span>
                <select
                  aria-label="Select voice language"
                  value={voiceLang}
                  onChange={(e) => onVoiceLangChange(e.target.value as VoiceLangCode)}
                  className="px-2.5 py-1.5 border border-[#b9e2dc] rounded-lg bg-white text-[12px] font-semibold text-[#172a28]"
                >
                  {VOICE_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleToggleMic}
                  className={`inline-flex items-center justify-center gap-2 text-white font-semibold text-[13px] py-2.5 px-3.5 rounded-xl cursor-pointer transition ${
                    isListening
                      ? 'bg-[#a82436] animate-pulse-mic'
                      : 'bg-[#172a28] hover:bg-[#233f3c]'
                  }`}
                >
                  {isListening ? (
                    <>
                      <MicOff className="w-4 h-4 shrink-0" />
                      Stop Listening...
                    </>
                  ) : (
                    <>
                      <Mic className="w-4 h-4 shrink-0" />
                      Speak Symptoms (Browser Mic)
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={isTranscribingAi}
                  onClick={handleToggleGeminiTranscribe}
                  className={`inline-flex items-center justify-center gap-2 text-white font-semibold text-[13px] py-2.5 px-3.5 rounded-xl cursor-pointer transition disabled:opacity-60 ${
                    isRecordingAi
                      ? 'bg-[#a82436] animate-pulse-mic'
                      : 'bg-[#0f6b63] hover:bg-[#0c564f]'
                  }`}
                >
                  {isRecordingAi ? (
                    <>
                      <Square className="w-3.5 h-3.5 shrink-0 fill-current" />
                      {strings.stopGeminiBtn}
                    </>
                  ) : (
                    <>
                      <AudioWaveform className="w-4 h-4 shrink-0" />
                      {isTranscribingAi ? strings.transcribingGemini : strings.recordGeminiBtn}
                    </>
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={handleSimulateVoice}
                className="w-full inline-flex items-center justify-center gap-1.5 bg-[#fffdf9] hover:bg-[#faf6ee] border border-[#b9e2dc] text-[#172a28] font-semibold text-[13px] py-2 px-3 rounded-xl cursor-pointer transition"
              >
                <Sparkles className="w-4 h-4 shrink-0 text-[#b6842c]" />
                Simulate Voice Input ({activeLangMeta?.shortLabel || voiceLang})
              </button>

              <div
                role="status"
                aria-live="polite"
                className="text-[12px] text-[#354845] min-h-[18px]"
              >
                {voiceStatus ||
                  'Dictate with the browser microphone, record AI audio, or simulate a voice note to append language-tagged symptoms below.'}
              </div>
            </div>

            <textarea
              id="remarks"
              rows={4}
              placeholder="Type or speak maternal symptoms, fetal movement updates, or probe observations..."
              value={patient.remarks}
              onChange={(e) => updateField('remarks', e.target.value)}
              className="w-full p-3 border border-[#d8ccb8] rounded-xl mt-1 bg-white text-[14px] leading-relaxed"
            />
          </div>

          <button
            type="button"
            onClick={handleSaveClinical}
            className="w-full inline-flex items-center justify-center gap-2 bg-[#0f6b63] hover:bg-[#0c564f] text-white font-semibold py-3 px-4 rounded-xl cursor-pointer transition"
          >
            <Save className="w-4 h-4" />
            Save Clinical Notes
          </button>

          {saveToast && (
            <div className="mt-3 flex items-center gap-2 text-[13px] font-semibold text-[#0c534d] bg-[#ebf7f5] border border-[#b9e2dc] px-3.5 py-2.5 rounded-xl">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {saveToast}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
