import { Patient, ProbeIssueCode, TriageAssessment, VoiceLangCode } from '../types';

export interface VoiceLanguageOption {
  code: VoiceLangCode;
  label: string;
  shortLabel: string;
}

const LANG_OPTION_LABELS: Record<VoiceLangCode, Record<VoiceLangCode, { label: string; shortLabel: string }>> = {
  'as-IN': {
    'as-IN': { label: 'অসমীয়া', shortLabel: 'অসমীয়া' },
    'hi-IN': { label: 'হিন্দী', shortLabel: 'হিন্দী' },
    'en-IN': { label: 'ইংৰাজী', shortLabel: 'ইংৰাজী' },
  },
  'hi-IN': {
    'as-IN': { label: 'असमिया', shortLabel: 'असमिया' },
    'hi-IN': { label: 'हिंदी', shortLabel: 'हिंदी' },
    'en-IN': { label: 'अंग्रेज़ी', shortLabel: 'अंग्रेज़ी' },
  },
  'en-IN': {
    'as-IN': { label: 'Assamese', shortLabel: 'Assamese' },
    'hi-IN': { label: 'Hindi', shortLabel: 'Hindi' },
    'en-IN': { label: 'English', shortLabel: 'English' },
  },
};

export function getVoiceLanguagesForUi(activeLang: VoiceLangCode): VoiceLanguageOption[] {
  const map = LANG_OPTION_LABELS[activeLang] || LANG_OPTION_LABELS['en-IN'];
  return (['as-IN', 'hi-IN', 'en-IN'] as VoiceLangCode[]).map((code) => ({
    code,
    label: map[code].label,
    shortLabel: map[code].shortLabel,
  }));
}

export const VOICE_LANGUAGES: VoiceLanguageOption[] = getVoiceLanguagesForUi('en-IN');

const SIMULATED_VOICE_SAMPLES: Record<VoiceLangCode, string[]> = {
  'as-IN': [
    'মাতৃৰ পুৱাৰ পৰা মৃদু মূৰৰ বিষ আৰু ভৰি ফুলা দেখা গৈছে। কেঁচুৱাৰ লৰচৰ স্বাভাৱিক আছে।',
    'প্ৰ’ব স্কেনত হৃদস্পন্দন স্পষ্টকৈ পোৱা গৈছে। পেটৰ বিষ বা ৰক্তস্ৰাৱ নাই।',
    'দুৰ্বলতা অনুভৱ কৰিছে, আইৰন টেবলেট নিয়মিতভাৱে খাই আছে।',
  ],
  'hi-IN': [
    'माता को सुबह से हल्का सिरदर्द और पैरों में सूजन है। बच्चे की हलचल सामान्य महसूस हो रही है।',
    'प्रोब जांच में धड़कन साफ सुनाई दी, पेट में तेज दर्द या रक्तस्राव नहीं है।',
    'चक्कर और थकान की शिकायत है, आयरन की गोली नियमित ली जा रही है।',
  ],
  'en-IN': [
    'Mother reports mild ankle swelling in the evening and occasional tiredness. Fetal kicks felt regularly after meals.',
    'Guided abdominal probe sweep completed smoothly; fetal heartbeat clearly audible, no bleeding or fluid leak reported.',
    'Complains of mild dizziness when standing up; advised hydration and hemoglobin recheck at HWC.',
  ],
};

export function getSimulatedVoiceNote(lang: VoiceLangCode, index: number): string {
  const list = SIMULATED_VOICE_SAMPLES[lang] || SIMULATED_VOICE_SAMPLES['en-IN'];
  return list[index % list.length];
}

// Browser SpeechRecognition type shim
export interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      0: { transcript: string };
    };
  };
}

export interface SpeechRecognitionErrorEventLike {
  error: string;
}

export interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

