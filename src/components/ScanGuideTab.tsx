import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AudioWaveform,
  BellRing,
  CalendarPlus,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Copy,
  Eye,
  EyeOff,
  FileCheck2,
  Headphones,
  Loader2,
  MessageCircle,
  Mic,
  MicOff,
  Plus,
  Send,
  Sparkles,
  Stethoscope,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DANGER_SIGNS } from '../data/defaultPatients';
import { getAssignedDoctorForPatient } from '../data/doctors';
import {
  AppSettings,
  LinkedAshaReport,
  Patient,
  ProbeAlignmentState,
  ProbeIssueCode,
  ScanAssistResponse,
  VoiceLangCode,
} from '../types';
import {
  localizeDoctor,
  localizePatientDisplay,
  localizePatientNameById,
  translateDoctorStatus,
  translateFluid,
  translatePresentation,
  UI_STRINGS,
} from '../utils/i18n';
import {
  buildLinkedAshaReport,
  buildWhatsappReportMessage,
  buildWhatsappShareUrl,
  formatWhatsappDisplay,
} from '../utils/reports';
import { evaluateTriage, translateDangerSign } from '../utils/triage';
import {
  buildSpokenSummary,
  getSpeechRecognitionCtor,
  playVoiceTapTone,
  speakText,
  SpeechRecognitionInstance,
  stopSpeaking,
} from '../utils/voice';
import { ProbeDiagram } from './ProbeDiagram';
import {
  getTargetAngleForTrimester,
  getTrimesterFromWeeks,
  ProbeOrientationOverlay,
  ProbePlane,
  TrimesterId,
} from './ProbeOrientationOverlay';
import { UltrasoundCanvas, UltrasoundCanvasHandle } from './UltrasoundCanvas';

interface ScanGuideTabProps {
  patients: Patient[];
  selectedId: number;
  settings: AppSettings;
  voiceLang: VoiceLangCode;
  probeAlignment: ProbeAlignmentState;
  onProbeAlignmentChange: (next: ProbeAlignmentState) => void;
  audioAlertsOpen: boolean;
  onOpenAudioOnlyAlerts: () => void;
  onSelectPatient: (id: number) => void;
  onUpdatePatient: (updated: Patient, mode?: 'ashaUpdate' | 'doctorUpdate') => void;
  onAddPatient: (patient: Patient) => void;
  onNavigateTab: (tab: 'appointments' | 'mother' | 'doctor') => void;
  onOpenLiveVoice: () => void;
  linkedReports: LinkedAshaReport[];
  onDispatchLinkedReport: (report: LinkedAshaReport, updatedPatient: Patient) => void;
  onMarkWhatsappSent: (reportId: string) => void;
}

interface StepMeta {
  num: number;
  spokenGuide: Record<VoiceLangCode, string>;
  defaultProbeAction: Record<VoiceLangCode, string>;
  defaultChecklist: Record<VoiceLangCode, string[]>;
}

const GUIDE_STEPS: StepMeta[] = [
  {
    num: 1,
    spokenGuide: {
      'as-IN':
        'নমস্কাৰ বাইদেউ! প্ৰথমে মাতৃগৰাকীক আৰামকৈ শুবলৈ দিয়ক আৰু পেটত পৰ্যাপ্ত পৰিমাণৰ গৰম আল্ট্ৰাছাউণ্ড জেল লগাওক যাতে ছবিখন স্পষ্ট হয়।',
      'hi-IN':
        'नमस्कार दीदी! सबसे पहले माँ को आराम से लिटाएं और पेट पर पर्याप्त गर्म अल्ट्रासाउंड जेल लगाएं ताकि स्क्रीन पर साफ तस्वीर आए।',
      'en-IN':
        'Namaskar! First help the mother lie comfortably with a small pillow under her right hip, and apply plenty of warm gel across her belly so there is no air gap.',
    },
    defaultProbeAction: {
      'as-IN': 'পেটত ৩–৪ চামুচ গৰম জেল লগাওক — বায়ু থাকিলে ছবি ক’লা হয়।',
      'hi-IN': 'पेट पर 3–4 चम्मच गर्म जेल लगाएं — हवा रहने से स्क्रीन काली दिखती है।',
      'en-IN': 'Apply 3–4 spoons of warm gel evenly so there is zero air gap.',
    },
    defaultChecklist: {
      'as-IN': [
        'মাতৃগৰাকীৰ সোঁ কঁকালৰ তলত সৰু গাৰু বা কাপোৰ দিয়ক।',
        'কেৱল পেটৰ অংশ মুকলি ৰাখি বাকী অংশ কাপোৰেৰে ঢাকি ৰাখক।',
        'তলপেটত পৰ্যাপ্ত জেল লগাওক।',
      ],
      'hi-IN': [
        'माँ की दाईं कमर के नीचे छोटा तकिया या मुड़ा कपड़ा रखें।',
        'केवल पेट का हिस्सा खुला रखें और बाकी शरीर ढका रखें।',
        'निचले पेट पर अच्छी तरह जेल फैलाएं।',
      ],
      'en-IN': [
        'Place a small folded cloth under the mother’s right hip.',
        'Keep her draped comfortably with only the abdomen uncovered.',
        'Spread warm ultrasound gel generously on the lower belly.',
      ],
    },
  },
  {
    num: 2,
    spokenGuide: {
      'as-IN':
        'প্ৰ’বটো কলমৰ দৰে কোমলকৈ ধৰক আৰু কনিষ্ঠা আঙুলিটো পেটত অলপ থৈ হাত স্থিৰ ৰাখক। প্ৰ’বটো পোন ৯০ ডিগ্ৰীত ৰাখক আৰু ৰঙা চিনটো মাতৃৰ মূৰৰ ফালে ৰাখক।',
      'hi-IN':
        'प्रोब को पेन की तरह हल्के से पकड़ें और छोटी उंगली पेट पर टिकाकर हाथ स्थिर रखें। प्रोब को सीधा 90 डिग्री पर रखें और निशान माँ के सिर की तरफ रखें।',
      'en-IN':
        'Hold the probe gently like a pen and rest your little finger on the mother’s belly to steady your hand. Keep the probe straight at 90 degrees with the notch facing her head.',
    },
    defaultProbeAction: {
      'as-IN': 'কলমৰ দৰে ধৰক · ৯০° পোন ৰাখক · ৰঙা চিন মূৰৰ ফালে।',
      'hi-IN': 'पेन की तरह पकड़ें · सीधा 90° रखें · लाल निशान सिर की ओर।',
      'en-IN': 'Pen grip · Hold straight at 90° · Marker notch toward head.',
    },
    defaultChecklist: {
      'as-IN': [
        'প্ৰ’বৰ তলৰ ফালে কলমৰ দৰে কোমলকৈ ধৰক।',
        'কনিষ্ঠা আঙুলিটো পেটত ৰাখি হাত নকঁপাকৈ স্থিৰ কৰক।',
        'জোৰকৈ নাচাপিব — মাত্ৰ সমান কোমল স্পৰ্শ ৰাখক।',
      ],
      'hi-IN': [
        'प्रोब को नीचे के पास पेन की तरह आराम से पकड़ें।',
        'छोटी उंगली पेट पर टिकाएं ताकि हाथ न हिले।',
        'ज्यादा दबाव न डालें — हल्का और बराबर संपर्क रखें।',
      ],
      'en-IN': [
        'Hold near the base like a pen for steady control.',
        'Anchor your pinky finger gently on her abdomen.',
        'Use light, even skin contact — never press hard.',
      ],
    },
  },
  {
    num: 3,
    spokenGuide: {
      'as-IN':
        'এতিয়া তলপেটৰ পৰা আৰম্ভ কৰি খুব লাহে লাহে ওপৰলৈ স্লাইড কৰক। প্ৰথমে শিশুৰ মূৰ বা অৱস্থান চাওক, তাৰপাছত নাভিৰ ওচৰত আৰু বুকুৰ ফালে হৃদস্পন্দন চাওক।',
      'hi-IN':
        'अब निचले पेट से शुरू करके बहुत धीरे-धीरे ऊपर की ओर सरकाएं। पहले बच्चे का सिर देखें, फिर नाभि के पास रीढ़ और फिर धड़कन देखें।',
      'en-IN':
        'Start just above the pubic bone and glide very slowly upward. Check the lower belly first for head position, then mid-belly for the spine, then gently angle toward the heartbeat.',
    },
    defaultProbeAction: {
      'as-IN': 'তলপেটৰ পৰা ওপৰলৈ খুব লাহে লাহে স্লাইড কৰক।',
      'hi-IN': 'निचले पेट से ऊपर तक बहुत धीरे-धीरे सरकाएं।',
      'en-IN': 'Glide very slowly from lower belly up toward the navel.',
    },
    defaultChecklist: {
      'as-IN': [
        'তলপেটত শিশুৰ মূৰ তললৈ আছেনে ওপৰলৈ আছে চাওক।',
        'নাভিৰ ওচৰত শিশুৰ মেৰুদণ্ড আৰু ক’লা পানীৰ অংশ চাওক।',
        'তলৰ বুটাম টিপি নিৰ্দেশিত স্কেন চুইপ চলাওক।',
      ],
      'hi-IN': [
        'निचले हिस्से में देखें कि बच्चे का सिर नीचे है या ऊपर।',
        'नाभि के पास बच्चे की रीढ़ और आसपास का पानी देखें।',
        'नीचे दिया गया निर्देशित स्वीप बटन दबाएं।',
      ],
      'en-IN': [
        'Zone 1: Check lower abdomen for baby’s head or breech position.',
        'Zone 2: Glide across mid-belly to view spine and fluid pockets.',
        'Zone 3: Tap "Run Guided Sweep Now" below to lock the heartbeat.',
      ],
    },
  },
  {
    num: 4,
    spokenGuide: {
      'as-IN':
        'শিশুটি পৰ্দাৰ মাজৰ সেউজীয়া চিনৰ ভিতৰত আহিলে ২ ছেকেণ্ড হাত স্থিৰ ৰাখক আৰু তলৰ সেউজীয়া বুটাম টিপি স্কেন ক্লিক কৰক। সহায়ক যন্ত্ৰই ছবিখন লগে লগে পৰীক্ষা কৰি জনাব।',
      'hi-IN':
        'जब बच्चा स्क्रीन के बीच हरे निशान में साफ दिखे, तो 2 सेकंड हाथ स्थिर रखें और नीचे हरा बटन दबाकर स्कैन क्लिक करें। सहायक तुरंत तस्वीर जांच कर बताएगा।',
      'en-IN':
        'When the baby is centered inside the soft green guide corners, hold your hand completely still for 2 seconds and tap Capture Perfect Scan. AI will check your image right away.',
    },
    defaultProbeAction: {
      'as-IN': '২ ছেকেণ্ড হাত স্থিৰ ৰাখি সেউজীয়া বুটাম টিপি স্কেন ক্লিক কৰক।',
      'hi-IN': '2 सेकंड हाथ स्थिर रखें और हरा बटन दबाकर स्कैन क्लिक करें।',
      'en-IN': 'Hold hand still for 2 seconds, then tap Capture Perfect Scan.',
    },
    defaultChecklist: {
      'as-IN': [
        'শিশুৰ মূৰ বা দেহ স্ক্ৰীণৰ মাজত ৰাখক।',
        'ছবিখন কঁপনি নথকাকৈ ২ ছেকেণ্ড স্থিৰ ৰাখক।',
        'তলৰ বুটাম টিপি স্কেন ক্লিক কৰক — ছবিৰ মান পৰীক্ষা হ’ব।',
      ],
      'hi-IN': [
        'बच्चे का सिर या शरीर स्क्रीन के बीच में रखें।',
        '2 सेकंड तक हाथ बिल्कुल स्थिर रखें।',
        'नीचे का बटन दबाकर स्कैन क्लिक करें — तस्वीर की गुणवत्ता जांची जाएगी।',
      ],
      'en-IN': [
        'Keep the baby centered inside the screen corners.',
        'Hold still for 2 seconds so the frame is sharp.',
        'Tap Capture Perfect Scan — AI will verify clarity immediately.',
      ],
    },
  },
  {
    num: 5,
    spokenGuide: {
      'as-IN':
        'বৰ ভাল হ’ল বাইদেউ! এতিয়া মাতৃগৰাকীৰ পেটৰ পৰা জেল মুচি দিয়ক, স্কেনটো সংৰক্ষণ কৰক আৰু নিৰ্ধাৰিত চিকিৎসকৰ ওচৰত আগতীয়াকৈ এপইণ্টমেণ্ট বুক কৰক।',
      'hi-IN':
        'बहुत बढ़िया दीदी! अब माँ के पेट से जेल पोंछ दें, स्कैन सेव करें और उनके डॉक्टर के पास पहले से अपॉइंटमेंट बुक करें।',
      'en-IN':
        'Well done! Wipe the gel gently from the mother’s belly, save this scan to her Mother’s Card, and book an advance appointment with her assigned doctor if needed.',
    },
    defaultProbeAction: {
      'as-IN': 'জেল মুচি স্কেন সংৰক্ষণ কৰক আৰু চিকিৎসকৰ সময় বুক কৰক।',
      'hi-IN': 'जेल पोंछें, स्कैन सेव करें और डॉक्टर की अपॉइंटमेंट बुक करें।',
      'en-IN': 'Wipe gel gently, save scan, and book assigned doctor visit.',
    },
    defaultChecklist: {
      'as-IN': [
        'কোমল কাপোৰেৰে মাতৃৰ পেট আৰু প্ৰ’বটো পৰিষ্কাৰ কৰক।',
        'মাতৃৰ কাৰ্ডত স্কেন সংৰক্ষণ কৰক।',
        'চিকিৎসকৰ পৰামৰ্শৰ বাবে আগতীয়া এপইণ্টমেণ্ট বুক কৰক।',
      ],
      'hi-IN': [
        'मुलायम कपड़े से माँ का पेट और प्रोब साफ करें।',
        'माँ के कार्ड में स्कैन सुरक्षित करें।',
        'डॉक्टर से मिलने के लिए पहले से अपॉइंटमेंट बुक करें।',
      ],
      'en-IN': [
        'Wipe gel cleanly off the mother’s belly and the probe.',
        'Save scan results to her Mother’s Card.',
        'Book an advance visit with her assigned OB-GYN doctor.',
      ],
    },
  },
];