export function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function buildProbeAlertCue(
  issue: ProbeIssueCode,
  trimester: 1 | 2 | 3,
  plane: 'sagittal' | 'transverse',
  targetAngleDeg: number,
  lang: VoiceLangCode
): string {
  if (lang === 'as-IN') {
    switch (issue) {
      case 'tilt_wrong':
        return trimester === 1
          ? 'সাৱধান! প্ৰ’বৰ কোণ ভুল হৈছে। তলপেটৰ ফালে লাহে লাহে ২০ ডিগ্ৰী তললৈ হেলাওক।'
          : `সাৱধান! প্ৰ’বটো বেকা হৈছে। পেটৰ ছালত পোন ${targetAngleDeg} ডিগ্ৰীত স্থিৰকৈ ৰাখক।`;
      case 'notch_flipped':
        return plane === 'sagittal'
          ? 'সাৱধান! প্ৰ’বৰ ৰঙা চিন ভুল দিশত আছে। ৰঙা চিনটো মাতৃৰ মূৰৰ ফালে ঘূৰাওক।'
          : 'সাৱধান! প্ৰ’বৰ ৰঙা চিন ভুল দিশত আছে। ৰঙা চিনটো মাতৃৰ সোঁফালে ঘূৰাওক।';
      case 'air_gap':
        return 'সাৱধান! ছাল আৰু প্ৰ’বৰ মাজত বায়ু সোমাইছে। অলপ গৰম জেল বেছিকৈ লগাওক আৰু কোমল সমান স্পৰ্শ ৰাখক।';
      case 'off_center':
        return 'সাৱধান! শিশুটি পৰ্দাৰ কাষলৈ গৈছে। প্ৰ’বটো খুব লাহে লাহে মাজভাগলৈ স্লাইড কৰক।';
      case 'aligned':
      default:
        return 'বৰ ভাল! প্ৰ’ব সঠিক অৱস্থানত আছে। দুই ছেকেণ্ড হাত স্থিৰ ৰাখক।';
    }
  }

  if (lang === 'hi-IN') {
    switch (issue) {
      case 'tilt_wrong':
        return trimester === 1
          ? 'ध्यान दें! प्रोब का कोण सही नहीं है। निचले पेट की ओर धीरे से 20 डिग्री नीचे झुकाएं।'
          : `ध्यान दें! प्रोब तिरछा हो गया है। इसे पेट पर सीधा ${targetAngleDeg} डिग्री पर स्थिर रखें।`;
      case 'notch_flipped':
        return plane === 'sagittal'
          ? 'ध्यान दें! प्रोब का लाल निशान गलत दिशा में है। लाल निशान को माँ के सिर की तरफ घुमाएं।'
          : 'ध्यान दें! प्रोब का लाल निशान गलत दिशा में है। लाल निशान को माँ की दाईं तरफ घुमाएं।';
      case 'air_gap':
        return 'ध्यान दें! प्रोब के नीचे हवा आ गई है। थोड़ा और गर्म जेल लगाएं और हल्का बराबर संपर्क रखें।';
      case 'off_center':
        return 'ध्यान दें! शिशु स्क्रीन के किनारे चला गया है। प्रोब को धीरे-धीरे बीच की ओर सरकाएं।';
      case 'aligned':
      default:
        return 'बहुत बढ़िया! प्रोब बिल्कुल सही स्थिति में है। दो सेकंड हाथ स्थिर रखें।';
    }
  }

  switch (issue) {
    case 'tilt_wrong':
      return trimester === 1
        ? 'Probe angle alert. Tilt the probe gently 20 degrees downward behind the pubic bone.'
        : `Probe angle alert. Straighten your wrist and hold the probe upright at ${targetAngleDeg} degrees.`;
    case 'notch_flipped':
      return plane === 'sagittal'
        ? 'Marker notch alert. Turn the probe so the red notch points toward the mother’s head.'
        : 'Marker notch alert. Turn the probe so the red notch points toward the mother’s right side.';
    case 'air_gap':
      return 'Gel contact alert. Air gap detected under the probe. Add a little more warm gel and keep gentle even contact.';
    case 'off_center':
      return 'Centering alert. The baby has drifted to the edge. Glide the probe slowly back toward the middle.';
    case 'aligned':
    default:
      return 'Probe aligned. Hold your hand completely still for two seconds.';
  }
}

/**
 * Synthesizes a soft, unmistakable clinical audio chime via Web Audio API
 * so the ASHA worker hears probe alignment changes without looking away from the ultrasound screen.
 */