const QUICK_HELP_PROMPTS: Record<VoiceLangCode, { label: string; prompt: string; inspectScan?: boolean }[]> = {
  'as-IN': [
    {
      label: 'প্ৰ’বটো কেনেকৈ ধৰিম?',
      prompt: 'প্ৰ’বটো কেনেকৈ সঠিককৈ ধৰিব লাগিব আৰু ৰঙা চিনটো কোনফালে থাকিব লাগিব?',
    },
    {
      label: 'স্ক্ৰীণ ক’লা বা ধোঁৱলীয়া',
      prompt: 'মোৰ আল্ট্ৰাছাউণ্ড স্ক্ৰীণখন ক’লা বা ধোঁৱলীয়া দেখা গৈছে। এতিয়া কি ঠিক কৰিম?',
    },
    {
      label: 'হৃদস্পন্দন বিচাৰি পোৱা নাই',
      prompt: 'শিশুৰ হৃদস্পন্দন বিচাৰি পোৱাত অসুবিধা হৈছে। লাহে লাহে ধাপে ধাপে বুজাই দিয়ক।',
    },
    {
      label: 'মোৰ স্কেন ছবি পৰীক্ষা কৰক',
      prompt: 'মোৰ বৰ্তমান আল্ট্ৰাছাউণ্ড স্কেন ছবিখন পৰীক্ষা কৰি কওক ই স্পষ্ট নে প্ৰ’ব সলনি কৰিব লাগিব।',
      inspectScan: true,
    },
  ],
  'hi-IN': [
    {
      label: 'प्रोब सही से कैसे पकड़ूं?',
      prompt: 'प्रोब को सही तरीके से कैसे पकड़ें और लाल निशान किस दिशा में होना चाहिए?',
    },
    {
      label: 'स्क्रीन काली या धुंधली है',
      prompt: 'मेरी अल्ट्रासाउंड स्क्रीन काली या धुंधली दिख रही है। अभी क्या सुधार करूं?',
    },
    {
      label: 'बच्चे की धड़कन नहीं मिल रही',
      prompt: 'शिशु की धड़कन खोजने में दिक्कत आ रही है। कृपया धीरे-धीरे कदम-दर-कदम बताएं।',
    },
    {
      label: 'मेरी स्कैन तस्वीर जांचें',
      prompt: 'मेरी वर्तमान अल्ट्रासाउंड तस्वीर जांचें और बताएं कि यह साफ है या प्रोब ठीक करना होगा।',
      inspectScan: true,
    },
  ],
  'en-IN': [
    {
      label: 'How do I hold the probe?',
      prompt: 'How do I hold the ultrasound probe properly and where should the marker notch point?',
    },
    {
      label: 'Screen is dark or blurry',
      prompt: 'My ultrasound screen looks dark, patchy, or blurry. What should I adjust right now?',
    },
    {
      label: 'Cannot find heartbeat',
      prompt: 'I am having trouble finding the baby heartbeat on the probe sweep. Guide me calmly step by step.',
    },
    {
      label: 'Check my live scan image',
      prompt: 'Please inspect my current ultrasound scan image and tell me if it is clear or if I should adjust the probe.',
      inspectScan: true,
    },
  ],
};

const PROBE_ISSUE_CODES: ProbeIssueCode[] = [
  'aligned',
  'tilt_wrong',
  'notch_flipped',
  'air_gap',
  'off_center',
];