export function playProbeAlertTone(kind: 'alert' | 'aligned'): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes =
      kind === 'alert'
        ? [
            { freq: 660, start: 0, dur: 0.13, type: 'triangle' as OscillatorType, gain: 0.16 },
            { freq: 470, start: 0.16, dur: 0.18, type: 'triangle' as OscillatorType, gain: 0.18 },
          ]
        : [
            { freq: 523.25, start: 0, dur: 0.11, type: 'sine' as OscillatorType, gain: 0.13 },
            { freq: 659.25, start: 0.12, dur: 0.16, type: 'sine' as OscillatorType, gain: 0.14 },
          ];

    for (const n of notes) {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.type = n.type;
      osc.frequency.setValueAtTime(n.freq, now + n.start);

      gainNode.gain.setValueAtTime(0.001, now + n.start);
      gainNode.gain.exponentialRampToValueAtTime(n.gain, now + n.start + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start(now + n.start);
      osc.stop(now + n.start + n.dur + 0.02);
    }

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 600);
  } catch {
    // ignore Web Audio autoplay restrictions silently
  }
}

export function buildSpokenSummary(
  patient: Patient,
  assessment: TriageAssessment,
  audience: 'asha' | 'mother',
  emergencyNumber = '108',
  lang: VoiceLangCode = 'en-IN'
): string {
  if (lang === 'as-IN') {
    const riskAs =
      assessment.level === 'high'
        ? 'উচ্চ বিপদ'
        : assessment.level === 'medium'
          ? 'মধ্যম বিপদ'
          : 'কম বিপদ';

    if (audience === 'mother') {
      const nextStepAs =
        assessment.level === 'high'
          ? `অনুগ্ৰহ কৰি আজি পৰিয়াল আৰু আশা কৰ্মীৰ সৈতে চিকিৎসালয়লৈ যাওক। জৰুৰী অৱস্থাত ${emergencyNumber} নম্বৰত ফোন কৰক।`
          : assessment.level === 'medium'
            ? `অহা দুই দিনৰ ভিতৰত স্বাস্থ্য কেন্দ্ৰত চিকিৎসকক দেখা কৰক, নিয়মীয়াকৈ আইৰন টেবলেট খাওক আৰু শিশুৰ লৰচৰ লক্ষ্য কৰক।`
            : `আপোনাৰ পৰীক্ষা স্বাভাৱিক। নিয়মীয়া স্বাস্থ্য পৰীক্ষা চলাই যাওক, পুষ্টিকৰ খাদ্য খাওক আৰু পৰ্যাপ্ত জিৰণি লওক।`;

      return `নমস্কাৰ ${patient.name}। আপোনাৰ গৰ্ভকাল ${patient.weeks} সপ্তাহ। আপোনাৰ বিপদাশংকাৰ স্তৰ ${riskAs}। শিশুৰ হৃদস্পন্দন ${patient.heart} প্ৰতি মিনিটত। ${nextStepAs}`;
    }

    return `আই-স্কেন ফলাফল: ${patient.name}, ${patient.weeks} সপ্তাহ, গাঁও ${patient.village}। বিপদাশংকাৰ স্তৰ: ${riskAs}। হৃদস্পন্দন ${patient.heart} প্ৰতি মিনিটত। প্ৰয়োজন হ’লে চিকিৎসকৰ পৰামৰ্শ লওক বা ${emergencyNumber} এম্বুলেঞ্চ মাতক।`;
  }

  if (lang === 'hi-IN') {
    const riskHi =
      assessment.level === 'high'
        ? 'उच्च जोखिम'
        : assessment.level === 'medium'
          ? 'मध्यम जोखिम'
          : 'कम जोखिम';

    if (audience === 'mother') {
      const nextStepHi =
        assessment.level === 'high'
          ? `कृपया आज ही परिवार और आशा कार्यकर्ता के साथ रेफरल अस्पताल जाएं। आपातकाल में तुरंत ${emergencyNumber} पर कॉल करें।`
          : assessment.level === 'medium'
            ? `अगले दो दिनों के भीतर स्वास्थ्य केंद्र या डॉक्टर से जांच करवाएं, आयरन और कैल्शियम की गोलियां नियमित लें और शिशु की हलचल पर ध्यान दें।`
            : `आपकी जांच सामान्य है। नियमित प्रसव-पूर्व जांच जारी रखें, पौष्टिक भोजन करें और पर्याप्त आराम करें।`;

      return `नमस्कार ${patient.name}। आपका गर्भकाल ${patient.weeks} सप्ताह है। आपका जोखिम स्तर ${riskHi} है। शिशु की धड़कन ${patient.heart} प्रति मिनट है। ${nextStepHi}`;
    }

    return `आई-स्कैन रिपोर्ट: ${patient.name}, उम्र ${patient.age} वर्ष, ${patient.weeks} सप्ताह, गाँव ${patient.village}। जोखिम स्तर: ${riskHi}। शिशु की धड़कन ${patient.heart} प्रति मिनट। कृपया अनुशंसित अगले कदमों का पालन करें या आपात स्थिति में ${emergencyNumber} पर कॉल करें।`;
  }

  const riskWord =
    assessment.level === 'high'
      ? 'High Risk'
      : assessment.level === 'medium'
        ? 'Medium Risk'
        : 'Low Risk';

  if (audience === 'mother') {
    const planText = assessment.motherPlan.join(' ');
    return [
      `Hello ${patient.name}. This is your Aai-Scan maternal care summary at ${patient.weeks} weeks of pregnancy.`,
      `Your current triage risk level is ${riskWord}.`,
      `Your baby's heart rate is ${patient.heart} beats per minute and baby position is ${patient.presentation}.`,
      patient.dangerSigns.length > 0
        ? `Recorded warning signs: ${patient.dangerSigns.join(', ')}.`
        : 'No urgent danger signs are marked right now.',
      `Your next steps: ${planText}`,
      `In any emergency, call ${emergencyNumber} immediately.`,
    ].join(' ');
  }

  const reasonsText = assessment.reasons.slice(0, 3).join('. ');
  const stepsText = assessment.nextSteps.join(' ');

  return [
    `Aai-Scan triage readout for ${patient.name}, age ${patient.age}, ${patient.weeks} weeks pregnant from ${patient.village}.`,
    `Triage risk level: ${riskWord}.`,
    `Key findings: Fetal heart rate ${patient.heart} beats per minute, presentation ${patient.presentation}, placenta ${patient.placenta}, fluid ${patient.fluid}.`,
    `Risk factors: ${reasonsText}.`,
    `Recommended next steps: ${stepsText}`,
  ].join(' ');
}

let cachedVoices: SpeechSynthesisVoice[] = [];
let speechKeepAliveTimer: number | null = null;
let pendingSpeakTimer: number | null = null;

function refreshVoiceCache() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const list = window.speechSynthesis.getVoices();
  if (list && list.length > 0) {
    cachedVoices = list;
  }
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  refreshVoiceCache();
  window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoiceCache);
}

/**
 * Plays a gentle, ultra-low-latency tactile audio cue when tapping a voice button
 * so the user gets immediate audible confirmation without waiting for TTS/mic warmup.
 */
export function playVoiceTapTone(kind: 'start' | 'stop' = 'start'): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(kind === 'start' ? 587.33 : 440, now);
    osc.frequency.exponentialRampToValueAtTime(kind === 'start' ? 783.99 : 349.23, now + 0.08);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.09, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 220);
  } catch {
    // ignore Web Audio restrictions
  }
}

function clearSpeechTimers() {
  if (speechKeepAliveTimer !== null) {
    window.clearInterval(speechKeepAliveTimer);
    speechKeepAliveTimer = null;
  }
  if (pendingSpeakTimer !== null) {
    window.clearTimeout(pendingSpeakTimer);
    pendingSpeakTimer = null;
  }
}

export function stopSpeaking(): void {
  clearSpeechTimers();
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

function pickBestVoice(voices: SpeechSynthesisVoice[], lang: VoiceLangCode): SpeechSynthesisVoice | undefined {
  const lower = lang.toLowerCase();
  const prefix = lower.split('-')[0];

  const exact = voices.find((v) => v.lang.toLowerCase() === lower);
  if (exact) return exact;

  const sameLang = voices.find(
    (v) => v.lang.toLowerCase().startsWith(`${prefix}-`) || v.lang.toLowerCase() === prefix
  );
  if (sameLang) return sameLang;

  // Assamese shares script/phonetics closely with Bengali (bn-IN) when an as-IN TTS voice is not installed
  if (lang === 'as-IN') {
    const bnVoice = voices.find((v) => v.lang.toLowerCase().startsWith('bn'));
    if (bnVoice) return bnVoice;
    const hiVoice = voices.find((v) => v.lang.toLowerCase().startsWith('hi'));
    if (hiVoice) return hiVoice;
  }

  return (
    voices.find((v) => v.lang.toLowerCase() === 'en-in') ||
    voices.find((v) => v.lang.toLowerCase().startsWith('en-')) ||
    voices[0]
  );
}

export function speakText(
  text: string,
  rate: number,
  callbacks: {
    onStart?: () => void;
    onEnd?: () => void;
    onError?: (msg: string) => void;
  },
  lang: VoiceLangCode = 'en-IN'
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    const errByLang: Record<VoiceLangCode, string> = {
      'as-IN': 'এই ব্ৰাউজাৰত কণ্ঠস্বৰ পাঠ সমৰ্থিত নহয়।',
      'hi-IN': 'इस ब्राउज़र में आवाज़ वाचन समर्थित नहीं है।',
      'en-IN': 'Speech readout is not supported in this browser.',
    };
    callbacks.onError?.(errByLang[lang]);
    return false;
  }

  try {
    const synth = window.speechSynthesis;
    const wasActive = synth.speaking || synth.pending;
    clearSpeechTimers();
    synth.cancel();

    // Signal active state immediately so voice buttons flip with zero perceived lag
    callbacks.onStart?.();

    const dispatchUtterance = () => {
      refreshVoiceCache();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      utterance.rate = Math.min(1.3, Math.max(0.7, rate || 0.95));
      utterance.pitch = 1.0;

      const voices = cachedVoices.length > 0 ? cachedVoices : synth.getVoices();
      const preferred = pickBestVoice(voices, lang);
      if (preferred) {
        utterance.voice = preferred;
        utterance.lang = preferred.lang;
      }

      utterance.onstart = () => {
        callbacks.onStart?.();
      };
      utterance.onend = () => {
        clearSpeechTimers();
        callbacks.onEnd?.();
      };
      utterance.onerror = (ev) => {
        clearSpeechTimers();
        if (ev.error === 'interrupted' || ev.error === 'canceled') {
          callbacks.onEnd?.();
        } else {
          const playErrByLang: Record<VoiceLangCode, string> = {
            'as-IN': 'এই মুহূৰ্তত কণ্ঠস্বৰ বজাব পৰা নগ’ল।',
            'hi-IN': 'अभी आवाज़ नहीं चलाई जा सकी।',
            'en-IN': 'Unable to play audio readout right now.',
          };
          callbacks.onError?.(playErrByLang[lang]);
          callbacks.onEnd?.();
        }
      };

      synth.speak(utterance);

      // Keepalive prevents Chrome from pausing longer speech utterances after ~15s
      speechKeepAliveTimer = window.setInterval(() => {
        if (!synth.speaking) {
          clearSpeechTimers();
          return;
        }
        try {
          synth.resume();
        } catch {
          // ignore
        }
      }, 10000);
    };

    if (wasActive) {
      pendingSpeakTimer = window.setTimeout(dispatchUtterance, 30);
    } else {
      dispatchUtterance();
    }
    return true;
  } catch {
    clearSpeechTimers();
    const startErrByLang: Record<VoiceLangCode, string> = {
      'as-IN': 'কণ্ঠস্বৰ আৰম্ভ কৰিব পৰা নগ’ল।',
      'hi-IN': 'आवाज़ शुरू नहीं हो सकी।',
      'en-IN': 'Speech synthesis could not be started.',
    };
    callbacks.onError?.(startErrByLang[lang]);
    callbacks.onEnd?.();
    return false;
  }
}