export const ScanGuideTab: React.FC<ScanGuideTabProps> = ({
  patients,
  selectedId,
  settings,
  voiceLang,
  probeAlignment,
  onProbeAlignmentChange,
  audioAlertsOpen,
  onOpenAudioOnlyAlerts,
  onSelectPatient,
  onUpdatePatient,
  onAddPatient,
  onNavigateTab,
  onOpenLiveVoice,
  linkedReports,
  onDispatchLinkedReport,
  onMarkWhatsappSent,
}) => {
  const patient = patients.find((p) => p.id === selectedId) || patients[0];
  const canvasHandleRef = useRef<UltrasoundCanvasHandle | null>(null);
  const strings = UI_STRINGS[voiceLang];

  const [step, setStep] = useState<number>(1);
  const [autoSpeak, setAutoSpeak] = useState<boolean>(true);
  const [showProbeOverlay, setShowProbeOverlay] = useState<boolean>(true);
  const [guideTrimester, setGuideTrimester] = useState<TrimesterId>(() =>
    getTrimesterFromWeeks(patient?.weeks ?? 28)
  );
  const [guidePlane, setGuidePlane] = useState<ProbePlane>('sagittal');
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanProgress, setScanProgress] = useState<number>(0);
  const [capturedPreviewUrl, setCapturedPreviewUrl] = useState<string | null>(null);
  const [saveConfirm, setSaveConfirm] = useState<string>('');
  const [latestReportId, setLatestReportId] = useState<string | null>(null);
  const [copiedReportId, setCopiedReportId] = useState<string | null>(null);

  // AI Probe Coach state
  const [aiResponse, setAiResponse] = useState<ScanAssistResponse | null>(null);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string>('');
  const [questionInput, setQuestionInput] = useState<string>('');
  const [liveInterimTranscript, setLiveInterimTranscript] = useState<string>('');
  const [coachHistory, setCoachHistory] = useState<{ role: 'user' | 'assistant'; text: string }[]>([]);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [isListeningMic, setIsListeningMic] = useState<boolean>(false);

  // Simple collapsible forms (Add New Mother & Optional Vitals)
  const [showAddMother, setShowAddMother] = useState<boolean>(false);
  const [showVitalsDrawer, setShowVitalsDrawer] = useState<boolean>(false);
  const [newName, setNewName] = useState('');
  const [newAge, setNewAge] = useState('25');
  const [newWeeks, setNewWeeks] = useState('28');
  const [newVillage, setNewVillage] = useState('');
  const [newPhone, setNewPhone] = useState('');

  const scanTimerRef = useRef<number | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  // Reset scan state cleanly when mother switches
  useEffect(() => {
    setStep(1);
    setIsScanning(false);
    setScanProgress(patient?.scanned ? 100 : 0);
    setCapturedPreviewUrl(null);
    setAiResponse(null);
    setAiError('');
    setSaveConfirm('');
    setLatestReportId(null);
    setLiveInterimTranscript('');
    stopSpeaking();
    setIsSpeaking(false);
    if (scanTimerRef.current) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
  }, [selectedId]);

  // Clear previous-language AI replies & status notices when switching language
  // so zero foreign-language strings remain visible on screen
  useEffect(() => {
    setAiResponse(null);
    setCoachHistory([]);
    setAiError('');
    setSaveConfirm('');
    setLiveInterimTranscript('');
    stopSpeaking();
    setIsSpeaking(false);
  }, [voiceLang]);

  // Keep D3 trimester overlay & probe alignment target synced to active mother's gestational weeks
  useEffect(() => {
    const nextTri = getTrimesterFromWeeks(patient?.weeks ?? 28);
    setGuideTrimester(nextTri);
    const targetAngle = getTargetAngleForTrimester(nextTri);
    onProbeAlignmentChange({
      issue: 'aligned',
      trimester: nextTri,
      plane: guidePlane,
      actualAngleDeg: targetAngle,
      targetAngleDeg: targetAngle,
      updatedAt: Date.now(),
    });
  }, [selectedId, patient?.weeks]);

  useEffect(() => {
    return () => {
      if (scanTimerRef.current) window.clearInterval(scanTimerRef.current);
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore
      }
      stopSpeaking();
    };
  }, []);

  if (!patient) {
    return (
      <div className="bg-[#fffdf9] border border-[#e5dccd] rounded-2xl p-8 text-center">
        <h2 className="text-xl font-semibold m-0">{strings.scan.noMothers}</h2>
      </div>
    );
  }

  const displayPatient = localizePatientDisplay(patient, voiceLang);
  const assessment = evaluateTriage(patient, voiceLang);
  const assignedDoctor = localizeDoctor(getAssignedDoctorForPatient(patient), voiceLang);
  const activeStepMeta = GUIDE_STEPS[step - 1] || GUIDE_STEPS[0];
  const activeStepActionLabel =
    strings.scan.stepActionLabels[step - 1] || strings.scan.stepActionLabels[0];

  const speakFriendly = (text: string) => {
    if (!text.trim()) return;
    setIsSpeaking(true);
    speakText(
      text,
      settings.speechRate,
      {
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
      },
      voiceLang
    );
  };

  const handleTrimesterChange = (nextTri: TrimesterId) => {
    setGuideTrimester(nextTri);
    const target = getTargetAngleForTrimester(nextTri);
    onProbeAlignmentChange({
      issue: probeAlignment.issue,
      trimester: nextTri,
      plane: guidePlane,
      actualAngleDeg: probeAlignment.issue === 'tilt_wrong' ? target + 24 : target,
      targetAngleDeg: target,
      updatedAt: Date.now(),
    });
  };

  const handlePlaneChange = (nextPlane: ProbePlane) => {
    setGuidePlane(nextPlane);
    const target = getTargetAngleForTrimester(guideTrimester);
    onProbeAlignmentChange({
      issue: probeAlignment.issue,
      trimester: guideTrimester,
      plane: nextPlane,
      actualAngleDeg: probeAlignment.issue === 'tilt_wrong' ? target + 24 : target,
      targetAngleDeg: target,
      updatedAt: Date.now(),
    });
  };

  const handleSelectProbeIssue = (issue: ProbeIssueCode) => {
    const target = getTargetAngleForTrimester(guideTrimester);
    onProbeAlignmentChange({
      issue,
      trimester: guideTrimester,
      plane: guidePlane,
      actualAngleDeg: issue === 'tilt_wrong' ? target + 24 : target,
      targetAngleDeg: target,
      updatedAt: Date.now(),
    });
    if (issue !== 'aligned' && !audioAlertsOpen) {
      onOpenAudioOnlyAlerts();
    }
  };

  const handleSelectStep = (nextStep: number) => {
    setStep(nextStep);
    setAiError('');
    const meta = GUIDE_STEPS[nextStep - 1];
    if (meta && autoSpeak) {
      speakFriendly(meta.spokenGuide[voiceLang]);
    }
  };

  const askAiScanCoach = async (
    questionText: string,
    opts?: { includeScanImage?: boolean; targetStep?: number }
  ) => {
    if (aiLoading) return;
    const stepForCall = opts?.targetStep ?? step;
    setAiLoading(true);
    setAiError('');

    let scanImageBase64: string | undefined;
    if (opts?.includeScanImage) {
      const frame = canvasHandleRef.current?.captureFrame();
      if (frame) {
        scanImageBase64 = frame;
        setCapturedPreviewUrl(frame);
      }
    }

    try {
      const res = await fetch('/api/scan-assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: questionText,
          stepNumber: stepForCall,
          lang: voiceLang,
          scanImageBase64,
          patientContext: {
            name: patient.name,
            weeks: patient.weeks,
            presentation: patient.presentation,
            placenta: patient.placenta,
            fluid: patient.fluid,
            heart: patient.heart,
          },
          history: coachHistory.slice(-6),
        }),
      });

      const data = (await res.json()) as ScanAssistResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || strings.scan.aiConnectError);
      }

      setAiResponse(data);
      setCoachHistory((prev) =>
        [
          ...prev,
          { role: 'user' as const, text: questionText },
          { role: 'assistant' as const, text: data.spokenReply },
        ].slice(-10)
      );

      if (data.scanQuality === 'adjust') {
        const target = getTargetAngleForTrimester(guideTrimester);
        onProbeAlignmentChange({
          issue: 'tilt_wrong',
          trimester: guideTrimester,
          plane: guidePlane,
          actualAngleDeg: target + 20,
          targetAngleDeg: target,
          updatedAt: Date.now(),
        });
      } else if (data.scanQuality === 'good') {
        const target = getTargetAngleForTrimester(guideTrimester);
        onProbeAlignmentChange({
          issue: 'aligned',
          trimester: guideTrimester,
          plane: guidePlane,
          actualAngleDeg: target,
          targetAngleDeg: target,
          updatedAt: Date.now(),
        });
      }

      if (autoSpeak && data.spokenReply) {
        speakFriendly(data.spokenReply);
      }
    } catch {
      setAiError(strings.scan.aiConnectError);
    } finally {
      setAiLoading(false);
    }
  };

  const handleRunSweep = () => {
    if (isScanning) return;
    canvasHandleRef.current?.setFrozenState(false);
    setIsScanning(true);
    setScanProgress(15);
    if (autoSpeak) {
      speakFriendly(GUIDE_STEPS[2].spokenGuide[voiceLang]);
    }

    let pct = 15;
    scanTimerRef.current = window.setInterval(() => {
      pct += 22;
      if (pct >= 100) {
        if (scanTimerRef.current) {
          window.clearInterval(scanTimerRef.current);
          scanTimerRef.current = null;
        }
        setScanProgress(100);
        setIsScanning(false);
        setStep(4);
        if (autoSpeak) {
          speakFriendly(GUIDE_STEPS[3].spokenGuide[voiceLang]);
        }
      } else {
        setScanProgress(pct);
      }
    }, 650);
  };

  const handleCaptureAndCheckWithAi = async () => {
    canvasHandleRef.current?.setFrozenState(true);
    const frame = canvasHandleRef.current?.captureFrame();
    if (frame) {
      setCapturedPreviewUrl(frame);
    }
    const inspectPrompt =
      voiceLang === 'as-IN'
        ? `${patient.name} (${patient.weeks} সপ্তাহ) ৰ এই আল্ট্ৰাছাউণ্ড স্কেন ছবিখন পৰীক্ষা কৰি কওক ছবিখন স্পষ্ট আৰু মাজত আছেনে, আৰু মই ইয়াক সংৰক্ষণ কৰিম নে প্ৰ’ব ঠিক কৰিম।`
        : voiceLang === 'hi-IN'
          ? `${patient.name} (${patient.weeks} सप्ताह) की यह अल्ट्रासाउंड स्कैन तस्वीर जांचें और बताएं कि तस्वीर साफ व बीच में है या प्रोब ठीक करना होगा।`
          : `I just clicked the ultrasound scan for ${patient.name} (${patient.weeks} weeks). Please inspect this captured scan image, tell me if the image is clear and centered, and tell me if I should save it or adjust the probe.`;

    await askAiScanCoach(inspectPrompt, { includeScanImage: true, targetStep: 4 });
    setStep(5);
  };

  const handleSaveAndDispatchLinkedReport = () => {
    const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const computed = evaluateTriage(patient, voiceLang);
    const waDisplay = formatWhatsappDisplay(settings.whatsappNumber);
    const timeStamp =
      voiceLang === 'as-IN'
        ? `আজি, ${nowLabel}`
        : voiceLang === 'hi-IN'
          ? `आज, ${nowLabel}`
          : `Today, ${nowLabel}`;
    const timelineEntryText =
      voiceLang === 'as-IN'
        ? `সংযুক্ত আল্ট্ৰাছাউণ্ড ৰিপ’ৰ্ট আশা ডেশ্বব’ৰ্ড, চিকিৎসক ডেশ্বব’ৰ্ড আৰু হোৱাটছএপ (${waDisplay}) লৈ পঠিওৱা হ’ল — ${translatePresentation(patient.presentation, voiceLang)}, হৃদস্পন্দন ${patient.heart} (${computed.badgeText})।`
        : voiceLang === 'hi-IN'
          ? `लिंक की गई अल्ट्रासाउंड रिपोर्ट आशा डैशबोर्ड, डॉक्टर डैशबोर्ड और व्हाट्सएप (${waDisplay}) पर भेजी गई — ${translatePresentation(patient.presentation, voiceLang)}, धड़कन ${patient.heart} (${computed.badgeText})।`
          : `Linked ultrasound report sent to ASHA Dashboard, Doctor Dashboard & WhatsApp (${waDisplay}) — ${patient.presentation}, FHR ${patient.heart} bpm (${computed.badgeText}).`;

    const updatedPatient: Patient = {
      ...patient,
      scanned: true,
      lastScanTime: timeStamp,
      doctorStatus:
        computed.level === 'high'
          ? 'Urgent'
          : patient.doctorStatus === 'Reviewed'
            ? 'Reviewed'
            : 'Pending',
      timeline: [
        {
          time: timeStamp,
          text: timelineEntryText,
        },
        ...patient.timeline,
      ].slice(0, 12),
    };

    const linkedReport = buildLinkedAshaReport(updatedPatient, computed, settings, voiceLang);
    onDispatchLinkedReport(linkedReport, updatedPatient);
    setLatestReportId(linkedReport.id);
    setSaveConfirm(strings.reports.dispatchedTitle);
    playVoiceTapTone('start');

    if (autoSpeak) {
      speakFriendly(
        buildSpokenSummary(updatedPatient, computed, 'asha', settings.emergencyNumber, voiceLang)
      );
    }
  };

  const handleCopyReportText = async (report: LinkedAshaReport) => {
    try {
      const msg = buildWhatsappReportMessage(report, voiceLang);
      await navigator.clipboard.writeText(msg);
      setCopiedReportId(report.id);
      window.setTimeout(() => {
        setCopiedReportId((prev) => (prev === report.id ? null : prev));
      }, 2400);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handlePrimaryStepAction = () => {
    if (step === 1) {
      handleSelectStep(2);
    } else if (step === 2) {
      handleSelectStep(3);
    } else if (step === 3) {
      handleRunSweep();
    } else if (step === 4) {
      void handleCaptureAndCheckWithAi();
    } else {
      handleSaveAndDispatchLinkedReport();
    }
  };

  const handleVoiceAskMic = () => {
    if (isListeningMic) {
      playVoiceTapTone('stop');
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListeningMic(false);
      setLiveInterimTranscript('');
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setAiError(strings.scan.voiceNotSupported);
      return;
    }

    try {
      stopSpeaking();
      setIsSpeaking(false);
      setAiError('');
      setLiveInterimTranscript('');
      playVoiceTapTone('start');

      const rec = new Ctor();
      rec.lang = voiceLang;
      rec.interimResults = true;
      rec.continuous = false;
      recognitionRef.current = rec;

      rec.onstart = () => setIsListeningMic(true);
      rec.onresult = (event) => {
        let interim = '';
        let finalText = '';
        for (let i = 0; i < event.results.length; i++) {
          const chunk = event.results[i]?.[0]?.transcript || '';
          if (event.results[i]?.isFinal) {
            finalText += chunk;
          } else {
            interim += chunk;
          }
        }
        const livePreview = (finalText || interim).trim();
        if (livePreview) {
          setLiveInterimTranscript(livePreview);
          setQuestionInput(livePreview);
        }
        if (finalText.trim()) {
          const cleanFinal = finalText.trim();
          setLiveInterimTranscript('');
          setQuestionInput('');
          void askAiScanCoach(cleanFinal, { includeScanImage: step >= 4 });
        }
      };
      rec.onerror = () => {
        setIsListeningMic(false);
        setLiveInterimTranscript('');
        setAiError(strings.scan.micError);
      };
      rec.onend = () => {
        setIsListeningMic(false);
        setLiveInterimTranscript('');
        recognitionRef.current = null;
      };
      rec.start();
    } catch {
      setIsListeningMic(false);
      setLiveInterimTranscript('');
    }
  };

  const handleSubmitQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    const q = questionInput.trim();
    if (!q) return;
    setQuestionInput('');
    void askAiScanCoach(q, { includeScanImage: step >= 4 });
  };

  const handleCreateMother = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newVillage.trim()) return;
    const wk = Math.min(42, Math.max(8, parseInt(newWeeks, 10) || 28));
    const ageVal = Math.min(50, Math.max(16, parseInt(newAge, 10) || 24));
    const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const timeStamp =
      voiceLang === 'as-IN'
        ? `আজি, ${nowLabel}`
        : voiceLang === 'hi-IN'
          ? `आज, ${nowLabel}`
          : `Today, ${nowLabel}`;
    const regNote =
      voiceLang === 'as-IN'
        ? `${settings.workerName} দ্বাৰা নিৰ্দেশিত আল্ট্ৰাছাউণ্ড স্কেনৰ বাবে পঞ্জীয়ন কৰা হ’ল।`
        : voiceLang === 'hi-IN'
          ? `${settings.workerName} द्वारा निर्देशित अल्ट्रासाउंड स्कैन के लिए पंजीकृत।`
          : `Registered for guided ultrasound scan by ${settings.workerName}.`;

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
          time: timeStamp,
          text: regNote,
        },
      ],
    };

    onAddPatient(created);
    setNewName('');
    setNewVillage('');
    setNewPhone('');
    setShowAddMother(false);
  };

  const currentSpokenText = aiResponse?.spokenReply || activeStepMeta.spokenGuide[voiceLang];
  const currentHandAction = aiResponse?.probeAction || activeStepMeta.defaultProbeAction[voiceLang];
  const currentChecklist =
    aiResponse?.checklist && aiResponse.checklist.length > 0
      ? aiResponse.checklist
      : activeStepMeta.defaultChecklist[voiceLang];

  const handleToggleListenGuide = () => {
    if (isSpeaking) {
      playVoiceTapTone('stop');
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    playVoiceTapTone('start');
    speakFriendly(currentSpokenText);
  };

  const latestDispatchedReport =
    (latestReportId ? linkedReports.find((r) => r.id === latestReportId) : null) || null;
  const whatsappDisplay = formatWhatsappDisplay(settings.whatsappNumber);

  const toggleDangerSign = (sign: string) => {
    const exists = patient.dangerSigns.includes(sign);
    const nextSigns = exists
      ? patient.dangerSigns.filter((s) => s !== sign)
      : [...patient.dangerSigns, sign];
    onUpdatePatient({ ...patient, dangerSigns: nextSigns }, 'ashaUpdate');
  };

  const trimesterTabs: { id: TrimesterId; label: string }[] = [
    { id: 1, label: strings.scan.trim1 },
    { id: 2, label: strings.scan.trim2 },
    { id: 3, label: strings.scan.trim3 },
  ];

  const isMisaligned = probeAlignment.issue !== 'aligned';

  return (
    <div className="space-y-6">
      {/* Clean Single-Row Mother Selector & Voice Auto-Read Strip */}
      <section className="bg-[#fffdf9] border border-[#e5dccd] rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
            <div className="flex-1 min-w-[220px] max-w-md">
              <label
                htmlFor="activeMotherPicker"
                className="block text-[12px] font-semibold text-[#445956] mb-1"
              >
                {strings.scan.scanningMother}
              </label>
              <select
                id="activeMotherPicker"
                value={patient.id}
                onChange={(e) => onSelectPatient(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#d8ccb8] bg-white text-[15px] font-semibold text-[#172a28]"
              >
                {patients.map((p) => {
                  const dp = localizePatientDisplay(p, voiceLang);
                  return (
                    <option key={p.id} value={p.id}>
                      {dp.name} — {p.weeks} {strings.weeksUnit} ({dp.village})
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="text-[13px] text-[#445956] pt-4 sm:pt-5">
              <span className="font-mono-vitals font-semibold text-[#172a28]">
                {patient.weeks} {strings.weeksShort}
              </span>
              <span className="mx-1.5" aria-hidden="true">
                ·
              </span>
              <span>{translatePresentation(patient.presentation, voiceLang)}</span>
              <span className="mx-1.5" aria-hidden="true">
                ·
              </span>
              <span
                className={
                  assessment.level === 'high'
                    ? 'font-semibold text-[#a82436]'
                    : assessment.level === 'medium'
                      ? 'font-semibold text-[#9a6312]'
                      : 'font-semibold text-[#0f6b63]'
                }
              >
                {assessment.badgeText}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                playVoiceTapTone(autoSpeak ? 'stop' : 'start');
                setAutoSpeak((v) => !v);
              }}
              className={`min-h-[48px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13.5px] font-semibold cursor-pointer transition active:scale-[0.98] touch-manipulation whitespace-nowrap ${
                autoSpeak
                  ? 'bg-[#ebf7f5] text-[#0c534d] border border-[#b9e2dc]'
                  : 'bg-[#f4ece0] text-[#445956] border border-[#e5dccd]'
              }`}
            >
              {autoSpeak ? <Volume2 className="w-4 h-4 shrink-0" /> : <VolumeX className="w-4 h-4 shrink-0" />}
              {autoSpeak ? strings.scan.voiceGuideOn : strings.scan.voiceGuideOff}
            </button>

            <button
              type="button"
              onClick={() => setShowAddMother((prev) => !prev)}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#f4ece0] hover:bg-[#eae0cf] text-[#172a28] text-[13px] font-semibold cursor-pointer transition whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              {showAddMother ? strings.scan.close : strings.scan.newMother}
            </button>
          </div>
        </div>

        {/* Simple 4-Field Add New Mother Form */}
        {showAddMother && (
          <form
            onSubmit={handleCreateMother}
            className="mt-4 pt-4 border-t border-[#efe7d8] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
          >
            <div>
              <label className="block text-[12px] font-semibold text-[#445956] mb-1">
                {strings.scan.motherName}
              </label>
              <input
                type="text"
                required
                placeholder={strings.scan.motherNamePlaceholder}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 border border-[#d8ccb8] rounded-xl bg-white text-[14px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#445956] mb-1">
                {strings.scan.village}
              </label>
              <input
                type="text"
                required
                placeholder={strings.scan.villagePlaceholder}
                value={newVillage}
                onChange={(e) => setNewVillage(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 border border-[#d8ccb8] rounded-xl bg-white text-[14px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[12px] font-semibold text-[#445956] mb-1">
                  {strings.scan.age}
                </label>
                <input
                  type="number"
                  min={16}
                  max={50}
                  value={newAge}
                  onChange={(e) => setNewAge(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 border border-[#d8ccb8] rounded-xl bg-white text-[14px] font-mono-vitals"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#445956] mb-1">
                  {strings.scan.weeks}
                </label>
                <input
                  type="number"
                  min={8}
                  max={42}
                  value={newWeeks}
                  onChange={(e) => setNewWeeks(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 border border-[#d8ccb8] rounded-xl bg-white text-[14px] font-mono-vitals"
                />
              </div>
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#445956] mb-1">
                {strings.scan.phoneOptional}
              </label>
              <input
                type="text"
                placeholder={strings.scan.phonePlaceholder}
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 border border-[#d8ccb8] rounded-xl bg-white text-[14px] font-mono-vitals"
              />
            </div>
            <button
              type="submit"
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0f6b63] hover:bg-[#0c564f] text-white font-semibold text-[14px] cursor-pointer transition whitespace-nowrap"
            >
              {strings.scan.addAndStartScan}
            </button>
          </form>
        )}
      </section>

      {/* Big Friendly 5-Step Progress Bar */}
      <nav aria-label={strings.scan.scannerHeading} className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {GUIDE_STEPS.map((s, idx) => {
          const isCurrent = step === s.num;
          const isDone = step > s.num;
          return (
            <button
              key={s.num}
              type="button"
              onClick={() => handleSelectStep(s.num)}
              className={`min-h-[48px] px-3 py-2.5 rounded-xl text-[13px] font-semibold cursor-pointer transition text-left flex items-center justify-between gap-2 whitespace-nowrap ${
                isCurrent
                  ? 'bg-[#0f6b63] text-white shadow-sm'
                  : isDone
                    ? 'bg-[#ebf7f5] text-[#0c534d] border border-[#b9e2dc]'
                    : 'bg-[#fffdf9] text-[#445956] border border-[#e5dccd] hover:bg-[#faf6ee]'
              }`}
            >
              <span className="truncate">{strings.scan.stepShortTitles[idx]}</span>
              {isDone && <CheckCircle2 className="w-4 h-4 shrink-0 text-[#0f6b63]" />}
            </button>
          );
        })}
      </nav>

      {/* CORE SCAN-ORIENTED 2-COLUMN WORKSPACE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left 7 Cols: Visual Probe Diagram + D3 Orientation & Audio-Only Alert Controls + Live Ultrasound Monitor */}
        <div className="lg:col-span-7 bg-[#fffdf9] border border-[#e5dccd] rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="m-0 text-[22px] sm:text-[25px] font-semibold text-[#172a28] leading-tight">
                  {strings.scan.scannerHeading}
                </h2>
                <p className="m-0 mt-0.5 text-[13px] text-[#445956]">
                  {strings.scan.scannerSubtitle}
                </p>
              </div>
              <div className="text-[12px] font-mono-vitals font-semibold text-[#0f6b63]">
                {patient.scanned
                  ? `${strings.scan.lastScanPrefix} ${strings.scan.savedWord}`
                  : strings.scan.readyToScan}
              </div>
            </div>

            {/* Visual Hand & Probe Diagram matching current step */}
            <ProbeDiagram step={step} weeks={patient.weeks} voiceLang={voiceLang} />

            {/* Trimester Probe Orientation D3 Overlay + Audio-Only Probe Alert Controls */}
            <div className="bg-[#faf6ee] border border-[#e5dccd] rounded-xl p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-[#172a28]">
                  <Compass className="w-4 h-4 text-[#0f6b63] shrink-0" />
                  <span>{strings.scan.overlayTitle}</span>
                  <span className="text-[12px] font-normal text-[#445956]" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[12px] font-mono-vitals font-medium text-[#445956]">
                    {strings.scan.motherTag}: {patient.weeks} {strings.weeksShort}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onOpenAudioOnlyAlerts}
                    className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12.5px] font-semibold cursor-pointer transition active:scale-[0.98] touch-manipulation whitespace-nowrap ${
                      audioAlertsOpen
                        ? 'bg-[#a82436] text-white'
                        : 'bg-[#172a28] hover:bg-[#233f3c] text-[#faf6ee]'
                    }`}
                  >
                    <Headphones className="w-4 h-4 text-[#e7c582] shrink-0" />
                    {audioAlertsOpen
                      ? strings.scan.audioOnlyActiveBtn
                      : strings.scan.audioOnlyAlertsBtn}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowProbeOverlay((v) => !v)}
                    className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold cursor-pointer transition whitespace-nowrap ${
                      showProbeOverlay
                        ? 'bg-[#0f6b63] text-white'
                        : 'bg-white border border-[#d8ccb8] text-[#445956] hover:text-[#172a28]'
                    }`}
                  >
                    {showProbeOverlay ? (
                      <Eye className="w-3.5 h-3.5" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5" />
                    )}
                    {showProbeOverlay ? strings.scan.overlayOn : strings.scan.overlayOff}
                  </button>
                </div>
              </div>

              {showProbeOverlay && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#efe7d8]">
                  <div
                    className="flex flex-wrap items-center gap-1 bg-[#f0e7d8] p-1 rounded-lg"
                    role="group"
                    aria-label={strings.scan.overlayTitle}
                  >
                    {trimesterTabs.map((item) => {
                      const active = guideTrimester === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleTrimesterChange(item.id)}
                          className={`min-h-[36px] px-2.5 py-1 rounded-md text-[12px] font-semibold cursor-pointer transition whitespace-nowrap ${
                            active
                              ? 'bg-[#172a28] text-white'
                              : 'text-[#445956] hover:text-[#172a28]'
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>

                  <div
                    className="flex items-center gap-1 bg-[#f0e7d8] p-1 rounded-lg"
                    role="group"
                    aria-label={strings.scan.notchHead}
                  >
                    <button
                      type="button"
                      onClick={() => handlePlaneChange('sagittal')}
                      className={`min-h-[36px] px-2.5 py-1 rounded-md text-[12px] font-semibold cursor-pointer transition whitespace-nowrap ${
                        guidePlane === 'sagittal'
                          ? 'bg-[#a82436] text-white'
                          : 'text-[#445956] hover:text-[#172a28]'
                      }`}
                    >
                      {strings.scan.notchHead}
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePlaneChange('transverse')}
                      className={`min-h-[36px] px-2.5 py-1 rounded-md text-[12px] font-semibold cursor-pointer transition whitespace-nowrap ${
                        guidePlane === 'transverse'
                          ? 'bg-[#a82436] text-white'
                          : 'text-[#445956] hover:text-[#172a28]'
                      }`}
                    >
                      {strings.scan.notchRight}
                    </button>
                  </div>
                </div>
              )}

              {/* Probe Position Sensor Strip — triggers Audio-Only Voice Alerts immediately */}
              <div className="pt-2 border-t border-[#efe7d8] space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[12px] font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-[#445956]">
                    <BellRing
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isMisaligned ? 'text-[#a82436]' : 'text-[#0f6b63]'
                      }`}
                    />
                    {strings.scan.probeSensorTitle}
                  </span>
                  <span
                    className={`font-semibold ${
                      isMisaligned ? 'text-[#a82436]' : 'text-[#0f6b63]'
                    }`}
                  >
                    {strings.probeIssues[probeAlignment.issue]}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {PROBE_ISSUE_CODES.map((code) => {
                    const active = probeAlignment.issue === code;
                    const isGood = code === 'aligned';
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => handleSelectProbeIssue(code)}
                        className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11.5px] font-semibold cursor-pointer transition whitespace-nowrap ${
                          active
                            ? isGood
                              ? 'bg-[#0f6b63] text-white'
                              : 'bg-[#a82436] text-white'
                            : 'bg-white border border-[#d8ccb8] text-[#445956] hover:text-[#172a28]'
                        }`}
                      >
                        {strings.probeIssues[code]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Live Ultrasound Monitor with D3 Probe Orientation Overlay */}
            <UltrasoundCanvas
              ref={canvasHandleRef}
              patient={displayPatient}
              isScanning={isScanning}
              progress={scanProgress}
              simpleMode
              voiceLang={voiceLang}
              overlay={
                showProbeOverlay ? (
                  <ProbeOrientationOverlay
                    trimester={guideTrimester}
                    plane={guidePlane}
                    voiceLang={voiceLang}
                    isScanning={isScanning}
                    probeIssue={probeAlignment.issue}
                  />
                ) : undefined
              }
            />
          </div>

          {/* One Big Dominant Primary Action Button for the Current Step */}
          <div className="space-y-3 pt-1">
            {isScanning && (
              <div className="h-2.5 bg-[#ebe2d2] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#0f6b63] transition-all duration-300"
                  style={{ width: `${scanProgress}%` }}
                />
              </div>
            )}

            <button
              type="button"
              disabled={isScanning || aiLoading}
              onClick={handlePrimaryStepAction}
              className="w-full min-h-[54px] inline-flex items-center justify-center gap-2.5 bg-[#0f6b63] hover:bg-[#0c564f] disabled:opacity-65 text-white font-semibold text-[16px] px-5 py-3.5 rounded-2xl cursor-pointer transition"
            >
              {isScanning ? (
                <>
                  <Activity className="w-5 h-5" />
                  {strings.scan.sweepRunning} ({scanProgress}%)
                </>
              ) : aiLoading && step >= 4 ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  {strings.scan.aiCheckingScan}
                </>
              ) : step === 4 ? (
                <>
                  <Camera className="w-5 h-5" />
                  {activeStepActionLabel}
                </>
              ) : step === 5 ? (
                <>
                  <CheckCircle2 className="w-5 h-5" />
                  {activeStepActionLabel}
                </>
              ) : (
                <>{activeStepActionLabel} →</>
              )}
            </button>

            {/* One-Tap Linked Report Dispatch (Doctor Dashboard + ASHA Dashboard + WhatsApp 9954573797) */}
            <button
              type="button"
              onClick={handleSaveAndDispatchLinkedReport}
              className="w-full min-h-[52px] inline-flex items-center justify-center gap-2.5 bg-[#172a28] hover:bg-[#233f3c] active:scale-[0.99] text-[#faf6ee] font-semibold text-[14.5px] px-4 py-3 rounded-2xl cursor-pointer transition touch-manipulation"
            >
              <FileCheck2 className="w-5 h-5 text-[#5eead4] shrink-0" />
              <span>
                {strings.reports.sendLinkedBtn} · {whatsappDisplay}
              </span>
            </button>

            {/* Instant Linked Dispatch Confirmation + Direct WhatsApp Share Link */}
            {latestDispatchedReport && (
              <div className="bg-[#ebf7f5] border border-[#0f6b63] rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-[#0f6b63] shrink-0 mt-0.5" />
                    <div>
                      <div className="text-[14.5px] font-semibold text-[#0c534d]">
                        {saveConfirm || strings.reports.dispatchedTitle} (
                        {latestDispatchedReport.reportCode})
                      </div>
                      <p className="m-0 mt-0.5 text-[12.5px] text-[#2c4743]">
                        {strings.reports.dispatchedSubtitle(
                          formatWhatsappDisplay(latestDispatchedReport.whatsappNumber)
                        )}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Linked Destination Status Line (zero-pill crisp text indicators) */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] font-semibold text-[#0c534d] pt-1 border-t border-[#b9e2dc]">
                  <span className="inline-flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" />
                    {strings.reports.ashaDashboardTag}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" />
                    {strings.reports.doctorDashboardTag}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono-vitals">
                    <MessageCircle className="w-3.5 h-3.5" />
                    {strings.reports.whatsappTag}:{' '}
                    {formatWhatsappDisplay(latestDispatchedReport.whatsappNumber)}
                  </span>
                </div>

                {/* Direct WhatsApp Anchor (iframe-safe target="_blank") + Copy + Doctor Dashboard */}
                <div className="flex flex-wrap gap-2">
                  <a
                    href={buildWhatsappShareUrl(latestDispatchedReport, voiceLang)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onMarkWhatsappSent(latestDispatchedReport.id)}
                    className="flex-1 min-w-[200px] min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#15803d] hover:bg-[#166534] active:scale-[0.98] text-white font-semibold text-[13.5px] no-underline transition touch-manipulation"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>
                      {latestDispatchedReport.whatsappSent
                        ? strings.reports.whatsappOpenedTag
                        : `${strings.reports.openWhatsappBtn} (${formatWhatsappDisplay(latestDispatchedReport.whatsappNumber)})`}
                    </span>
                  </a>

                  <button
                    type="button"
                    onClick={() => void handleCopyReportText(latestDispatchedReport)}
                    className="min-h-[48px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white hover:bg-[#faf6ee] border border-[#b9e2dc] text-[#172a28] font-semibold text-[13px] cursor-pointer transition whitespace-nowrap"
                  >
                    {copiedReportId === latestDispatchedReport.id ? (
                      <>
                        <Check className="w-4 h-4 text-[#0f6b63]" />
                        {strings.reports.copiedBtn}
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 text-[#0f6b63]" />
                        {strings.reports.copyReportBtn}
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigateTab('doctor')}
                    className="min-h-[48px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#0f6b63] hover:bg-[#0c564f] text-white font-semibold text-[13px] cursor-pointer transition whitespace-nowrap"
                  >
                    <Stethoscope className="w-4 h-4 shrink-0" />
                    {strings.reports.viewDoctorDashboardBtn}
                  </button>
                </div>
              </div>
            )}

            {/* Quick Post-Scan Links to Advance Doctor Booking & Mother's Card */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onNavigateTab('appointments')}
                className="min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#faf6ee] hover:bg-[#f1e7d6] border border-[#e5dccd] text-[#172a28] font-semibold text-[13.5px] cursor-pointer transition"
              >
                <CalendarPlus className="w-4 h-4 text-[#a82436] shrink-0" />
                <span className="truncate">
                  {strings.scan.bookDoctorAdvancePrefix} {assignedDoctor.name}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('mother')}
                className="min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#faf6ee] hover:bg-[#f1e7d6] border border-[#e5dccd] text-[#172a28] font-semibold text-[13.5px] cursor-pointer transition whitespace-nowrap"
              >
                {strings.scan.openMotherCard} →
              </button>
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Always-Visible Friendly Ultrasound Probe Assistant */}
        <aside className="lg:col-span-5 bg-[#fffdf9] border border-[#e5dccd] rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            {/* Guide Header */}
            <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-[#efe7d8]">
              <div>
                <div className="text-[12px] font-semibold text-[#a82436]">
                  {strings.scan.aiAssistantEyebrow}
                </div>
                <h3 className="m-0 mt-0.5 text-[22px] font-semibold text-[#172a28]">
                  {strings.scan.aiAssistantTitle}
                </h3>
                <p className="m-0 mt-1 text-[13px] text-[#445956]">
                  {strings.scan.aiAssistantSubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenLiveVoice}
                className="min-h-[48px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#a82436] hover:bg-[#8d1d2d] active:scale-[0.97] text-white text-[13px] font-semibold cursor-pointer transition shrink-0 whitespace-nowrap touch-manipulation"
              >
                <AudioWaveform className="w-4 h-4 shrink-0" />
                {strings.scan.liveVoiceBtn}
              </button>
            </div>

            {/* Big Crystal-Clear Hand Action Banner */}
            <div className="bg-[#172a28] text-[#faf6ee] rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#e7c582]">
                <span>{strings.scan.doWithHandNow}</span>
                {aiResponse?.scanQuality === 'good' && (
                  <span className="text-[#5eead4]">{strings.scan.scanQualityGood}</span>
                )}
                {aiResponse?.scanQuality === 'adjust' && (
                  <span className="text-[#fde68a]">{strings.scan.scanQualityAdjust}</span>
                )}
              </div>
              <div className="text-[16px] font-semibold leading-snug text-white">
                {currentHandAction}
              </div>
            </div>

            {/* Captured Scan Thumbnail if inspected */}
            {capturedPreviewUrl && aiResponse && (
              <div className="flex items-center gap-3 bg-[#faf6ee] border border-[#e5dccd] rounded-xl p-2.5">
                <img
                  src={capturedPreviewUrl}
                  alt={strings.scan.aiInspectedScan}
                  referrerPolicy="no-referrer"
                  className="w-20 h-14 object-cover rounded-lg border border-[#d8ccb8] shrink-0 bg-black"
                />
                <div className="text-[12px] text-[#354845] leading-snug">
                  <strong className="block text-[#0f6b63]">{strings.scan.aiInspectedScan}</strong>
                  {aiResponse.recommendedNextStep}
                </div>
              </div>
            )}

            {/* Warm Spoken Reply Card + Listen Button */}
            <div className="bg-[#ebf7f5] border border-[#b9e2dc] rounded-2xl p-4 space-y-3">
              {aiLoading ? (
                <div className="flex items-center gap-2.5 text-[#0c534d] text-[14px] font-medium py-3">
                  <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                  {strings.scan.aiPreparing}
                </div>
              ) : (
                <>
                  <p className="m-0 text-[14.5px] leading-relaxed text-[#172a28] font-medium">
                    {currentSpokenText}
                  </p>
                  <ol className="m-0 pl-5 space-y-1.5 text-[13.5px] text-[#283c39]">
                    {currentChecklist.map((tip, i) => (
                      <li key={i}>{tip}</li>
                    ))}
                  </ol>
                </>
              )}

              {/* Easy, Thumb-Friendly Responsive Voice Controls */}
              <div className="pt-1 space-y-2">
                <div className="text-[11.5px] font-semibold text-[#0c534d]">
                  {strings.voice.quickVoiceBarLabel}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleToggleListenGuide}
                    disabled={aiLoading}
                    className={`min-h-[52px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-semibold text-[14px] cursor-pointer transition active:scale-[0.98] touch-manipulation ${
                      isSpeaking
                        ? 'bg-[#b6842c] hover:bg-[#996d22] text-white'
                        : 'bg-[#0f6b63] hover:bg-[#0c564f] text-white'
                    }`}
                  >
                    {isSpeaking ? (
                      <>
                        <VolumeX className="w-5 h-5 shrink-0" />
                        <span>{strings.voice.stopAudio}</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-5 h-5 shrink-0" />
                        <span>{strings.voice.listenInstructions}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleVoiceAskMic}
                    disabled={aiLoading}
                    className={`min-h-[52px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-semibold text-[14px] cursor-pointer transition active:scale-[0.98] touch-manipulation ${
                      isListeningMic
                        ? 'bg-[#a82436] text-white animate-pulse-mic shadow-md'
                        : 'bg-[#172a28] hover:bg-[#233f3c] text-[#faf6ee]'
                    }`}
                  >
                    {isListeningMic ? (
                      <>
                        <MicOff className="w-5 h-5 shrink-0" />
                        <span>{strings.voice.listeningTapStop}</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-5 h-5 shrink-0 text-[#5eead4]" />
                        <span>{strings.voice.tapToSpeak}</span>
                      </>
                    )}
                  </button>
                </div>

                {liveInterimTranscript && (
                  <div className="bg-white border border-[#b9e2dc] rounded-xl px-3.5 py-2 text-[13px] text-[#172a28]">
                    <span className="font-semibold text-[#0f6b63] mr-1.5">
                      {strings.voice.liveTranscriptPreview}
                    </span>
                    <span>{liveInterimTranscript}</span>
                  </div>
                )}
              </div>
            </div>

            {aiError && (
              <div className="text-[12.5px] text-[#8d1d2d] bg-[#fdf2f3] border border-[#f2c6cc] rounded-xl px-3.5 py-2.5">
                {aiError}
              </div>
            )}

            {/* One-Tap Quick Problem Buttons */}
            <div>
              <div className="text-[12px] font-semibold text-[#445956] mb-2">
                {strings.scan.quickHelpLabel}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {QUICK_HELP_PROMPTS[voiceLang].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    disabled={aiLoading}
                    onClick={() =>
                      void askAiScanCoach(item.prompt, {
                        includeScanImage: Boolean(item.inspectScan),
                      })
                    }
                    className={`min-h-[46px] px-3 py-2.5 rounded-xl text-left text-[13px] font-semibold cursor-pointer transition active:scale-[0.98] border ${
                      item.inspectScan
                        ? 'bg-[#fbf4e4] hover:bg-[#f5e7c9] border-[#e7c582] text-[#6d450b]'
                        : 'bg-[#faf6ee] hover:bg-[#f2e8d8] border-[#e5dccd] text-[#172a28]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {item.inspectScan && (
                        <Sparkles className="w-3.5 h-3.5 shrink-0 text-[#b6842c]" />
                      )}
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Type Any Question Bar */}
          <form
            onSubmit={handleSubmitQuestion}
            className="pt-3 border-t border-[#efe7d8] flex items-center gap-2"
          >
            <input
              type="text"
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              placeholder={strings.scan.askPlaceholder}
              className="flex-1 min-h-[48px] px-3.5 py-2 border border-[#d8ccb8] rounded-xl bg-white text-[14px]"
            />
            <button
              type="submit"
              disabled={aiLoading || !questionInput.trim()}
              aria-label={strings.liveAskBtn}
              className="min-h-[48px] min-w-[48px] px-4 rounded-xl bg-[#172a28] hover:bg-[#233f3c] active:scale-[0.97] disabled:opacity-50 text-white inline-flex items-center justify-center gap-1.5 font-semibold text-[13.5px] cursor-pointer transition shrink-0 whitespace-nowrap"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">{strings.liveAskBtn}</span>
            </button>
          </form>
        </aside>
      </div>

      {/* Collapsible Optional Vitals & Danger Signs Drawer */}
      <section className="bg-[#fffdf9] border border-[#e5dccd] rounded-2xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowVitalsDrawer((v) => !v)}
          className="w-full min-h-[56px] px-5 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#faf6ee] transition"
        >
          <div>
            <div className="text-[15px] font-semibold text-[#172a28]">
              {strings.scan.vitalsDrawerTitle} ({displayPatient.name})
            </div>
            <div className="text-[12.5px] text-[#445956] font-mono-vitals">
              {strings.scan.vitalsSummaryBp} {patient.bp || '—'} · {strings.scan.vitalsSummaryHb}{' '}
              {patient.hb || '—'} · {strings.scan.vitalsSummaryHeart} {patient.heart} ·{' '}
              {patient.dangerSigns.length} {strings.scan.vitalsWarningCount}
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#0f6b63] shrink-0 whitespace-nowrap">
            {showVitalsDrawer ? strings.scan.hideForm : strings.scan.openForm}
            {showVitalsDrawer ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </span>
        </button>

        {showVitalsDrawer && (
          <div className="p-5 pt-2 border-t border-[#efe7d8] space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <div>
                <label className="block text-[12px] font-semibold text-[#445956] mb-1">
                  {strings.scan.weeksPregnant}
                </label>
                <input
                  type="number"
                  min={8}
                  max={42}
                  value={patient.weeks}
                  onChange={(e) => {
                    const wk = Math.min(42, Math.max(8, parseInt(e.target.value, 10) || 8));
                    onUpdatePatient({ ...patient, weeks: wk, ega: `${wk}w 0d` }, 'ashaUpdate');
                  }}
                  className="w-full min-h-[42px] px-3 py-2 border border-[#d8ccb8] rounded-xl bg-white font-mono-vitals text-[14px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#445956] mb-1">
                  {strings.scan.babyPosition}
                </label>
                <select
                  value={patient.presentation}
                  onChange={(e) =>
                    onUpdatePatient(
                      { ...patient, presentation: e.target.value as Patient['presentation'] },
                      'ashaUpdate'
                    )
                  }
                  className="w-full min-h-[42px] px-3 py-2 border border-[#d8ccb8] rounded-xl bg-white text-[14px]"
                >
                  <option value="Cephalic">{translatePresentation('Cephalic', voiceLang)}</option>
                  <option value="Breech">{translatePresentation('Breech', voiceLang)}</option>
                  <option value="Transverse">{translatePresentation('Transverse', voiceLang)}</option>
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#445956] mb-1">
                  {strings.scan.heartbeatLabel}
                </label>
                <input
                  type="number"
                  min={80}
                  max={210}
                  value={patient.heart}
                  onChange={(e) =>
                    onUpdatePatient(
                      { ...patient, heart: parseInt(e.target.value, 10) || 140 },
                      'ashaUpdate'
                    )
                  }
                  className="w-full min-h-[42px] px-3 py-2 border border-[#d8ccb8] rounded-xl bg-white font-mono-vitals text-[14px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#445956] mb-1">
                  {strings.scan.bloodPressure}
                </label>
                <input
                  type="text"
                  value={patient.bp}
                  onChange={(e) => onUpdatePatient({ ...patient, bp: e.target.value }, 'ashaUpdate')}
                  className="w-full min-h-[42px] px-3 py-2 border border-[#d8ccb8] rounded-xl bg-white font-mono-vitals text-[14px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#445956] mb-1">
                  {strings.scan.hemoglobin}
                </label>
                <input
                  type="text"
                  value={patient.hb}
                  onChange={(e) => onUpdatePatient({ ...patient, hb: e.target.value }, 'ashaUpdate')}
                  className="w-full min-h-[42px] px-3 py-2 border border-[#d8ccb8] rounded-xl bg-white font-mono-vitals text-[14px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#445956] mb-1">
                  {strings.scan.amnioticFluid}
                </label>
                <select
                  value={patient.fluid}
                  onChange={(e) =>
                    onUpdatePatient(
                      { ...patient, fluid: e.target.value as Patient['fluid'] },
                      'ashaUpdate'
                    )
                  }
                  className="w-full min-h-[42px] px-3 py-2 border border-[#d8ccb8] rounded-xl bg-white text-[14px]"
                >
                  <option value="Normal">{translateFluid('Normal', voiceLang)}</option>
                  <option value="Low">{translateFluid('Low', voiceLang)}</option>
                  <option value="High">{translateFluid('High', voiceLang)}</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-[#fdf2f3] border border-[#f2c6cc] rounded-xl p-4 space-y-2">
                <div className="text-[13px] font-semibold text-[#7c1927]">
                  {strings.scan.tickDangerSigns}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {DANGER_SIGNS.map((sign) => {
                    const checked = patient.dangerSigns.includes(sign);
                    return (
                      <label
                        key={sign}
                        className="flex items-start gap-2 text-[13px] text-[#6e1a26] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleDangerSign(sign)}
                          className="w-4 h-4 mt-0.5 accent-[#a82436] shrink-0"
                        />
                        <span className={checked ? 'font-bold text-[#a82436]' : ''}>
                          {translateDangerSign(sign, voiceLang)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-[13px] font-semibold text-[#172a28]">
                  {strings.scan.ashaNotesLabel}
                </label>
                <textarea
                  rows={4}
                  value={displayPatient.remarks}
                  onChange={(e) =>
                    onUpdatePatient({ ...patient, remarks: e.target.value }, 'ashaUpdate')
                  }
                  placeholder={strings.scan.ashaNotesPlaceholder}
                  className="w-full p-3 border border-[#d8ccb8] rounded-xl bg-white text-[14px]"
                />
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ASHA Sent Reports Dashboard (Linked live to Doctor Dashboard & Assigned WhatsApp +91 9954573797) */}
      <section className="bg-[#fffdf9] border border-[#e5dccd] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-[#efe7d8]">
          <div>
            <h3 className="m-0 text-[20px] font-semibold text-[#172a28]">
              {strings.reports.ashaDashboardTitle}
            </h3>
            <p className="m-0 mt-1 text-[13px] text-[#445956]">
              {strings.reports.ashaDashboardSubtitle(whatsappDisplay)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('doctor')}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#faf6ee] hover:bg-[#f0e6d5] border border-[#e5dccd] text-[#172a28] font-semibold text-[13px] cursor-pointer transition whitespace-nowrap"
          >
            <Stethoscope className="w-4 h-4 text-[#0f6b63] shrink-0" />
            {strings.reports.viewDoctorDashboardBtn}
          </button>
        </div>

        {linkedReports.length === 0 ? (
          <p className="m-0 py-6 text-center text-[13.5px] text-[#445956]">
            {strings.reports.ashaEmptyState}
          </p>
        ) : (
          <div className="divide-y divide-[#efe7d8]">
            {linkedReports.map((rpt) => {
              const rptMotherName = localizePatientNameById(
                rpt.patientId,
                rpt.patientName,
                voiceLang
              );
              const rptWaDisplay = formatWhatsappDisplay(rpt.whatsappNumber);
              const rptRiskColor =
                rpt.riskLevel === 'high'
                  ? 'text-[#a82436]'
                  : rpt.riskLevel === 'medium'
                    ? 'text-[#9a6312]'
                    : 'text-[#0f6b63]';

              return (
                <div
                  key={rpt.id}
                  className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] font-semibold text-[#172a28]">
                      <span>{rptMotherName}</span>
                      <span className="text-[#9aa8a5]" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono-vitals text-[13px] text-[#0f6b63]">
                        {rpt.reportCode}
                      </span>
                      <span className="text-[#9aa8a5]" aria-hidden="true">
                        ·
                      </span>
                      <span className={`text-[13px] font-bold ${rptRiskColor}`}>
                        {rpt.riskBadge}
                      </span>
                    </div>

                    <div className="text-[12.5px] text-[#445956] font-mono-vitals">
                      {rpt.patientWeeks} {strings.weeksShort} · {strings.scan.vitalsSummaryBp}{' '}
                      {rpt.bp} · {strings.scan.vitalsSummaryHb} {rpt.hb} ·{' '}
                      {strings.scan.vitalsSummaryHeart} {rpt.heart} {strings.bpmUnit} ·{' '}
                      {rpt.createdAtLabel}
                    </div>

                    {/* Linked Delivery Trail */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] font-semibold">
                      <span className="inline-flex items-center gap-1 text-[#0f6b63]">
                        <Check className="w-3.5 h-3.5" />
                        {strings.reports.ashaDashboardTag}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#0f6b63]">
                        <Check className="w-3.5 h-3.5" />
                        {strings.reports.doctorDashboardTag}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-mono-vitals ${
                          rpt.whatsappSent ? 'text-[#15803d]' : 'text-[#445956]'
                        }`}
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        {strings.reports.whatsappTag} {rptWaDisplay}
                        {rpt.whatsappSent ? ` (${strings.reports.whatsappOpenedTag})` : ''}
                      </span>
                      <span
                        className={
                          rpt.doctorReviewed ? 'text-[#0c534d]' : 'text-[#9a6312]'
                        }
                      >
                        ·{' '}
                        {rpt.doctorReviewed
                          ? `${strings.reports.reviewedSyncedTag}: ${translateDoctorStatus(
                              rpt.doctorStatus,
                              voiceLang
                            )}`
                          : strings.reports.awaitingReviewTag}
                      </span>
                    </div>

                    {/* Live Synced Doctor Feedback when reviewed */}
                    {rpt.doctorReviewed && rpt.doctorFeedback && (
                      <div className="mt-1.5 bg-[#ebf7f5] border border-[#b9e2dc] rounded-xl px-3.5 py-2 text-[13px] text-[#172a28]">
                        <strong className="text-[#0c534d]">
                          {strings.reports.doctorFeedbackLabel}:{' '}
                        </strong>
                        {rpt.doctorFeedback}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                      href={buildWhatsappShareUrl(rpt, voiceLang)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => onMarkWhatsappSent(rpt.id)}
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#15803d] hover:bg-[#166534] active:scale-[0.98] text-white font-semibold text-[12.5px] no-underline transition whitespace-nowrap"
                    >
                      <MessageCircle className="w-4 h-4 shrink-0" />
                      {rpt.whatsappSent
                        ? strings.reports.whatsappOpenedTag
                        : strings.reports.openWhatsappBtn}
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleCopyReportText(rpt)}
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#faf6ee] hover:bg-[#f0e6d5] border border-[#e5dccd] text-[#172a28] font-semibold text-[12.5px] cursor-pointer transition whitespace-nowrap"
                    >
                      {copiedReportId === rpt.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#0f6b63]" />
                          {strings.reports.copiedBtn}
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-[#0f6b63]" />
                          {strings.reports.copyReportBtn}
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
