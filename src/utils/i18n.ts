import {
  AppointmentStatus,
  DoctorProfile,
  DoctorReviewStatus,
  Patient,
  ProbeIssueCode,
  TabId,
  VoiceLangCode,
} from '../types';
import { UltrasoundScanKey } from '../data/ultrasoundScans';

export interface UiStrings {
  brandName: string;
  brandSub: string;
  handsFreeVoiceCta: string;
  emergencyWord: string;
  languageLabel: string;
  weeksUnit: string;
  weeksShort: string;
  yearsShort: string;
  bpmUnit: string;
  tabs: Record<TabId, string>;
  cloudSignIn: string;
  cloudSignOut: string;
  cloudSynced: string;
  cloudLocalMode: string;
  // Legacy & shared keys kept for compatibility
  heroVoiceCta: string;
  cardHeritage2Title: string;
  cardHeritage3Title: string;
  ashaTitle: string;
  ashaSubtitle: string;
  recordGeminiBtn: string;
  stopGeminiBtn: string;
  transcribingGemini: string;
  chatTitle: string;
  chatSubtitle: string;
  chatWelcomeHeading: string;
  chatWelcomeBody: string;
  chatInputPlaceholder: string;
  sanctuaryTitle: string;
  sanctuaryCollapse: string;
  sanctuaryExpand: string;
  doctorTitle: string;
  doctorSubtitle: string;
  motherTitle: string;
  motherSubtitle: string;
  settingsTitle: string;
  settingsSubtitle: string;
  // LiveVoiceCompanion + Audio-Only Probe Alerts
  liveCompanionTitle: string;
  liveCompanionSubtitle: string;
  liveCompanionBrand: string;
  liveStart: string;
  liveEnd: string;
  liveConnecting: string;
  liveListening: string;
  liveMuted: string;
  liveYou: string;
  liveAssistantName: string;
  liveAskPlaceholder: string;
  liveAskBtn: string;
  liveAudioOnlyMode: string;
  liveFullViewMode: string;
  liveAudioOnlyBanner: string;
  liveProbeAlertOn: string;
  liveProbeAlertOff: string;
  liveStartRequiredErr: string;
  liveMicUnavailableErr: string;
  liveServerErr: string;
  liveDockIdleHint: string;
  liveDockListeningHint: string;
  liveTestAlertBtn: string;
  // Probe Alignment Issue Labels
  probeIssues: Record<ProbeIssueCode, string>;
  // ScanGuideTab
  scan: {
    noMothers: string;
    scanningMother: string;
    voiceGuideOn: string;
    voiceGuideOff: string;
    newMother: string;
    close: string;
    motherName: string;
    motherNamePlaceholder: string;
    village: string;
    villagePlaceholder: string;
    age: string;
    weeks: string;
    phoneOptional: string;
    phonePlaceholder: string;
    addAndStartScan: string;
    stepShortTitles: [string, string, string, string, string];
    stepActionLabels: [string, string, string, string, string];
    scannerHeading: string;
    scannerSubtitle: string;
    lastScanPrefix: string;
    savedWord: string;
    readyToScan: string;
    overlayTitle: string;
    motherTag: string;
    overlayOn: string;
    overlayOff: string;
    trim1: string;
    trim2: string;
    trim3: string;
    notchHead: string;
    notchRight: string;
    probeSensorTitle: string;
    audioOnlyAlertsBtn: string;
    audioOnlyActiveBtn: string;
    sweepRunning: string;
    aiCheckingScan: string;
    saveConfirmMsg: string;
    bookDoctorAdvancePrefix: string;
    openMotherCard: string;
    aiAssistantEyebrow: string;
    aiAssistantTitle: string;
    aiAssistantSubtitle: string;
    liveVoiceBtn: string;
    doWithHandNow: string;
    scanQualityGood: string;
    scanQualityAdjust: string;
    aiInspectedScan: string;
    aiPreparing: string;
    stopSpeaking: string;
    listenAiBtn: string;
    quickHelpLabel: string;
    askPlaceholder: string;
    voiceNotSupported: string;
    micError: string;
    aiConnectError: string;
    vitalsDrawerTitle: string;
    vitalsSummaryBp: string;
    vitalsSummaryHb: string;
    vitalsSummaryHeart: string;
    vitalsWarningCount: string;
    hideForm: string;
    openForm: string;
    weeksPregnant: string;
    babyPosition: string;
    heartbeatLabel: string;
    bloodPressure: string;
    hemoglobin: string;
    amnioticFluid: string;
    tickDangerSigns: string;
    ashaNotesLabel: string;
    ashaNotesPlaceholder: string;
  };
  // AppointmentsTab
  appointments: {
    noMothers: string;
    eyebrow: string;
    heading: string;
    subtitle: string;
    bookingForMother: string;
    assignedForPrefix: string;
    experienceSuffix: string;
    selectedForBooking: string;
    viewPortfolioBook: string;
    doctorPortfolioEyebrow: string;
    careAreasHeading: string;
    assignedVillages: string;
    clinicHelpline: string;
    freeBenefitsHeading: string;
    callHospitalDesk: string;
    bookingEyebrow: string;
    reserveSlotPrefix: string;
    patientLabel: string;
    confirmedHeading: string;
    tokenLabel: string;
    motherLabel: string;
    doctorLabel: string;
    dateTimeLabel: string;
    hospitalLabel: string;
    stopReading: string;
    readAloud: string;
    bookAnotherDate: string;
    step1Date: string;
    step2Slot: string;
    step3Reason: string;
    optionalNoteLabel: string;
    optionalNotePlaceholder: string;
    slotTakenError: string;
    confirmBtnPrefix: string;
    upcomingHeading: string;
    upcomingSubtitle: (motherCount: number, motherName: string, otherCount: number) => string;
    emptyList: string;
    listen: string;
    stop: string;
    done: string;
    cancel: string;
  };
  // MotherTab
  mother: {
    noCard: string;
    eyebrow: string;
    selectCard: string;
    babyHeartbeat: string;
    babyPosition: string;
    bloodPressure: string;
    hemoglobin: string;
    notRecorded: string;
    ultrasoundLabel: string;
    carePlanTitle: string;
    doctorNoteLabel: string;
    stopReading: string;
    readAloudBtn: string;
    advanceApptTitle: string;
    bookAdvanceSlot: string;
    assignedDoctorPrefix: string;
    bookAdvanceHint: string;
    dangerSignsTitle: string;
    markedToday: string;
    safetyTitle: string;
    safetyBody: (emergencyNumber: string, workerName: string) => string;
    callEmergencyPrefix: string;
    printCard: string;
    recentHistory: string;
  };
  // DoctorTab
  doctor: {
    noRecords: string;
    eyebrow: string;
    filterAll: string;
    filterHigh: string;
    filterMedium: string;
    filterPending: string;
    filterReviewed: string;
    caseQueueTitle: string;
    caseQueueSubtitle: string;
    noMatches: string;
    clinicalReview: string;
    radarTitle: string;
    radarIdeal: string;
    radarMetrics: {
      bp: string;
      hb: string;
      fhr: string;
      presentation: string;
      placentaFluid: string;
      safety: string;
    };
    bpHbLabel: string;
    fhrLabel: string;
    presentationEgaLabel: string;
    placentaFluidLabel: string;
    sonogramLabel: string;
    ashaNotesTitle: string;
    noNotesYet: string;
    bookedVisitsTitle: string;
    doctorNotesLabel: string;
    doctorNotesPlaceholder: string;
    approveAnc: string;
    flagUrgent: string;
    referFru: string;
    statusUpdated: (status: string, name: string) => string;
    careTimeline: string;
  };
  // SettingsTab
  settings: {
    eyebrow: string;
    prefsTitle: string;
    facilityLabel: string;
    workerLabel: string;
    emergencyLabel: string;
    whatsappLabel: string;
    whatsappHint: string;
    langLabel: string;
    speedLabel: string;
    saveBtn: string;
    testReadoutBtn: string;
    stopTestBtn: string;
    savedCloud: string;
    savedLocal: string;
    cloudTitle: string;
    cloudBody: string;
    signedInWorker: string;
    offlineTitle: string;
    offlineBody: string;
    exportJsonBtn: (count: number) => string;
    resetDemoBtn: string;
    resetConfirmPrompt: string;
    yesReset: string;
    cancel: string;
    resetDoneNotice: string;
    disclaimerLabel: string;
  };
  // UltrasoundCanvas controls
  canvas: {
    freezeFrame: string;
    resumeLive: string;
    uploadPhoto: string;
    moreTools: string;
    hideTools: string;
    scanView: string;
    uploadedPhoto: string;
    autoTag: string;
    backToAuto: string;
    measureOn: string;
    measure: string;
    savePng: string;
    imageUrl: string;
    brightness: string;
    urlPlaceholder: string;
    loadScan: string;
    savedScanTitle: string;
    downloadPng: string;
    caliperStep1: string;
    caliperStep2: string;
    caliperDonePrefix: string;
    hudMother: string;
    hudWeeks: string;
    hudHeart: string;
    hudProbe: string;
    hudFrozen: string;
    hudSweep: string;
    hudLive: string;
    hudWave: string;
    hudFluid: string;
    hudStage: string;
  };
  // Linked ASHA -> Doctor Dashboard + ASHA Dashboard + WhatsApp Report System
  reports: {
    sendLinkedBtn: string;
    dispatchedTitle: string;
    dispatchedSubtitle: (whatsappDisplay: string) => string;
    ashaDashboardTag: string;
    doctorDashboardTag: string;
    whatsappTag: string;
    openWhatsappBtn: string;
    whatsappOpenedTag: string;
    copyReportBtn: string;
    copiedBtn: string;
    viewDoctorDashboardBtn: string;
    ashaDashboardTitle: string;
    ashaDashboardSubtitle: (whatsappDisplay: string) => string;
    ashaEmptyState: string;
    doctorInboxTitle: string;
    doctorInboxSubtitle: (count: number, pendingCount: number) => string;
    doctorEmptyInbox: string;
    openCaseBtn: string;
    activeCaseTag: string;
    awaitingReviewTag: string;
    reviewedSyncedTag: string;
    doctorFeedbackLabel: string;
    sentByLabel: string;
    unreviewedBadge: (count: number) => string;
  };
  // Responsive Voice Controls
  voice: {
    tapToSpeak: string;
    listeningTapStop: string;
    listenInstructions: string;
    stopAudio: string;
    quickVoiceBarLabel: string;
    liveTranscriptPreview: string;
    mobileVoiceFab: string;
  };
  footerLine1: string;
  footerDisclaimer: string;
}

export const UI_STRINGS: Record<VoiceLangCode, UiStrings> = {
  'as-IN': {
    brandName: 'আই-স্কেন',
    brandSub: 'অসম মাতৃ স্বাস্থ্য আৰু স্নেহ যতন',
    handsFreeVoiceCta: 'কণ্ঠ সহায়ক',
    emergencyWord: 'জৰুৰীকালীন',
    languageLabel: 'ভাষা',
    weeksUnit: 'সপ্তাহ',
    weeksShort: 'সপ্তাহ',
    yearsShort: 'বছৰ',
    bpmUnit: 'স্পন্দন/মিনিট',
    tabs: {
      scan: 'স্কেন গাইড',
      appointments: 'চিকিৎসক বুকিং',
      mother: 'মাতৃৰ কাৰ্ড',
      doctor: 'চিকিৎসকৰ পৰীক্ষা',
      settings: 'ছেটিংছ',
    },
    cloudSignIn: 'ক্লাউডত লগ-ইন',
    cloudSignOut: 'ছাইন আউট',
    cloudSynced: 'ক্লাউডত সংৰক্ষিত',
    cloudLocalMode: 'অফলাইন ম’ড',
    heroVoiceCta: 'আই-সখী কণ্ঠ সহায়ক',
    cardHeritage2Title: 'প্ৰশিক্ষিত আশা কৰ্মীৰ নিৰ্ভৰযোগ্য সেৱা',
    cardHeritage3Title: 'সুস্থ মাতৃ, হাঁহিমুখীয়া নৱজাতক',
    ashaTitle: 'আশা / স্বাস্থ্য কৰ্মী পৰীক্ষা',
    ashaSubtitle: 'মাতৃৰ তথ্য, কণ্ঠ লিপি আৰু আল্ট্ৰাছাউণ্ড চুইপ পৰিচালনা কৰক।',
    recordGeminiBtn: 'কণ্ঠ ৰেকৰ্ড কৰক',
    stopGeminiBtn: 'ৰেকৰ্ড বন্ধ কৰক',
    transcribingGemini: 'কণ্ঠ লিখা হৈ আছে...',
    chatTitle: 'আই-সখী সহায়ক',
    chatSubtitle: 'মাতৃ স্বাস্থ্যৰ প্ৰশ্ন সোধক',
    chatWelcomeHeading: 'নমস্কাৰ! মই আই-সখী।',
    chatWelcomeBody: 'গৰ্ভৱতী মাতৃৰ যত্ন আৰু স্কেনৰ বিষয়ে অসমীয়াত সোধক।',
    chatInputPlaceholder: 'আপোনাৰ প্ৰশ্ন লিখক...',
    sanctuaryTitle: 'মাতৃ যত্ন কক্ষ',
    sanctuaryCollapse: 'সৰু কৰক',
    sanctuaryExpand: 'ডাঙৰ কৰক',
    doctorTitle: 'চিকিৎসকৰ টেলি-পৰীক্ষা',
    doctorSubtitle:
      'উচ্চ বিপদৰ মাতৃসকলক অগ্ৰাধিকাৰ দিয়ক, স্বাস্থ্য সূচক আৰু টোকা চাওক, আৰু প্ৰয়োজনত চিকিৎসালয়লৈ প্ৰেৰণ কৰক।',
    motherTitle: 'মাতৃৰ যত্ন কাৰ্ড',
    motherSubtitle:
      'মাতৃ আৰু পৰিয়ালৰ বাবে সহজ স্বাস্থ্য সাৰাংশ, কণ্ঠস্বৰ নিৰ্দেশনা আৰু ১০৮ জৰুৰীকালীন সুৰক্ষা ব্যৱস্থা।',
    settingsTitle: 'স্বাস্থ্য কেন্দ্ৰ আৰু কণ্ঠ ছেটিংছ',
    settingsSubtitle:
      'আপোনাৰ স্বাস্থ্য কেন্দ্ৰৰ নাম, আশা কৰ্মী, ভাষা আৰু অফলাইন সংৰক্ষণ ব্যৱস্থা সলনি কৰক।',
    liveCompanionTitle: 'আই-সখী লাইভ কণ্ঠ সহায়ক',
    liveCompanionSubtitle:
      'স্ক্ৰীণত চকু ৰাখিয়েই পোনপটীয়াকৈ অসমীয়াত কণ্ঠ নিৰ্দেশনা আৰু প্ৰ’ব সতৰ্কবাণী শুনক।',
    liveCompanionBrand: 'আই-সখী',
    liveStart: 'লাইভ কণ্ঠ আৰম্ভ কৰক',
    liveEnd: 'বন্ধ কৰক',
    liveConnecting: 'সংযোগ হৈ আছে...',
    liveListening: 'শুনি আছোঁ — কওক',
    liveMuted: 'মাইক বন্ধ',
    liveYou: 'আপুনি',
    liveAssistantName: 'আই-সখী',
    liveAskPlaceholder: 'অসমীয়াত যিকোনো প্ৰশ্ন লিখক...',
    liveAskBtn: 'সোধক',
    liveAudioOnlyMode: 'কেৱল অডিঅ’ সতৰ্কবাণী',
    liveFullViewMode: 'সম্পূৰ্ণ পৰ্দা',
    liveAudioOnlyBanner: 'পৰ্দাত চকু ৰাখক — প্ৰ’ব বেকা হ’লে শব্দ আৰু কণ্ঠই লগে লগে জনাব।',
    liveProbeAlertOn: 'প্ৰ’ব সতৰ্কবাণী চালু',
    liveProbeAlertOff: 'প্ৰ’ব সতৰ্কবাণী বন্ধ',
    liveStartRequiredErr: 'আই-সখীক সুধিবলৈ প্ৰথমে লাইভ কণ্ঠ আৰম্ভ কৰক।',
    liveMicUnavailableErr: 'মাইক্ৰ’ফোন উপলব্ধ নহয় — তলত বুটাম টিপি বা লিখি প্ৰশ্ন সোধক।',
    liveServerErr: 'এই মুহূৰ্তত লাইভ কণ্ঠ চাৰ্ভাৰৰ সৈতে সংযোগ কৰিব পৰা নগ’ল।',
    liveDockIdleHint: 'প্ৰ’ব ভুল অৱস্থানত থাকিলে তৎক্ষণাত অডিঅ’ সতৰ্কবাণী বাজিব।',
    liveDockListeningHint: 'লাইভ কণ্ঠ চালু আছে — স্ক্ৰীণত মন দিয়ক।',
    liveTestAlertBtn: 'প্ৰ’ব সতৰ্কবাণী শুনক',
    probeIssues: {
      aligned: 'প্ৰ’ব সঠিক আছে',
      tilt_wrong: 'কোণ বেকা হৈছে',
      notch_flipped: 'ৰঙা চিন ওলোটা',
      air_gap: 'বায়ু আছে / জেল দিয়ক',
      off_center: 'শিশু কাষলৈ গৈছে',
    },
    scan: {
      noMothers: 'কোনো মাতৃ যোগ কৰা হোৱা নাই',
      scanningMother: 'পৰীক্ষাৰ বাবে মাতৃ',
      voiceGuideOn: 'কণ্ঠ নিৰ্দেশনা: চালু',
      voiceGuideOff: 'কণ্ঠ নিৰ্দেশনা: বন্ধ',
      newMother: 'নতুন মাতৃ',
      close: 'বন্ধ কৰক',
      motherName: 'মাতৃৰ নাম',
      motherNamePlaceholder: 'যেনে: প্ৰণিতা দেৱী',
      village: 'গাঁও',
      villagePlaceholder: 'যেনে: জাগীৰোড',
      age: 'বয়স',
      weeks: 'সপ্তাহ',
      phoneOptional: 'ফোন নম্বৰ (ঐচ্ছিক)',
      phonePlaceholder: '১০ অংকৰ নম্বৰ',
      addAndStartScan: 'যোগ কৰক আৰু স্কেন আৰম্ভ কৰক',
      stepShortTitles: [
        '১. মাতৃ আৰু জেল',
        '২. প্ৰ’ব ধৰা',
        '৩. লাহে লাহে ঘূৰোৱা',
        '৪. স্কেন ক্লিক',
        '৫. সংৰক্ষণ আৰু বুকিং',
      ],
      stepActionLabels: [
        'জেল লগোৱা হ’ল — পৰৱৰ্তী: প্ৰ’ব ধৰক',
        'প্ৰ’ব সঠিককৈ ধৰিছোঁ — পৰৱৰ্তী: চুইপ কৰক',
        'নিৰ্দেশিত স্কেন চুইপ চলাওক',
        'স্পষ্ট স্কেন ক্লিক কৰক আৰু পৰীক্ষা কৰক',
        'মাতৃৰ কাৰ্ডত স্কেন সংৰক্ষণ কৰক',
      ],
      scannerHeading: 'নিৰ্দেশিত আল্ট্ৰাছাউণ্ড স্কেনাৰ',
      scannerSubtitle: '১ ৰ পৰা ৫ নং ধাপ অনুসৰণ কৰক — সহায়ক যন্ত্ৰই প্ৰ’বৰ কোণ আৰু ছবি পৰীক্ষা কৰিব।',
      lastScanPrefix: 'শেষ স্কেন:',
      savedWord: 'সংৰক্ষিত',
      readyToScan: 'স্কেনৰ বাবে সাজু',
      overlayTitle: 'ত্ৰৈমাসিক প্ৰ’ব গাইড অভাৰলে',
      motherTag: 'মাতৃ',
      overlayOn: 'গাইড চালু',
      overlayOff: 'গাইড বন্ধ',
      trim1: '১ম ত্ৰৈমাসিক (≤১৩)',
      trim2: '২য় ত্ৰৈমাসিক (১৪–২৭)',
      trim3: '৩য় ত্ৰৈমাসিক (২৮–৪২)',
      notchHead: 'চিন ↑ মূৰৰ ফালে',
      notchRight: 'চিন → সোঁফালে',
      probeSensorTitle: 'প্ৰ’ব অৱস্থান পৰীক্ষা আৰু অডিঅ’ সতৰ্কবাণী',
      audioOnlyAlertsBtn: 'কেৱল অডিঅ’ সতৰ্কবাণী চালু কৰক',
      audioOnlyActiveBtn: 'অডিঅ’ সতৰ্কবাণী চালু আছে',
      sweepRunning: 'নিৰ্দেশিত স্কেন চলি আছে...',
      aiCheckingScan: 'স্কেন ছবি পৰীক্ষা কৰি থকা হৈছে...',
      saveConfirmMsg: 'স্কেন মাতৃৰ কাৰ্ডত সংৰক্ষণ হ’ল আৰু চিকিৎসকৰ পৰীক্ষাৰ বাবে পঠিওৱা হ’ল।',
      bookDoctorAdvancePrefix: 'আগতীয়া এপইণ্টমেণ্ট বুক কৰক:',
      openMotherCard: 'মাতৃৰ কাৰ্ড খোলক',
      aiAssistantEyebrow: 'বন্ধুত্বপূৰ্ণ প্ৰ’ব সহায়ক',
      aiAssistantTitle: 'আই-সখী স্কেন গাইড',
      aiAssistantSubtitle: 'অসমীয়াত ধাপে ধাপে আপোনাৰ হাতক নিৰ্দেশনা দিয়ে।',
      liveVoiceBtn: 'লাইভ কণ্ঠ',
      doWithHandNow: 'এতিয়া হাতেৰে এইটো কৰক',
      scanQualityGood: 'ছবিৰ মান: স্পষ্ট',
      scanQualityAdjust: 'অলপ সলনি কৰিব লাগিব',
      aiInspectedScan: 'স্কেন ছবি পৰীক্ষা সম্পূৰ্ণ',
      aiPreparing: 'আই-সখীয়ে নিৰ্দেশনা সাজু কৰি আছে...',
      stopSpeaking: 'কথা বন্ধ কৰক',
      listenAiBtn: 'নিৰ্দেশনা শুনক (অসমীয়া)',
      quickHelpLabel: 'তৎক্ষণাত সহায় লাগেনে? এটা বুটাম টিপক:',
      askPlaceholder: 'প্ৰ’ব ধৰা বা স্কেনৰ বিষয়ে যিকোনো কথা সোধক...',
      voiceNotSupported: 'এই ব্ৰাউজাৰত কণ্ঠ লিখা সমৰ্থিত নহয়। ওপৰৰ বুটাম টিপক বা লাইভ কণ্ঠ ব্যৱহাৰ কৰক।',
      micError: 'মাইক্ৰ’ফোন শুনা নগ’ল। ওপৰৰ বুটাম টিপক বা চমুকৈ লিখক।',
      aiConnectError: 'এই মুহূৰ্তত স্কেন গাইডৰ সৈতে সংযোগ কৰিব পৰা নগ’ল। পুনৰ চেষ্টা কৰক।',
      vitalsDrawerTitle: 'ঐচ্ছিক: স্বাস্থ্য তথ্য, শিশুৰ অৱস্থান আৰু বিপদৰ লক্ষণ সলনি কৰক',
      vitalsSummaryBp: 'ৰক্তচাপ',
      vitalsSummaryHb: 'হিম’গ্লবিন',
      vitalsSummaryHeart: 'হৃদস্পন্দন',
      vitalsWarningCount: 'বিপদৰ লক্ষণ',
      hideForm: 'বন্ধ কৰক',
      openForm: 'খোলক',
      weeksPregnant: 'গৰ্ভকাল (সপ্তাহ)',
      babyPosition: 'শিশুৰ অৱস্থান',
      heartbeatLabel: 'হৃদস্পন্দন',
      bloodPressure: 'ৰক্তচাপ',
      hemoglobin: 'হিম’গ্লবিন',
      amnioticFluid: 'গৰ্ভৰ পানী',
      tickDangerSigns: 'কোনো বিপদৰ লক্ষণ থাকিলে চিহ্নিত কৰক',
      ashaNotesLabel: 'আশা কৰ্মীৰ টোকা (চিকিৎসকৰ বাবে)',
      ashaNotesPlaceholder: 'চিকিৎসকৰ বাবে যিকোনো লক্ষণ বা পৰ্যবেক্ষণ লিখক...',
    },
    appointments: {
      noMothers: 'কোনো মাতৃ পঞ্জীয়ন হোৱা নাই',
      eyebrow: 'অসমৰ নিৰ্ধাৰিত স্ত্ৰীৰোগ বিশেষজ্ঞ চিকিৎসক প’ৰ্টফলিঅ’',
      heading: 'আগতীয়াকৈ চিকিৎসকৰ সময় বুক কৰক',
      subtitle:
        'মাতৃ আৰু আশা কৰ্মীসকলে নিৰ্ধাৰিত চিকিৎসকৰ বিৱৰণ, বহিঃবিভাগৰ সময়সূচী চাই দীঘলীয়া শাৰীত নৰৈ আগতীয়াকৈ সময় বুক কৰিব পাৰে।',
      bookingForMother: 'মাতৃ নিৰ্বাচন কৰক',
      assignedForPrefix: 'নিৰ্ধাৰিত চিকিৎসক:',
      experienceSuffix: 'বছৰৰ অভিজ্ঞতা',
      selectedForBooking: 'বুকিঙৰ বাবে নিৰ্বাচিত',
      viewPortfolioBook: 'বিৱৰণ চাওক আৰু বুক কৰক',
      doctorPortfolioEyebrow: 'চিকিৎসকৰ পৰিচয়',
      careAreasHeading: 'মাতৃ যত্নৰ বিশেষ ক্ষেত্ৰ',
      assignedVillages: 'নিৰ্ধাৰিত গাঁওসমূহ',
      clinicHelpline: 'চিকিৎসালয় সহায় নম্বৰ',
      freeBenefitsHeading: 'বিনামূলীয়া চৰকাৰী মাতৃ স্বাস্থ্য সুবিধা',
      callHospitalDesk: 'চিকিৎসালয়ত ফোন কৰক',
      bookingEyebrow: 'সহজ ৩-ধাপৰ আগতীয়া বুকিং',
      reserveSlotPrefix: 'সময় সংৰক্ষণ কৰক:',
      patientLabel: 'মাতৃ:',
      confirmedHeading: 'আগতীয়া এপইণ্টমেণ্ট নিশ্চিত হ’ল!',
      tokenLabel: 'টোকেন:',
      motherLabel: 'মাতৃ:',
      doctorLabel: 'চিকিৎসক:',
      dateTimeLabel: 'তাৰিখ আৰু সময়:',
      hospitalLabel: 'চিকিৎসালয়:',
      stopReading: 'পঢ়া বন্ধ কৰক',
      readAloud: 'বুকিং বিৱৰণ শুনক',
      bookAnotherDate: 'আন তাৰিখ বুক কৰক',
      step1Date: '১. অহা তাৰিখ বাছনি কৰক (পৰৱৰ্তী ২ সপ্তাহ)',
      step2Slot: '২. সময় বাছনি কৰক',
      step3Reason: '৩. সাক্ষাতৰ কাৰণ',
      optionalNoteLabel: 'চিকিৎসকৰ বাবে ঐচ্ছিক টোকা (স্কেনৰ সাৰাংশ স্বয়ংক্ৰিয়ভাৱে সংযুক্ত হ’ব)',
      optionalNotePlaceholder: 'যেনে: আজিৰ আল্ট্ৰাছাউণ্ড স্কেন আৰু তেজৰ ৰিপ’ৰ্ট পৰীক্ষা কৰিবলৈ অনুৰোধ',
      slotTakenError: 'এই সময়টো ইতিমধ্যে বুক কৰা হৈছে। অনুগ্ৰহ কৰি আন এটা খালী সময় বাছনি কৰক।',
      confirmBtnPrefix: 'আগতীয়া এপইণ্টমেণ্ট নিশ্চিত কৰক',
      upcomingHeading: 'আগন্তুক এপইণ্টমেণ্টসমূহ',
      upcomingSubtitle: (mCount, mName, oCount) =>
        `${mName}-ৰ বাবে ${mCount} টা আৰু আন মাতৃসকলৰ বাবে ${oCount} টা বুকিং দেখুওৱা হৈছে`,
      emptyList: 'এতিয়ালৈকে কোনো আগতীয়া এপইণ্টমেণ্ট বুক কৰা হোৱা নাই। ওপৰত তাৰিখ আৰু সময় বাছনি কৰক।',
      listen: 'শুনক',
      stop: 'বন্ধ',
      done: 'সম্পন্ন',
      cancel: 'বাতিল',
    },
    mother: {
      noCard: 'কোনো মাতৃৰ কাৰ্ড উপলব্ধ নহয়',
      eyebrow: 'আই-স্কেন পৰিয়ালৰ স্মাৰক কাৰ্ড',
      selectCard: 'মাতৃৰ কাৰ্ড বাছনি কৰক',
      babyHeartbeat: 'শিশুৰ হৃদস্পন্দন',
      babyPosition: 'শিশুৰ অৱস্থান',
      bloodPressure: 'ৰক্তচাপ',
      hemoglobin: 'হিম’গ্লবিন',
      notRecorded: 'নথিভুক্ত হোৱা নাই',
      ultrasoundLabel: 'শিশুৰ আল্ট্ৰাছাউণ্ড',
      carePlanTitle: 'আপোনাৰ ব্যক্তিগত যত্ন পৰিকল্পনা',
      doctorNoteLabel: 'চিকিৎসকৰ পৰামৰ্শ:',
      stopReading: 'পঢ়া বন্ধ কৰক',
      readAloudBtn: 'নিৰ্দেশনা শুনক (অসমীয়া)',
      advanceApptTitle: 'আগতীয়া চিকিৎসক এপইণ্টমেণ্ট',
      bookAdvanceSlot: 'আগতীয়া সময় বুক কৰক',
      assignedDoctorPrefix: 'নিৰ্ধাৰিত চিকিৎসক:',
      bookAdvanceHint: 'পৰৱৰ্তী পৰীক্ষাৰ বাবে আগতীয়াকৈ সময় সংৰক্ষণ কৰিবলৈ ওপৰৰ বুটাম টিপক।',
      dangerSignsTitle: 'বিপদৰ লক্ষণ — তৎক্ষণাত চিকিৎসালয়লৈ যাওক',
      markedToday: '(আজি চিহ্নিত)',
      safetyTitle: '২৪ ঘণ্টীয়া অসম মাতৃ সুৰক্ষা সেৱা',
      safetyBody: (em, worker) =>
        `বিনামূলীয়া মৃত্যুঞ্জয় ${em} এম্বুলেঞ্চ সেৱা দিন-ৰাতি সাজু আছে। কোনো বিপদৰ লক্ষণ দেখিলে আশা কৰ্মী ${worker}-ৰ সৈতে যোগাযোগ কৰক বা তৎক্ষণাত ${em} নম্বৰত ফোন কৰক।`,
      callEmergencyPrefix: 'জৰুৰীকালীন ফোন কৰক',
      printCard: 'মাতৃৰ কাৰ্ড প্ৰিণ্ট কৰক',
      recentHistory: 'শেহতীয়া পৰীক্ষাৰ বিৱৰণ',
    },
    doctor: {
      noRecords: 'কোনো ৰোগীৰ তথ্য উপলব্ধ নহয়',
      eyebrow: 'চিকিৎসক টেলি-পৰীক্ষা ব্যৱস্থা',
      filterAll: 'সকলো',
      filterHigh: 'উচ্চ বিপদ',
      filterMedium: 'মধ্যম',
      filterPending: 'বাকী আছে',
      filterReviewed: 'পৰীক্ষিত / প্ৰেৰিত',
      caseQueueTitle: 'মাতৃ পৰীক্ষাৰ তালিকা',
      caseQueueSubtitle: 'স্বাস্থ্য সূচক চাবলৈ আৰু পৰামৰ্শ দিবলৈ এগৰাকী মাতৃ বাছনি কৰক',
      noMatches: 'এই তালিকাত কোনো মাতৃৰ তথ্য নাই।',
      clinicalReview: 'চিকিৎসা পৰ্যালোচনা',
      radarTitle: 'মাতৃ স্বাস্থ্য স্থিৰতা চিত্ৰ',
      radarIdeal: 'সুৰক্ষিত লক্ষ্য',
      radarMetrics: {
        bp: 'ৰক্তচাপ',
        hb: 'হিম’গ্লবিন',
        fhr: 'হৃদস্পন্দন',
        presentation: 'অৱস্থান',
        placentaFluid: 'গৰ্ভফুল/পানী',
        safety: 'সুৰক্ষা',
      },
      bpHbLabel: 'ৰক্তচাপ / হিম’গ্লবিন',
      fhrLabel: 'শিশুৰ হৃদস্পন্দন',
      presentationEgaLabel: 'অৱস্থান / গৰ্ভকাল',
      placentaFluidLabel: 'গৰ্ভফুল / পানী',
      sonogramLabel: 'শিশুৰ স্কেন',
      ashaNotesTitle: 'আশা কৰ্মীৰ ক্ষেত্ৰ টোকা',
      noNotesYet: 'এতিয়ালৈকে অতিৰিক্ত টোকা লিখা হোৱা নাই।',
      bookedVisitsTitle: 'বুক কৰা আগতীয়া সাক্ষাৎ',
      doctorNotesLabel: 'চিকিৎসকৰ নিৰ্দেশনা / ৰেফাৰেল টোকা',
      doctorNotesPlaceholder: 'চিকিৎসা পৰামৰ্শ, দৰবৰ নিৰ্দেশ বা চিকিৎসালয়লৈ প্ৰেৰণৰ টোকা লিখক...',
      approveAnc: 'স্বাভাৱিক যত্ন অনুমোদন',
      flagUrgent: 'জৰুৰী চিহ্নিত কৰক',
      referFru: 'চিকিৎসালয় / ১০৮ প্ৰেৰণ',
      statusUpdated: (status, name) => `${name}-ৰ অৱস্থা "${status}" হিচাপে উন্নীত হ’ল।`,
      careTimeline: 'যত্নৰ সময়ৰেখা',
    },
    settings: {
      eyebrow: 'স্বাস্থ্য কেন্দ্ৰ, ভাষা আৰু ক্লাউড সংযোগ',
      prefsTitle: 'স্বাস্থ্য কেন্দ্ৰ আৰু কণ্ঠ পচন্দ',
      facilityLabel: 'স্বাস্থ্য কেন্দ্ৰৰ নাম',
      workerLabel: 'আশা / স্বাস্থ্য কৰ্মীৰ নাম',
      emergencyLabel: 'জৰুৰীকালীন এম্বুলেঞ্চ নম্বৰ',
      whatsappLabel: 'নিৰ্ধাৰিত হোৱাটছএপ ৰিপ’ৰ্ট নম্বৰ',
      whatsappHint: 'আশা কৰ্মীয়ে পঠিওৱা মাতৃ স্কেন ৰিপ’ৰ্টসমূহ এই হোৱাটছএপ নম্বৰলৈ পোনপটীয়াকৈ যাব।',
      langLabel: 'সক্ৰিয় ভাষা',
      speedLabel: 'কণ্ঠস্বৰৰ গতি',
      saveBtn: 'ছেটিংছ সংৰক্ষণ কৰক',
      testReadoutBtn: 'কণ্ঠ পৰীক্ষা কৰক',
      stopTestBtn: 'পৰীক্ষা বন্ধ কৰক',
      savedCloud: 'ছেটিংছ ক্লাউড আৰু এই যন্ত্ৰত সংৰক্ষণ হ’ল।',
      savedLocal: 'ছেটিংছ এই যন্ত্ৰত সংৰক্ষণ হ’ল।',
      cloudTitle: 'ব্যক্তিগত ক্লাউড সংৰক্ষণ',
      cloudBody:
        'আপোনাৰ মাতৃ স্বাস্থ্য তথ্যসমূহ সুৰক্ষিতভাৱে ক্লাউডত ৰাখিবলৈ লগ-ইন কৰক যাতে সকলো যন্ত্ৰত একেলগে পায়।',
      signedInWorker: 'লগ-ইন কৰা কৰ্মী',
      offlineTitle: 'অফলাইন বেকআপ আৰু ডেম’ নিয়ন্ত্ৰণ',
      offlineBody: 'ইণ্টাৰনেট নাথাকিলেও গাঁৱত পৰীক্ষা চলাই নিবলৈ সকলো তথ্য এই যন্ত্ৰত সংৰক্ষিত থাকে।',
      exportJsonBtn: (count) => `তথ্য ডাউনলোড কৰক (${count} গৰাকী মাতৃ)`,
      resetDemoBtn: 'পূৰ্বৰ নমুনা তথ্য পুনৰুদ্ধাৰ কৰক',
      resetConfirmPrompt: 'সকলো নমুনা মাতৃৰ তথ্য আৰু ছেটিংছ পুনৰ আগৰ অৱস্থালৈ নিব নেকি?',
      yesReset: 'হয়, পুনৰুদ্ধাৰ কৰক',
      cancel: 'বাতিল',
      resetDoneNotice: 'নমুনা তথ্য পুনৰুদ্ধাৰ কৰা হ’ল।',
      disclaimerLabel: 'সুৰক্ষা জাননী:',
    },
    canvas: {
      freezeFrame: 'ছবি স্থিৰ কৰক',
      resumeLive: 'পুনৰ চলাওক',
      uploadPhoto: 'বাস্তৱ স্কেন ফটো দিয়ক',
      moreTools: 'অধিক সঁজুলি',
      hideTools: 'সঁজুলি লুকুৱাওক',
      scanView: 'স্কেন দৃশ্য:',
      uploadedPhoto: 'আপলোড কৰা ফটো',
      autoTag: 'স্বয়ংক্ৰিয়',
      backToAuto: 'স্বয়ংক্ৰিয় দৃশ্যলৈ ঘূৰক',
      measureOn: 'জোখ চালু',
      measure: 'জোখ লওক',
      savePng: 'ছবি সংৰক্ষণ',
      imageUrl: 'ছবি লিংক',
      brightness: 'উজ্জ্বলতা',
      urlPlaceholder: 'আল্ট্ৰাছাউণ্ড ছবিৰ লিংক পেষ্ট কৰক...',
      loadScan: 'স্কেন লোড কৰক',
      savedScanTitle: 'সংৰক্ষিত স্কেন ছবি',
      downloadPng: 'ডাউনলোড',
      caliperStep1: 'শিশুৰ মূৰৰ প্ৰথম বিন্দুত টিপক',
      caliperStep2: 'জোখ ল’বলৈ দ্বিতীয় বিন্দুত টিপক',
      caliperDonePrefix: 'জোখ:',
      hudMother: 'মাতৃ',
      hudWeeks: 'সপ্তাহ',
      hudHeart: 'হৃদস্পন্দন',
      hudProbe: 'প্ৰ’ব',
      hudFrozen: 'ছবি স্থিৰ',
      hudSweep: 'চুইপ',
      hudLive: 'লাইভ',
      hudWave: 'হৃদস্পন্দন তৰংগ',
      hudFluid: 'পানী',
      hudStage: 'পৰ্যায়',
    },
    reports: {
      sendLinkedBtn: 'সংযুক্ত ৰিপ’ৰ্ট পঠিয়াওক (চিকিৎসক + আশা + হোৱাটছএপ)',
      dispatchedTitle: 'ৰিপ’ৰ্ট সফলতাৰে সংযুক্ত আৰু প্ৰেৰণ হ’ল',
      dispatchedSubtitle: (wa) =>
        `আশা ডেশ্বব’ৰ্ড আৰু চিকিৎসক ডেশ্বব’ৰ্ডত লগে লগে সংৰক্ষিত হ’ল। এতিয়া ${wa} নম্বৰত হোৱাটছএপ পঠিয়াওক।`,
      ashaDashboardTag: 'আশা ডেশ্বব’ৰ্ড',
      doctorDashboardTag: 'চিকিৎসক ডেশ্বব’ৰ্ড',
      whatsappTag: 'হোৱাটছএপ',
      openWhatsappBtn: 'হোৱাটছএপত পঠিয়াওক',
      whatsappOpenedTag: 'হোৱাটছএপ খোলা হ’ল',
      copyReportBtn: 'ৰিপ’ৰ্ট কপি কৰক',
      copiedBtn: 'কপি হ’ল',
      viewDoctorDashboardBtn: 'চিকিৎসক ডেশ্বব’ৰ্ড চাওক',
      ashaDashboardTitle: 'আশা প্ৰেৰিত ৰিপ’ৰ্ট ডেশ্বব’ৰ্ড',
      ashaDashboardSubtitle: (wa) =>
        `আপুনি পঠিওৱা সকলো মাতৃ ৰিপ’ৰ্ট ইয়াত, চিকিৎসক ডেশ্বব’ৰ্ডত আৰু হোৱাটছএপ ${wa} নম্বৰত সংযুক্ত থাকে।`,
      ashaEmptyState:
        'এতিয়ালৈকে কোনো সংযুক্ত ৰিপ’ৰ্ট পঠিওৱা হোৱা নাই। ওপৰৰ বুটাম টিপি প্ৰথম ৰিপ’ৰ্ট পঠিয়াওক।',
      doctorInboxTitle: 'আশা কৰ্মীৰ পৰা অহা সংযুক্ত ৰিপ’ৰ্ট',
      doctorInboxSubtitle: (count, pending) =>
        `মুঠ ${count} টা সংযুক্ত ৰিপ’ৰ্ট · ${pending} টা পৰীক্ষা বাকী আছে`,
      doctorEmptyInbox:
        'এতিয়ালৈকে আশা ডেশ্বব’ৰ্ডৰ পৰা কোনো নতুন ৰিপ’ৰ্ট অহা নাই। স্কেন গাইডৰ পৰা ৰিপ’ৰ্ট পঠিয়ালে ইয়াত লগে লগে দেখুৱাব।',
      openCaseBtn: 'তথ্য খোলক',
      activeCaseTag: 'খোলা আছে',
      awaitingReviewTag: 'চিকিৎসকৰ পৰীক্ষা বাকী',
      reviewedSyncedTag: 'চিকিৎসকে পৰীক্ষা কৰিলে',
      doctorFeedbackLabel: 'চিকিৎসকৰ পৰামৰ্শ',
      sentByLabel: 'প্ৰেৰক',
      unreviewedBadge: (count) => `${count} নতুন`,
    },
    voice: {
      tapToSpeak: 'কথা ক’বলৈ টিপক',
      listeningTapStop: 'শুনি আছোঁ — বন্ধ কৰিবলৈ টিপক',
      listenInstructions: 'নিৰ্দেশনা শুনক',
      stopAudio: 'কণ্ঠ বন্ধ কৰক',
      quickVoiceBarLabel: 'সহজ কণ্ঠ নিয়ন্ত্ৰণ',
      liveTranscriptPreview: 'আপুনি কোৱা কথা:',
      mobileVoiceFab: 'কণ্ঠ সহায়',
    },
    footerLine1: 'আই-স্কেন • অসম মাতৃ স্বাস্থ্য',
    footerDisclaimer:
      'কেৱল প্ৰদৰ্শন আৰু প্ৰশিক্ষণৰ বাবে — ই প্ৰমাণিত চিকিৎসা যন্ত্ৰ নহয় আৰু চিকিৎসকৰ পৰীক্ষাৰ বিকল্প নহয়।',
  },
  'hi-IN': {
    brandName: 'आई-स्कैन',
    brandSub: 'असम मातृ स्वास्थ्य एवं स्नेह देखभाल',
    handsFreeVoiceCta: 'वॉइस सहायक',
    emergencyWord: 'आपातकाल',
    languageLabel: 'भाषा',
    weeksUnit: 'सप्ताह',
    weeksShort: 'सप्ताह',
    yearsShort: 'वर्ष',
    bpmUnit: 'धड़कन/मिनट',
    tabs: {
      scan: 'स्कैन गाइड',
      appointments: 'डॉक्टर बुकिंग',
      mother: 'माँ का कार्ड',
      doctor: 'डॉक्टर समीक्षा',
      settings: 'सेटिंग्स',
    },
    cloudSignIn: 'क्लाउड साइन-इन',
    cloudSignOut: 'साइन आउट',
    cloudSynced: 'क्लाउड में सुरक्षित',
    cloudLocalMode: 'ऑफ़लाइन मोड',
    heroVoiceCta: 'आई-सखी वॉइस साथी',
    cardHeritage2Title: 'प्रशिक्षित आशा कार्यकर्ता की देखभाल',
    cardHeritage3Title: 'स्वस्थ माँ, सुरक्षित नवजात',
    ashaTitle: 'आशा / स्वास्थ्य कार्यकर्ता जांच',
    ashaSubtitle: 'माँ के स्वास्थ्य मान, वॉइस नोट्स और अल्ट्रासाउंड जांच दर्ज करें।',
    recordGeminiBtn: 'आवाज़ रिकॉर्ड करें',
    stopGeminiBtn: 'रिकॉर्ड रोकें',
    transcribingGemini: 'आवाज़ लिखी जा रही है...',
    chatTitle: 'आई-सखी सहायक',
    chatSubtitle: 'मातृ स्वास्थ्य प्रश्न पूछें',
    chatWelcomeHeading: 'नमस्कार! मैं आई-सखी हूँ।',
    chatWelcomeBody: 'गर्भवती माँ की देखभाल और स्कैन के बारे में हिंदी में पूछें।',
    chatInputPlaceholder: 'अपना प्रश्न लिखें...',
    sanctuaryTitle: 'मातृ देखभाल कक्ष',
    sanctuaryCollapse: 'छोटा करें',
    sanctuaryExpand: 'बड़ा करें',
    doctorTitle: 'चिकित्सा अधिकारी टेली-समीक्षा',
    doctorSubtitle:
      'उच्च जोखिम वाली माताओं को प्राथमिकता दें, स्वास्थ्य सूचक व नोट्स देखें और समय पर अस्पताल रेफर करें।',
    motherTitle: 'माँ का देखभाल कार्ड',
    motherSubtitle:
      'माँ और परिवार के लिए सरल स्वास्थ्य सार, सुनने वाले निर्देश और 108 आपातकालीन सुरक्षा।',
    settingsTitle: 'क्लिनिक और वॉइस सेटिंग्स',
    settingsSubtitle:
      'स्वास्थ्य केंद्र का नाम, आशा कार्यकर्ता विवरण, भाषा, आवाज़ की गति और ऑफ़लाइन बैकअप बदलें।',
    liveCompanionTitle: 'आई-सखी लाइव वॉइस साथी',
    liveCompanionSubtitle:
      'स्क्रीन पर ध्यान बनाए रखते हुए हिंदी में सीधी आवाज़ और प्रोब स्थिति अलर्ट सुनें।',
    liveCompanionBrand: 'आई-सखी',
    liveStart: 'लाइव आवाज़ शुरू करें',
    liveEnd: 'बंद करें',
    liveConnecting: 'जुड़ रहा है...',
    liveListening: 'सुन रही हूँ — बोलें',
    liveMuted: 'माइक बंद',
    liveYou: 'आप',
    liveAssistantName: 'आई-सखी',
    liveAskPlaceholder: 'हिंदी में कोई भी प्रश्न लिखें...',
    liveAskBtn: 'पूछें',
    liveAudioOnlyMode: 'केवल ऑडियो अलर्ट',
    liveFullViewMode: 'पूरा दृश्य',
    liveAudioOnlyBanner: 'अल्ट्रासाउंड स्क्रीन पर नज़र रखें — प्रोब हिलने पर आवाज़ तुरंत बताएगी।',
    liveProbeAlertOn: 'प्रोब अलर्ट चालू',
    liveProbeAlertOff: 'प्रोब अलर्ट बंद',
    liveStartRequiredErr: 'आई-सखी से पूछने के लिए पहले लाइव आवाज़ शुरू करें।',
    liveMicUnavailableErr: 'माइक्रोफ़ोन उपलब्ध नहीं है — नीचे बटन दबाकर या लिखकर प्रश्न पूछें।',
    liveServerErr: 'अभी लाइव वॉइस सर्वर से कनेक्ट नहीं हो सका।',
    liveDockIdleHint: 'प्रोब गलत स्थिति में होने पर तुरंत ऑडियो अलर्ट बजेगा।',
    liveDockListeningHint: 'लाइव आवाज़ चालू है — पूरा ध्यान स्क्रीन पर रखें।',
    liveTestAlertBtn: 'अलर्ट जांचें',
    probeIssues: {
      aligned: 'प्रोब सही स्थिति में',
      tilt_wrong: 'कोण तिरछा है',
      notch_flipped: 'लाल निशान उल्टा है',
      air_gap: 'हवा है / जेल लगाएं',
      off_center: 'शिशु किनारे है',
    },
    scan: {
      noMothers: 'अभी कोई माँ दर्ज नहीं है',
      scanningMother: 'जांच के लिए माँ',
      voiceGuideOn: 'आवाज़ मार्गदर्शन: चालू',
      voiceGuideOff: 'आवाज़ मार्गदर्शन: बंद',
      newMother: 'नई माँ जोड़ें',
      close: 'बंद करें',
      motherName: 'माँ का नाम',
      motherNamePlaceholder: 'जैसे: प्रणीता देवी',
      village: 'गाँव',
      villagePlaceholder: 'जैसे: जागीरोड',
      age: 'उम्र',
      weeks: 'सप्ताह',
      phoneOptional: 'फ़ोन नंबर (वैकल्पिक)',
      phonePlaceholder: '10 अंकों का मोबाइल नंबर',
      addAndStartScan: 'जोड़ें और स्कैन शुरू करें',
      stepShortTitles: [
        '1. माँ और जेल',
        '2. प्रोब पकड़ें',
        '3. धीरे घुमाएं',
        '4. स्कैन क्लिक',
        '5. सेव व बुकिंग',
      ],
      stepActionLabels: [
        'जेल लग गया — आगे: प्रोब पकड़ें',
        'प्रोब सही पकड़ा — आगे: धीरे घुमाएं',
        'निर्देशित स्कैन स्वीप चलाएं',
        'साफ स्कैन क्लिक करें और जांचें',
        'माँ के कार्ड में स्कैन सेव करें',
      ],
      scannerHeading: 'निर्देशित अल्ट्रासाउंड स्कैनर',
      scannerSubtitle: 'चरण 1 से 5 तक चलें — सहायक आपके प्रोब कोण और तस्वीर की स्पष्टता जांचेगा।',
      lastScanPrefix: 'पिछला स्कैन:',
      savedWord: 'सुरक्षित',
      readyToScan: 'स्कैन के लिए तैयार',
      overlayTitle: 'तिमाही प्रोब गाइड ओवरले',
      motherTag: 'माँ',
      overlayOn: 'गाइड चालू',
      overlayOff: 'गाइड बंद',
      trim1: 'पहली तिमाही (≤13)',
      trim2: 'दूसरी तिमाही (14–27)',
      trim3: 'तीसरी तिमाही (28–42)',
      notchHead: 'निशान ↑ सिर की ओर',
      notchRight: 'निशान → दाईं ओर',
      probeSensorTitle: 'प्रोब स्थिति जांच और ऑडियो अलर्ट',
      audioOnlyAlertsBtn: 'केवल ऑडियो अलर्ट चालू करें',
      audioOnlyActiveBtn: 'ऑडियो अलर्ट चालू है',
      sweepRunning: 'निर्देशित स्कैन चल रहा है...',
      aiCheckingScan: 'स्कैन तस्वीर की जांच हो रही है...',
      saveConfirmMsg: 'स्कैन माँ के कार्ड में सुरक्षित हो गया और डॉक्टर समीक्षा के लिए भेज दिया गया।',
      bookDoctorAdvancePrefix: 'अग्रिम अपॉइंटमेंट बुक करें:',
      openMotherCard: 'माँ का कार्ड खोलें',
      aiAssistantEyebrow: 'सरल प्रोब सहायक',
      aiAssistantTitle: 'आई-सखी स्कैन गाइड',
      aiAssistantSubtitle: 'हिंदी में कदम-दर-कदम आपके हाथ का मार्गदर्शन करती है।',
      liveVoiceBtn: 'लाइव आवाज़',
      doWithHandNow: 'अभी अपने हाथ से यह करें',
      scanQualityGood: 'तस्वीर की गुणवत्ता: साफ',
      scanQualityAdjust: 'हल्का सुधार ज़रूरी',
      aiInspectedScan: 'स्कैन तस्वीर की जांच पूरी',
      aiPreparing: 'आई-सखी मार्गदर्शन तैयार कर रही है...',
      stopSpeaking: 'आवाज़ रोकें',
      listenAiBtn: 'निर्देश सुनें (हिंदी)',
      quickHelpLabel: 'तुरंत मदद चाहिए? एक बटन दबाएं:',
      askPlaceholder: 'प्रोब पकड़ने या स्कैन के बारे में कुछ भी पूछें...',
      voiceNotSupported: 'इस ब्राउज़र में बोलकर लिखना समर्थित नहीं है। ऊपर दिए बटन दबाएं या लाइव आवाज़ चुनें।',
      micError: 'माइक्रोफ़ोन सुनाई नहीं दिया। ऊपर का बटन दबाएं या छोटा प्रश्न लिखें।',
      aiConnectError: 'अभी स्कैन गाइड से जुड़ नहीं सके। कृपया फिर प्रयास करें।',
      vitalsDrawerTitle: 'वैकल्पिक: जांच मान, शिशु की स्थिति और खतरे के संकेत बदलें',
      vitalsSummaryBp: 'रक्तचाप',
      vitalsSummaryHb: 'हीमोग्लोबिन',
      vitalsSummaryHeart: 'धड़कन',
      vitalsWarningCount: 'खतरे के संकेत',
      hideForm: 'फ़ॉर्म छुपाएं',
      openForm: 'फ़ॉर्म खोलें',
      weeksPregnant: 'गर्भावस्था (सप्ताह)',
      babyPosition: 'शिशु की स्थिति',
      heartbeatLabel: 'धड़कन',
      bloodPressure: 'रक्तचाप',
      hemoglobin: 'हीमोग्लोबिन',
      amnioticFluid: 'गर्भ का पानी',
      tickDangerSigns: 'कोई खतरे का संकेत हो तो चुनें',
      ashaNotesLabel: 'आशा कार्यकर्ता के नोट्स (डॉक्टर के लिए)',
      ashaNotesPlaceholder: 'डॉक्टर के लिए लक्षण या जानकारी लिखें...',
    },
    appointments: {
      noMothers: 'अभी कोई माँ पंजीकृत नहीं है',
      eyebrow: 'असम के निर्धारित स्त्रीरोग विशेषज्ञ डॉक्टर पोर्टफोलियो',
      heading: 'डॉक्टर से मिलने का समय पहले से बुक करें',
      subtitle:
        'माताएं और आशा कार्यकर्ता अपने डॉक्टर का विवरण व समय देखकर लंबी कतार के बिना अग्रिम अपॉइंटमेंट बुक कर सकती हैं।',
      bookingForMother: 'माँ का चयन करें',
      assignedForPrefix: 'निर्धारित डॉक्टर:',
      experienceSuffix: 'वर्ष का अनुभव',
      selectedForBooking: 'बुकिंग के लिए चयनित',
      viewPortfolioBook: 'विवरण देखें और बुक करें',
      doctorPortfolioEyebrow: 'डॉक्टर परिचय',
      careAreasHeading: 'मातृ देखभाल के मुख्य क्षेत्र',
      assignedVillages: 'निर्धारित गाँव',
      clinicHelpline: 'अस्पताल हेल्पलाइन',
      freeBenefitsHeading: 'निःशुल्क सरकारी मातृ लाभ शामिल',
      callHospitalDesk: 'अस्पताल डेस्क पर कॉल करें',
      bookingEyebrow: 'सरल 3-चरण अग्रिम बुकिंग',
      reserveSlotPrefix: 'समय आरक्षित करें:',
      patientLabel: 'माँ:',
      confirmedHeading: 'अग्रिम अपॉइंटमेंट पक्की हो गई!',
      tokenLabel: 'टोकन:',
      motherLabel: 'माँ:',
      doctorLabel: 'डॉक्टर:',
      dateTimeLabel: 'तारीख और समय:',
      hospitalLabel: 'अस्पताल:',
      stopReading: 'पढ़ना बंद करें',
      readAloud: 'अपॉइंटमेंट सुनें',
      bookAnotherDate: 'दूसरी तारीख बुक करें',
      step1Date: '1. आने वाली तारीख चुनें (अगले 2 सप्ताह)',
      step2Slot: '2. समय स्लॉट चुनें',
      step3Reason: '3. जांच का कारण',
      optionalNoteLabel: 'डॉक्टर के लिए वैकल्पिक नोट (स्कैन सार अपने आप जुड़ जाएगा)',
      optionalNotePlaceholder: 'जैसे: आज का अल्ट्रासाउंड स्कैन और खून की रिपोर्ट देखें',
      slotTakenError: 'यह समय पहले से बुक है। कृपया दूसरा खाली समय चुनें।',
      confirmBtnPrefix: 'अग्रिम अपॉइंटमेंट पक्का करें',
      upcomingHeading: 'आगामी अपॉइंटमेंट सूची',
      upcomingSubtitle: (mCount, mName, oCount) =>
        `${mName} के लिए ${mCount} बुकिंग और अन्य माताओं के लिए ${oCount} बुकिंग दिख रही हैं`,
      emptyList: 'अभी कोई अग्रिम अपॉइंटमेंट बुक नहीं हुई है। ऊपर से तारीख और समय चुनें।',
      listen: 'सुनें',
      stop: 'रोकें',
      done: 'पूर्ण',
      cancel: 'रद्द करें',
    },
    mother: {
      noCard: 'कोई माँ का कार्ड उपलब्ध नहीं है',
      eyebrow: 'आई-स्कैन परिवार स्मृति कार्ड',
      selectCard: 'माँ का कार्ड चुनें',
      babyHeartbeat: 'शिशु की धड़कन',
      babyPosition: 'शिशु की स्थिति',
      bloodPressure: 'रक्तचाप',
      hemoglobin: 'हीमोग्लोबिन',
      notRecorded: 'दर्ज नहीं',
      ultrasoundLabel: 'शिशु अल्ट्रासाउंड',
      carePlanTitle: 'आपकी व्यक्तिगत देखभाल योजना',
      doctorNoteLabel: 'डॉक्टर की सलाह:',
      stopReading: 'पढ़ना बंद करें',
      readAloudBtn: 'निर्देश सुनें (हिंदी)',
      advanceApptTitle: 'अग्रिम डॉक्टर अपॉइंटमेंट',
      bookAdvanceSlot: 'अग्रिम समय बुक करें',
      assignedDoctorPrefix: 'निर्धारित डॉक्टर:',
      bookAdvanceHint: 'अगली जांच के लिए समय आरक्षित करने हेतु ऊपर बटन दबाएं।',
      dangerSignsTitle: 'खतरे के संकेत — तुरंत अस्पताल जाएं',
      markedToday: '(आज दर्ज)',
      safetyTitle: '24 घंटे असम मातृ सुरक्षा सेवा',
      safetyBody: (em, worker) =>
        `निःशुल्क मृत्युंजय ${em} एम्बुलेंस सेवा हर समय तैयार है। कोई भी खतरे का संकेत दिखे तो आशा कार्यकर्ता ${worker} से संपर्क करें या तुरंत ${em} पर कॉल करें।`,
      callEmergencyPrefix: 'आपातकालीन कॉल करें',
      printCard: 'माँ का कार्ड प्रिंट करें',
      recentHistory: 'हालिया जांच का इतिहास',
    },
    doctor: {
      noRecords: 'कोई मरीज़ रिकॉर्ड उपलब्ध नहीं है',
      eyebrow: 'टेली-प्रसूति चिकित्सा समीक्षा',
      filterAll: 'सभी',
      filterHigh: 'उच्च जोखिम',
      filterMedium: 'मध्यम',
      filterPending: 'लंबित',
      filterReviewed: 'समीक्षित / रेफर',
      caseQueueTitle: 'जांच कतार सूची',
      caseQueueSubtitle: 'स्वास्थ्य चार्ट देखने और निर्देश देने के लिए किसी माँ को चुनें',
      noMatches: 'इस श्रेणी में कोई रिकॉर्ड नहीं है।',
      clinicalReview: 'चिकित्सीय समीक्षा',
      radarTitle: 'मातृ स्वास्थ्य स्थिरता चार्ट',
      radarIdeal: 'सुरक्षित लक्ष्य',
      radarMetrics: {
        bp: 'रक्तचाप',
        hb: 'हीमोग्लोबिन',
        fhr: 'धड़कन',
        presentation: 'स्थिति',
        placentaFluid: 'नाल/पानी',
        safety: 'सुरक्षा',
      },
      bpHbLabel: 'रक्तचाप / हीमोग्लोबिन',
      fhrLabel: 'शिशु की धड़कन',
      presentationEgaLabel: 'स्थिति / गर्भकाल',
      placentaFluidLabel: 'नाल / पानी',
      sonogramLabel: 'शिशु स्कैन',
      ashaNotesTitle: 'आशा कार्यकर्ता के नोट्स',
      noNotesYet: 'अभी तक कोई अतिरिक्त नोट दर्ज नहीं है।',
      bookedVisitsTitle: 'बुक की गई अग्रिम जांच',
      doctorNotesLabel: 'डॉक्टर के निर्देश / रेफरल नोट',
      doctorNotesPlaceholder: 'परामर्श, दवा की सलाह या अस्पताल रेफरल निर्देश लिखें...',
      approveAnc: 'सामान्य देखभाल स्वीकृत',
      flagUrgent: 'अति आवश्यक चिह्नित',
      referFru: 'अस्पताल / 108 रेफर',
      statusUpdated: (status, name) => `${name} की स्थिति "${status}" के रूप में अपडेट हुई।`,
      careTimeline: 'देखभाल समयरेखा',
    },
    settings: {
      eyebrow: 'क्लिनिक, भाषा और क्लाउड सिंक',
      prefsTitle: 'स्वास्थ्य केंद्र और आवाज़ प्राथमिकताएं',
      facilityLabel: 'स्वास्थ्य केंद्र का नाम',
      workerLabel: 'आशा / स्वास्थ्य कार्यकर्ता का नाम',
      emergencyLabel: 'आपातकालीन एम्बुलेंस नंबर',
      whatsappLabel: 'निर्धारित व्हाट्सएप रिपोर्ट नंबर',
      whatsappHint: 'आशा कार्यकर्ता द्वारा भेजी गई मातृ स्कैन रिपोर्ट सीधे इस व्हाट्सएप नंबर पर जाएंगी।',
      langLabel: 'सक्रिय भाषा',
      speedLabel: 'आवाज़ की गति',
      saveBtn: 'सेटिंग्स सेव करें',
      testReadoutBtn: 'आवाज़ जांचें',
      stopTestBtn: 'जांच रोकें',
      savedCloud: 'सेटिंग्स क्लाउड और इस डिवाइस पर सेव हो गईं।',
      savedLocal: 'सेटिंग्स इस डिवाइस पर सेव हो गईं।',
      cloudTitle: 'निजी क्लाउड सिंक',
      cloudBody:
        'सभी मातृ रिकॉर्ड सुरक्षित रूप से क्लाउड में सहेजने के लिए साइन-इन करें ताकि अन्य उपकरणों से भी देख सकें।',
      signedInWorker: 'साइन-इन कार्यकर्ता',
      offlineTitle: 'ऑफ़लाइन बैकअप और डेमो नियंत्रण',
      offlineBody: 'इंटरनेट न होने पर भी ग्रामीण जांच सुचारू रखने के लिए सभी डेटा यहीं सुरक्षित रहता है।',
      exportJsonBtn: (count) => `रिकॉर्ड डाउनलोड करें (${count} माताएं)`,
      resetDemoBtn: 'डेमो डेटा रीसेट करें',
      resetConfirmPrompt: 'क्या सभी नमूना मातृ रिकॉर्ड और सेटिंग्स पहले जैसी कर दें?',
      yesReset: 'हाँ, रीसेट करें',
      cancel: 'रद्द करें',
      resetDoneNotice: 'डेमो डेटा पहले जैसा कर दिया गया।',
      disclaimerLabel: 'सुरक्षा सूचना:',
    },
    canvas: {
      freezeFrame: 'तस्वीर रोकें',
      resumeLive: 'लाइव चलाएं',
      uploadPhoto: 'असली स्कैन फ़ोटो डालें',
      moreTools: 'अधिक उपकरण',
      hideTools: 'उपकरण छुपाएं',
      scanView: 'स्कैन दृश्य:',
      uploadedPhoto: 'अपलोड फ़ोटो',
      autoTag: 'स्वतः',
      backToAuto: 'स्वतः स्कैन पर लौटें',
      measureOn: 'माप चालू',
      measure: 'मापें',
      savePng: 'तस्वीर सेव करें',
      imageUrl: 'तस्वीर लिंक',
      brightness: 'चमक',
      urlPlaceholder: 'अल्ट्रासाउंड तस्वीर का सीधा लिंक पेस्ट करें...',
      loadScan: 'स्कैन खोलें',
      savedScanTitle: 'सुरक्षित स्कैन तस्वीर',
      downloadPng: 'डाउनलोड',
      caliperStep1: 'शिशु के सिर पर पहला बिंदु चुनें',
      caliperStep2: 'मापने के लिए दूसरा बिंदु चुनें',
      caliperDonePrefix: 'माप:',
      hudMother: 'माँ',
      hudWeeks: 'सप्ताह',
      hudHeart: 'धड़कन',
      hudProbe: 'प्रोब',
      hudFrozen: 'तस्वीर रुकी है',
      hudSweep: 'स्वीप',
      hudLive: 'लाइव',
      hudWave: 'धड़कन तरंग',
      hudFluid: 'पानी',
      hudStage: 'चरण',
    },
    reports: {
      sendLinkedBtn: 'लिंक की गई रिपोर्ट भेजें (डॉक्टर + आशा + व्हाट्सएप)',
      dispatchedTitle: 'रिपोर्ट सफलतापूर्वक लिंक और भेज दी गई',
      dispatchedSubtitle: (wa) =>
        `आशा डैशबोर्ड और डॉक्टर डैशबोर्ड पर तुरंत सहेज ली गई। अब ${wa} पर व्हाट्सएप भेजें।`,
      ashaDashboardTag: 'आशा डैशबोर्ड',
      doctorDashboardTag: 'डॉक्टर डैशबोर्ड',
      whatsappTag: 'व्हाट्सएप',
      openWhatsappBtn: 'व्हाट्सएप पर भेजें',
      whatsappOpenedTag: 'व्हाट्सएप खोला गया',
      copyReportBtn: 'रिपोर्ट कॉपी करें',
      copiedBtn: 'कॉपी हो गई',
      viewDoctorDashboardBtn: 'डॉक्टर डैशबोर्ड देखें',
      ashaDashboardTitle: 'आशा भेजी गई रिपोर्ट डैशबोर्ड',
      ashaDashboardSubtitle: (wa) =>
        `आपके द्वारा भेजी गई सभी मातृ रिपोर्ट यहाँ, डॉक्टर डैशबोर्ड और व्हाट्सएप ${wa} से जुड़ी रहती हैं।`,
      ashaEmptyState:
        'अभी तक कोई लिंक की गई रिपोर्ट नहीं भेजी गई है। ऊपर बटन दबाकर पहली रिपोर्ट भेजें।',
      doctorInboxTitle: 'आशा कार्यकर्ता से प्राप्त लिंक रिपोर्ट',
      doctorInboxSubtitle: (count, pending) =>
        `कुल ${count} जुड़ी रिपोर्ट · ${pending} समीक्षा के लिए लंबित`,
      doctorEmptyInbox:
        'अभी तक आशा डैशबोर्ड से कोई नई रिपोर्ट नहीं आई है। स्कैन गाइड से रिपोर्ट भेजते ही यहाँ दिख जाएगी।',
      openCaseBtn: 'केस खोलें',
      activeCaseTag: 'चयनित',
      awaitingReviewTag: 'डॉक्टर समीक्षा लंबित',
      reviewedSyncedTag: 'डॉक्टर द्वारा समीक्षित',
      doctorFeedbackLabel: 'डॉक्टर का निर्देश',
      sentByLabel: 'प्रेषक',
      unreviewedBadge: (count) => `${count} नई`,
    },
    voice: {
      tapToSpeak: 'बोलकर पूछें',
      listeningTapStop: 'सुन रही हूँ — रोकने को दबाएं',
      listenInstructions: 'निर्देश सुनें',
      stopAudio: 'आवाज़ रोकें',
      quickVoiceBarLabel: 'आसान वॉइस नियंत्रण',
      liveTranscriptPreview: 'आपने कहा:',
      mobileVoiceFab: 'वॉइस सहायता',
    },
    footerLine1: 'आई-स्कैन • असम मातृ स्वास्थ्य',
    footerDisclaimer:
      'केवल प्रदर्शन और प्रशिक्षण के लिए — यह प्रमाणित चिकित्सा उपकरण नहीं है और डॉक्टर की जांच का विकल्प नहीं है।',
  },
  'en-IN': {
    brandName: 'Aai-Scan',
    brandSub: 'Assam Maternal Care & Heritage Sanctuary',
    handsFreeVoiceCta: 'Hands-Free Voice',
    emergencyWord: 'Emergency',
    languageLabel: 'Language',
    weeksUnit: 'weeks',
    weeksShort: 'wks',
    yearsShort: 'yrs',
    bpmUnit: 'bpm',
    tabs: {
      scan: 'AI Scan Guide',
      appointments: 'Book Doctor',
      mother: 'Mother’s Card',
      doctor: 'Doctor Review',
      settings: 'Settings',
    },
    cloudSignIn: 'Sign in with Google',
    cloudSignOut: 'Sign Out',
    cloudSynced: 'Cloud Synced',
    cloudLocalMode: 'Offline Demo Mode',
    heroVoiceCta: 'Talk to Aai-Xokhi Live Voice',
    cardHeritage2Title: 'Trusted ASHA Community Care',
    cardHeritage3Title: 'Safe Births, Joyful Beginnings',
    ashaTitle: 'ASHA / ANM Field Screening',
    ashaSubtitle: 'Record maternal vitals, voice notes, and guided ultrasound sweeps.',
    recordGeminiBtn: 'Record Voice Note',
    stopGeminiBtn: 'Stop Recording',
    transcribingGemini: 'Transcribing voice...',
    chatTitle: 'Aai-Xokhi Assistant',
    chatSubtitle: 'Ask maternal care questions',
    chatWelcomeHeading: 'Namaskar! I am Aai-Xokhi.',
    chatWelcomeBody: 'Ask about maternal care, danger signs, or ultrasound guidance.',
    chatInputPlaceholder: 'Type your question...',
    sanctuaryTitle: 'Maternal Care Sanctuary',
    sanctuaryCollapse: 'Collapse',
    sanctuaryExpand: 'Expand',
    doctorTitle: 'Medical Officer Tele-Review',
    doctorSubtitle:
      'Prioritize high-risk mothers, inspect maternal health radar metrics and voice notes, and issue timely FRU referral orders.',
    motherTitle: 'Mother’s Care Card',
    motherSubtitle:
      'Warm, family-friendly antenatal summary with spoken instructions and 108 emergency safety steps.',
    settingsTitle: 'Clinic, Cloud & Voice Settings',
    settingsSubtitle:
      'Configure your Health & Wellness Centre, active language, voice pace, cloud sync, and offline backups.',
    liveCompanionTitle: 'Aai-Xokhi Live Voice Companion',
    liveCompanionSubtitle:
      'Keep your eyes on the ultrasound monitor while receiving calm hands-free guidance and instant audio-only probe alerts.',
    liveCompanionBrand: 'Aai-Xokhi',
    liveStart: 'Start Live Voice',
    liveEnd: 'End Session',
    liveConnecting: 'Connecting...',
    liveListening: 'Listening — speak naturally',
    liveMuted: 'Muted',
    liveYou: 'You',
    liveAssistantName: 'Aai-Xokhi',
    liveAskPlaceholder: 'Or type a question for Aai-Xokhi to answer aloud...',
    liveAskBtn: 'Ask',
    liveAudioOnlyMode: 'Audio-Only Alerts',
    liveFullViewMode: 'Full Voice View',
    liveAudioOnlyBanner: 'Eyes-on-screen mode — audio chimes and voice cues alert you if the probe shifts.',
    liveProbeAlertOn: 'Probe Alerts ON',
    liveProbeAlertOff: 'Probe Alerts OFF',
    liveStartRequiredErr: 'Start the live session first to ask Aai-Xokhi.',
    liveMicUnavailableErr: 'Microphone permission unavailable — tap a quick prompt or type below to hear a reply.',
    liveServerErr: 'Unable to connect to the live voice server right now.',
    liveDockIdleHint: 'Audio-only probe correction alerts are active while you watch the display.',
    liveDockListeningHint: 'Live voice active — keep your eyes on the ultrasound display.',
    liveTestAlertBtn: 'Replay Cue',
    probeIssues: {
      aligned: 'Probe Aligned',
      tilt_wrong: 'Wrong Tilt Angle',
      notch_flipped: 'Notch Flipped',
      air_gap: 'Air Gap / Add Gel',
      off_center: 'Baby Off-Center',
    },
    scan: {
      noMothers: 'No mothers added yet',
      scanningMother: 'Scanning Mother',
      voiceGuideOn: 'Voice Guide: ON',
      voiceGuideOff: 'Voice Guide: OFF',
      newMother: 'New Mother',
      close: 'Close',
      motherName: 'Mother’s Name',
      motherNamePlaceholder: 'e.g., Pranita Devi',
      village: 'Village',
      villagePlaceholder: 'e.g., Jagiroad',
      age: 'Age',
      weeks: 'Weeks',
      phoneOptional: 'Phone (optional)',
      phonePlaceholder: '10-digit mobile',
      addAndStartScan: 'Add & Start Scan',
      stepShortTitles: [
        '1. Mother & Gel',
        '2. Hold Probe',
        '3. Slow Sweep',
        '4. Click Scan',
        '5. Save & Book',
      ],
      stepActionLabels: [
        'Gel Applied — Next: Hold Probe',
        'Probe Held Right — Next: Slow Sweep',
        'Run Guided Sweep Now',
        'Capture Perfect Scan & Check with AI',
        'Save Scan to Mother’s Card',
      ],
      scannerHeading: 'Guided Ultrasound Scanner',
      scannerSubtitle: 'Follow steps 1 to 5 — AI checks your probe angle and scan clarity for you.',
      lastScanPrefix: 'Last Scan:',
      savedWord: 'Saved',
      readyToScan: 'Ready to Scan',
      overlayTitle: 'Trimester Probe Guide Overlay',
      motherTag: 'Mother',
      overlayOn: 'Overlay ON',
      overlayOff: 'Overlay OFF',
      trim1: '1st Trim (≤13w)',
      trim2: '2nd Trim (14–27w)',
      trim3: '3rd Trim (28–42w)',
      notchHead: 'Notch ↑ Head',
      notchRight: 'Notch → Right',
      probeSensorTitle: 'Probe Position Monitor & Audio-Only Alerts',
      audioOnlyAlertsBtn: 'Start Audio-Only Alerts',
      audioOnlyActiveBtn: 'Audio-Only Alerts Active',
      sweepRunning: 'Guided Probe Sweep Running…',
      aiCheckingScan: 'AI is Checking Your Scan Image…',
      saveConfirmMsg: 'Scan saved to Mother’s Card and sent to Doctor Review.',
      bookDoctorAdvancePrefix: 'Book in Advance:',
      openMotherCard: 'Open Mother’s Card',
      aiAssistantEyebrow: 'Friendly AI Probe Assistant',
      aiAssistantTitle: 'Aai-Xokhi Scan Guide',
      aiAssistantSubtitle: 'Guides your hand step by step in English.',
      liveVoiceBtn: 'Live Voice',
      doWithHandNow: 'DO THIS WITH YOUR HAND NOW',
      scanQualityGood: 'Scan Quality: Clear',
      scanQualityAdjust: 'Small Adjustment Needed',
      aiInspectedScan: 'AI Inspected Your Scan',
      aiPreparing: 'Aai-Xokhi is preparing your guidance…',
      stopSpeaking: 'Stop Speaking',
      listenAiBtn: 'Listen to AI Instructions (English)',
      quickHelpLabel: 'Need quick help? Just tap one button:',
      askPlaceholder: 'Ask anything about holding probe or scan…',
      voiceNotSupported: 'Voice typing is not supported in this browser. Tap a quick help button or use Hands-Free Voice.',
      micError: 'Could not hear microphone. Tap any quick button above or type a short question.',
      aiConnectError: 'Unable to reach AI Scan Guide right now. Please try again.',
      vitalsDrawerTitle: 'Optional: Update Vitals, Baby Position & Warning Signs',
      vitalsSummaryBp: 'BP',
      vitalsSummaryHb: 'Hb',
      vitalsSummaryHeart: 'Heartbeat',
      vitalsWarningCount: 'warning signs',
      hideForm: 'Hide Form',
      openForm: 'Open Form',
      weeksPregnant: 'Weeks Pregnant',
      babyPosition: 'Baby Position',
      heartbeatLabel: 'Heartbeat (bpm)',
      bloodPressure: 'Blood Pressure',
      hemoglobin: 'Hemoglobin (g/dL)',
      amnioticFluid: 'Amniotic Fluid',
      tickDangerSigns: 'Tick Any Maternal Danger Signs',
      ashaNotesLabel: 'ASHA Visit Notes (for Doctor)',
      ashaNotesPlaceholder: 'Write any symptoms or observations for the doctor...',
    },
    appointments: {
      noMothers: 'No mothers registered yet',
      eyebrow: 'Assigned Assam OB-GYN Doctors Portfolio',
      heading: 'Book Your Doctor Visit in Advance',
      subtitle:
        'Mothers and ASHA workers can view their assigned doctor’s profile, OPD schedule, and reserve an advance appointment slot without waiting in long queues.',
      bookingForMother: 'Booking For Mother',
      assignedForPrefix: 'Assigned Doctor for',
      experienceSuffix: 'yrs experience',
      selectedForBooking: 'Selected for Advance Booking',
      viewPortfolioBook: 'View Portfolio & Book',
      doctorPortfolioEyebrow: 'Doctor Portfolio',
      careAreasHeading: 'Areas of Maternal Care',
      assignedVillages: 'Assigned Villages',
      clinicHelpline: 'Clinic Helpline',
      freeBenefitsHeading: 'Free Government Maternal Benefits Included',
      callHospitalDesk: 'Call Hospital Desk',
      bookingEyebrow: 'Simple 3-Step Advance Booking',
      reserveSlotPrefix: 'Reserve Slot with',
      patientLabel: 'Patient:',
      confirmedHeading: 'Advance Appointment Confirmed!',
      tokenLabel: 'Token:',
      motherLabel: 'Mother:',
      doctorLabel: 'Doctor:',
      dateTimeLabel: 'Date & Time:',
      hospitalLabel: 'Hospital:',
      stopReading: 'Stop Reading',
      readAloud: 'Read Appointment Aloud',
      bookAnotherDate: 'Book Another Date',
      step1Date: '1. Tap an Upcoming Date (Next 2 Weeks)',
      step2Slot: '2. Tap a Time Slot',
      step3Reason: '3. Reason for Visit',
      optionalNoteLabel: 'Optional Note for Doctor (scan summary is attached automatically)',
      optionalNotePlaceholder: 'e.g., Please review today’s ultrasound scan & hemoglobin report',
      slotTakenError: 'This time slot is already booked. Please tap another open time slot.',
      confirmBtnPrefix: 'Confirm Advance Appointment',
      upcomingHeading: 'Upcoming Advance Appointments',
      upcomingSubtitle: (mCount, mName, oCount) =>
        `Showing ${mCount} booking${mCount === 1 ? '' : 's'} for ${mName} and ${oCount} for other mothers`,
      emptyList: 'No advance appointments booked yet. Choose a date and time slot above to book.',
      listen: 'Listen',
      stop: 'Stop',
      done: 'Done',
      cancel: 'Cancel',
    },
    mother: {
      noCard: 'No Mother’s Card available',
      eyebrow: 'Aai-Scan Family Keepsake',
      selectCard: 'Select Mother’s Card',
      babyHeartbeat: 'Baby’s Heartbeat',
      babyPosition: 'Baby’s Position',
      bloodPressure: 'Blood Pressure',
      hemoglobin: 'Hemoglobin',
      notRecorded: 'Not recorded',
      ultrasoundLabel: 'Fetal Ultrasound',
      carePlanTitle: 'Your Personalized Care Plan',
      doctorNoteLabel: 'Doctor’s Note:',
      stopReading: 'Stop Reading',
      readAloudBtn: 'Read Aloud Instructions (English)',
      advanceApptTitle: 'Advance Doctor Appointment',
      bookAdvanceSlot: 'Book Advance Slot',
      assignedDoctorPrefix: 'Assigned Doctor:',
      bookAdvanceHint: 'Tap Book Advance Slot to reserve your next clinic visit ahead of time.',
      dangerSignsTitle: 'Danger Signs — Go to Hospital Immediately',
      markedToday: '(Marked today)',
      safetyTitle: '24×7 Assam Maternal Safety',
      safetyBody: (em, worker) =>
        `Free Mrityunjoy ${em} Ambulance Service is ready round the clock. Reach ASHA/ANM worker ${worker} or dial ${em} immediately if any warning sign begins.`,
      callEmergencyPrefix: 'Call Emergency',
      printCard: 'Print Mother’s Card',
      recentHistory: 'Recent Visit History',
    },
    doctor: {
      noRecords: 'No patient records available',
      eyebrow: 'Tele-Obstetric Oversight',
      filterAll: 'All',
      filterHigh: 'High Risk',
      filterMedium: 'Medium',
      filterPending: 'Pending',
      filterReviewed: 'Reviewed / Referred',
      caseQueueTitle: 'Case Triage Queue',
      caseQueueSubtitle: 'Select a mother to inspect maternal health radar metrics and issue orders',
      noMatches: 'No maternal records match this filter.',
      clinicalReview: 'Clinical Case Review',
      radarTitle: 'Maternal Health Stability Radar',
      radarIdeal: 'Safe Target',
      radarMetrics: {
        bp: 'BP Stability',
        hb: 'Hemoglobin',
        fhr: 'Fetal HR',
        presentation: 'Presentation',
        placentaFluid: 'Placenta/Fluid',
        safety: 'Danger Safety',
      },
      bpHbLabel: 'BP / Hemoglobin',
      fhrLabel: 'Fetal Heart Rate',
      presentationEgaLabel: 'Presentation / EGA',
      placentaFluidLabel: 'Placenta / Fluid',
      sonogramLabel: 'Fetal Sonogram',
      ashaNotesTitle: 'ASHA / ANM Field & Voice Notes',
      noNotesYet: 'No additional symptom notes recorded yet.',
      bookedVisitsTitle: 'Booked Advance Clinic Visits',
      doctorNotesLabel: 'Doctor’s Clinical Instructions / Referral Note',
      doctorNotesPlaceholder: 'Write tele-consultation advice, medication adjustment, or FRU referral orders...',
      approveAnc: 'Approve ANC',
      flagUrgent: 'Flag Urgent',
      referFru: 'Refer FRU / 108',
      statusUpdated: (status, name) => `Status updated to "${status}" for ${name}.`,
      careTimeline: 'Care Timeline',
    },
    settings: {
      eyebrow: 'Clinic, Language & Cloud Sync',
      prefsTitle: 'Facility & Voice Preferences',
      facilityLabel: 'Health & Wellness Centre (HWC) Name',
      workerLabel: 'ASHA / ANM Worker Name',
      emergencyLabel: 'Emergency Ambulance Number',
      whatsappLabel: 'Assigned WhatsApp Report Number',
      whatsappHint: 'ASHA maternal scan reports will be formatted and sent directly to this WhatsApp number.',
      langLabel: 'Active Dashboard & Voice Language',
      speedLabel: 'Voice Readout Speed',
      saveBtn: 'Save Settings',
      testReadoutBtn: 'Test Readout',
      stopTestBtn: 'Stop Test',
      savedCloud: 'Settings saved to cloud and this device.',
      savedLocal: 'Settings saved locally on this device.',
      cloudTitle: 'Private Firebase Cloud Sync',
      cloudBody:
        'Sign in with Google to persist maternal records and clinic preferences securely in your private Firestore workspace, accessible across clinic devices.',
      signedInWorker: 'Signed-in Worker',
      offlineTitle: 'Offline Backup & Demo Controls',
      offlineBody:
        'All records are also cached offline in your browser so rural screening continues smoothly even without connectivity.',
      exportJsonBtn: (count) => `Export Records as JSON (${count} mothers)`,
      resetDemoBtn: 'Reset Demo Data to Defaults',
      resetConfirmPrompt: 'Restore default Assam maternal demo records and settings?',
      yesReset: 'Yes, Reset',
      cancel: 'Cancel',
      resetDoneNotice: 'Demo data restored to defaults.',
      disclaimerLabel: 'Clinical Safety Disclaimer:',
    },
    canvas: {
      freezeFrame: 'Freeze Frame',
      resumeLive: 'Resume Live',
      uploadPhoto: 'Upload Real Scan Photo',
      moreTools: 'More Scanner Tools',
      hideTools: 'Hide Extra Tools',
      scanView: 'Scan View:',
      uploadedPhoto: 'Uploaded Photo',
      autoTag: 'Auto',
      backToAuto: 'Back to Auto Scan',
      measureOn: 'Measure ON',
      measure: 'Measure',
      savePng: 'Save PNG',
      imageUrl: 'Image URL',
      brightness: 'Brightness',
      urlPlaceholder: 'Paste direct fetal ultrasound image URL (https://...)',
      loadScan: 'Load Scan',
      savedScanTitle: 'Saved Scan Image',
      downloadPng: 'Download PNG',
      caliperStep1: 'Tap first point on baby head',
      caliperStep2: 'Tap second point to measure mm',
      caliperDonePrefix: 'Measured:',
      hudMother: 'MOTHER',
      hudWeeks: 'WEEKS',
      hudHeart: 'HEART',
      hudProbe: 'PROBE',
      hudFrozen: 'FRAME FROZEN',
      hudSweep: 'SWEEP',
      hudLive: 'LIVE',
      hudWave: 'HEARTBEAT WAVE',
      hudFluid: 'FLUID',
      hudStage: 'STAGE',
    },
    reports: {
      sendLinkedBtn: 'Send Linked Report (Doctor + ASHA + WhatsApp)',
      dispatchedTitle: 'Linked Report Dispatched Successfully',
      dispatchedSubtitle: (wa) =>
        `Synced live to both ASHA Dashboard and Doctor Dashboard. Tap below to send directly to WhatsApp ${wa}.`,
      ashaDashboardTag: 'ASHA Dashboard',
      doctorDashboardTag: 'Doctor Dashboard',
      whatsappTag: 'WhatsApp',
      openWhatsappBtn: 'Send on WhatsApp',
      whatsappOpenedTag: 'WhatsApp Opened',
      copyReportBtn: 'Copy Report',
      copiedBtn: 'Copied',
      viewDoctorDashboardBtn: 'Open Doctor Dashboard',
      ashaDashboardTitle: 'ASHA Sent Reports Dashboard',
      ashaDashboardSubtitle: (wa) =>
        `Every report you dispatch stays linked across this ASHA Dashboard, Doctor Dashboard, and WhatsApp ${wa}.`,
      ashaEmptyState:
        'No linked reports sent yet. Tap Send Linked Report above to deliver the mother’s report immediately.',
      doctorInboxTitle: 'Incoming Linked ASHA Reports',
      doctorInboxSubtitle: (count, pending) =>
        `${count} linked report${count === 1 ? '' : 's'} received · ${pending} awaiting review`,
      doctorEmptyInbox:
        'No linked reports dispatched from the ASHA Dashboard yet. Reports sent from AI Scan Guide appear here immediately.',
      openCaseBtn: 'Open Case',
      activeCaseTag: 'Viewing',
      awaitingReviewTag: 'Awaiting Review',
      reviewedSyncedTag: 'Doctor Reviewed',
      doctorFeedbackLabel: 'Doctor Feedback',
      sentByLabel: 'Sent by',
      unreviewedBadge: (count) => `${count} new`,
    },
    voice: {
      tapToSpeak: 'Tap to Speak',
      listeningTapStop: 'Listening — Tap to Stop',
      listenInstructions: 'Listen Instructions',
      stopAudio: 'Stop Audio',
      quickVoiceBarLabel: 'Easy Voice Controls',
      liveTranscriptPreview: 'Hearing:',
      mobileVoiceFab: 'Voice Help',
    },
    footerLine1: 'AAI-SCAN • ASSAM MATERNAL CARE',
    footerDisclaimer:
      'Simulation & educational companion only — not a certified medical device and not a substitute for qualified clinical assessment.',
  },
};

// Domain data localization helpers so zero English strings bleed into Assamese or Hindi views

export function translatePresentation(p: Patient['presentation'], lang: VoiceLangCode): string {
  if (lang === 'as-IN') {
    if (p === 'Cephalic') return 'মূৰ তললৈ (স্বাভাৱিক)';
    if (p === 'Breech') return 'ওলোটা অৱস্থান';
    return 'পথালি অৱস্থান';
  }
  if (lang === 'hi-IN') {
    if (p === 'Cephalic') return 'सिर नीचे (सामान्य)';
    if (p === 'Breech') return 'उल्टी स्थिति';
    return 'आड़ी स्थिति';
  }
  if (p === 'Cephalic') return 'Cephalic (Head down)';
  return p;
}

export function translatePlacenta(p: Patient['placenta'], lang: VoiceLangCode): string {
  if (lang === 'as-IN') {
    if (p === 'Anterior') return 'আগফালে';
    if (p === 'Posterior') return 'পিছফালে';
    return 'তলত থকা গৰ্ভফুল';
  }
  if (lang === 'hi-IN') {
    if (p === 'Anterior') return 'आगे की ओर';
    if (p === 'Posterior') return 'पीछे की ओर';
    return 'निचली नाल';
  }
  return p;
}

export function translateFluid(f: Patient['fluid'], lang: VoiceLangCode): string {
  if (lang === 'as-IN') {
    if (f === 'Normal') return 'স্বাভাৱিক';
    if (f === 'Low') return 'কম';
    return 'বেছি';
  }
  if (lang === 'hi-IN') {
    if (f === 'Normal') return 'सामान्य';
    if (f === 'Low') return 'कम';
    return 'अधिक';
  }
  return f;
}

export function translateDoctorStatus(s: DoctorReviewStatus, lang: VoiceLangCode): string {
  if (lang === 'as-IN') {
    if (s === 'Pending') return 'পৰীক্ষা বাকী';
    if (s === 'Reviewed') return 'পৰীক্ষিত';
    if (s === 'Referred') return 'চিকিৎসালয়লৈ প্ৰেৰিত';
    return 'জৰুৰী';
  }
  if (lang === 'hi-IN') {
    if (s === 'Pending') return 'लंबित';
    if (s === 'Reviewed') return 'समीक्षित';
    if (s === 'Referred') return 'अस्पताल रेफर';
    return 'अति आवश्यक';
  }
  return s;
}

export function translateAppointmentStatus(s: AppointmentStatus, lang: VoiceLangCode): string {
  if (lang === 'as-IN') {
    if (s === 'Confirmed') return 'নিশ্চিত';
    if (s === 'Completed') return 'সম্পন্ন';
    return 'বাতিল';
  }
  if (lang === 'hi-IN') {
    if (s === 'Confirmed') return 'पक्का';
    if (s === 'Completed') return 'पूर्ण';
    return 'रद्द';
  }
  return s;
}

const VISIT_REASON_MAP: Record<VoiceLangCode, Record<string, string>> = {
  'as-IN': {
    'Doctor Ultrasound Review': 'চিকিৎসকৰ আল্ট্ৰাছাউণ্ড পৰীক্ষা',
    'Routine Antenatal Checkup (ANC)': 'নিয়মীয়া প্ৰসৱ-পূৰ্ব স্বাস্থ্য পৰীক্ষা',
    'High Blood Pressure / Anemia Check': 'উচ্চ ৰক্তচাপ / ৰক্তহীনতা পৰীক্ষা',
    'Delivery & Birth Plan Consultation': 'সুৰক্ষিত প্ৰসৱ পৰিকল্পনাৰ পৰামৰ্শ',
  },
  'hi-IN': {
    'Doctor Ultrasound Review': 'डॉक्टर द्वारा अल्ट्रासाउंड जांच',
    'Routine Antenatal Checkup (ANC)': 'नियमित प्रसव-पूर्व स्वास्थ्य जांच',
    'High Blood Pressure / Anemia Check': 'उच्च रक्तचाप / खून की कमी की जांच',
    'Delivery & Birth Plan Consultation': 'सुरक्षित प्रसव योजना परामर्श',
  },
  'en-IN': {
    'Doctor Ultrasound Review': 'Doctor Ultrasound Review',
    'Routine Antenatal Checkup (ANC)': 'Routine Antenatal Checkup (ANC)',
    'High Blood Pressure / Anemia Check': 'High Blood Pressure / Anemia Check',
    'Delivery & Birth Plan Consultation': 'Delivery & Birth Plan Consultation',
  },
};

export function translateVisitReason(reason: string, lang: VoiceLangCode): string {
  return VISIT_REASON_MAP[lang]?.[reason] || reason;
}

const TIME_SLOT_MAP: Record<VoiceLangCode, Record<string, string>> = {
  'as-IN': {
    '09:30 AM': 'পুৱা ০৯:৩০',
    '10:30 AM': 'পুৱা ১০:৩০',
    '11:30 AM': 'পুৱা ১১:৩০',
    '02:00 PM': 'আবেলি ০২:০০',
    '03:30 PM': 'আবেলি ০৩:৩০',
  },
  'hi-IN': {
    '09:30 AM': 'सुबह 09:30',
    '10:30 AM': 'सुबह 10:30',
    '11:30 AM': 'सुबह 11:30',
    '02:00 PM': 'दोपहर 02:00',
    '03:30 PM': 'दोपहर 03:30',
  },
  'en-IN': {
    '09:30 AM': '09:30 AM',
    '10:30 AM': '10:30 AM',
    '11:30 AM': '11:30 AM',
    '02:00 PM': '02:00 PM',
    '03:30 PM': '03:30 PM',
  },
};

export function translateTimeSlot(slot: string, lang: VoiceLangCode): string {
  return TIME_SLOT_MAP[lang]?.[slot] || slot;
}

const SCAN_META_TRANSLATIONS: Record<
  VoiceLangCode,
  Record<UltrasoundScanKey, { label: string; shortLabel: string; periodRange: string; clinicalSummary: string }>
> = {
  'as-IN': {
    trimester1: {
      label: '১ম ত্ৰৈমাসিক (৮–১৩ সপ্তাহ)',
      shortLabel: '১ম ত্ৰৈমাসিক',
      periodRange: '৮–১৩ সপ্তাহ',
      clinicalSummary: 'প্ৰাৰম্ভিক গৰ্ভথলী স্পষ্টভাৱে দেখা গৈছে আৰু ভ্ৰূণৰ বৃদ্ধি স্বাভাৱিক।',
    },
    trimester2: {
      label: '২য় ত্ৰৈমাসিক (১৪–২৭ সপ্তাহ)',
      shortLabel: '২য় ত্ৰৈমাসিক',
      periodRange: '১৪–২৭ সপ্তাহ',
      clinicalSummary: 'শিশুৰ মূৰ, মেৰুদণ্ড আৰু পৰ্যাপ্ত গৰ্ভৰ পানী স্পষ্টকৈ দেখা গৈছে।',
    },
    trimester3_cephalic: {
      label: '৩য় ত্ৰৈমাসিক স্বাভাৱিক (২৮–৪২ সপ্তাহ)',
      shortLabel: '৩য় ত্ৰৈমাসিক',
      periodRange: '২৮–৪২ সপ্তাহ',
      clinicalSummary: 'শিশুৰ মূৰ তললৈ আছে, মেৰুদণ্ড স্পষ্ট আৰু গৰ্ভফুল স্বাভাৱিক।',
    },
    trimester3_breech: {
      label: '৩য় ত্ৰৈমাসিক ওলোটা (২৮–৪২ সপ্তাহ)',
      shortLabel: 'ওলোটা অৱস্থান',
      periodRange: '২৮–৪২ সপ্তাহ',
      clinicalSummary: 'শিশুৰ মূৰ ওপৰফালে আছে; চিকিৎসকৰ পৰামৰ্শ লোৱাটো জৰুৰী।',
    },
    transverse: {
      label: 'পথালি অৱস্থান (২৮–৪২ সপ্তাহ)',
      shortLabel: 'পথালি',
      periodRange: '২৮–৪২ সপ্তাহ',
      clinicalSummary: 'শিশু পথালিকৈ আছে; তৎক্ষণাত বিশেষজ্ঞ চিকিৎসকৰ ওচৰলৈ পঠিয়াওক।',
    },
  },
  'hi-IN': {
    trimester1: {
      label: 'पहली तिमाही (8–13 सप्ताह)',
      shortLabel: 'पहली तिमाही',
      periodRange: '8–13 सप्ताह',
      clinicalSummary: 'प्रारंभिक गर्भ थैली साफ दिखाई दे रही है और भ्रूण की वृद्धि सामान्य है।',
    },
    trimester2: {
      label: 'दूसरी तिमाही (14–27 सप्ताह)',
      shortLabel: 'दूसरी तिमाही',
      periodRange: '14–27 सप्ताह',
      clinicalSummary: 'शिशु का सिर, रीढ़ और पर्याप्त गर्भ का पानी स्पष्ट दिखाई दे रहा है।',
    },
    trimester3_cephalic: {
      label: 'तीसरी तिमाही सामान्य (28–42 सप्ताह)',
      shortLabel: 'तीसरी तिमाही',
      periodRange: '28–42 सप्ताह',
      clinicalSummary: 'शिशु का सिर नीचे की ओर है, रीढ़ और नाल सामान्य स्थिति में हैं।',
    },
    trimester3_breech: {
      label: 'तीसरी तिमाही उल्टी स्थिति (28–42 सप्ताह)',
      shortLabel: 'उल्टी स्थिति',
      periodRange: '28–42 सप्ताह',
      clinicalSummary: 'शिशु का सिर ऊपर की ओर है; डॉक्टर की सलाह लेना आवश्यक है।',
    },
    transverse: {
      label: 'आड़ी स्थिति (28–42 सप्ताह)',
      shortLabel: 'आड़ी स्थिति',
      periodRange: '28–42 सप्ताह',
      clinicalSummary: 'शिशु आड़ी स्थिति में है; तुरंत विशेषज्ञ डॉक्टर के पास रेफर करें।',
    },
  },
  'en-IN': {
    trimester1: {
      label: '1st Trimester (8–13 wks)',
      shortLabel: '1st Tri (10w)',
      periodRange: '8–13 weeks',
      clinicalSummary: 'Intact gestational sac, clear embryonic crown-rump pole and yolk sac.',
    },
    trimester2: {
      label: '2nd Trimester (14–27 wks)',
      shortLabel: '2nd Tri (20w)',
      periodRange: '14–27 weeks',
      clinicalSummary: 'Second-trimester lateral profile showing cranium, beaded spine, and ample fluid.',
    },
    trimester3_cephalic: {
      label: '3rd Trimester Cephalic (28–42 wks)',
      shortLabel: '3rd Tri Cephalic',
      periodRange: '28–42 weeks',
      clinicalSummary: 'Cephalic vertex presentation in lower pole with curved spine and anterior placenta.',
    },
    trimester3_breech: {
      label: '3rd Trimester Breech (28–42 wks)',
      shortLabel: 'Breech',
      periodRange: '28–42 weeks',
      clinicalSummary: 'Breech presentation with fetal skull in upper uterine fundus; doctor review advised.',
    },
    transverse: {
      label: 'Transverse Lie (28–42 wks)',
      shortLabel: 'Transverse',
      periodRange: '28–42 weeks',
      clinicalSummary: 'Horizontal transverse fetal lie across uterine cavity; urgent specialist referral advised.',
    },
  },
};

export function translateScanMeta(key: UltrasoundScanKey, lang: VoiceLangCode) {
  return SCAN_META_TRANSLATIONS[lang]?.[key] || SCAN_META_TRANSLATIONS['en-IN'][key];
}

interface LocalizedDoctorFields {
  name: string;
  credentials: string;
  specialty: string;
  hospital: string;
  district: string;
  languages: string[];
  catchmentVillages: string[];
  opdDays: string;
  opdHours: string;
  bio: string;
  focusAreas: string[];
  freeSchemes: string[];
}

const DOCTOR_TRANSLATIONS: Record<VoiceLangCode, Record<string, LocalizedDoctorFields>> = {
  'as-IN': {
    'dr-anindita-baruah': {
      name: 'ডাঃ অনিন্দিতা বৰুৱা',
      credentials: 'স্ত্ৰীৰোগ বিশেষজ্ঞ',
      specialty: 'জ্যেষ্ঠ স্ত্ৰীৰোগ আৰু উচ্চ-বিপদ গৰ্ভধাৰণ বিশেষজ্ঞ',
      hospital: 'মৰিগাঁও অসামৰিক চিকিৎসালয়',
      district: 'মৰিগাঁও, অসম',
      languages: ['অসমীয়া', 'হিন্দী', 'ইংৰাজী'],
      catchmentVillages: ['জাগীৰোড', 'নেলী', 'মৰিগাঁও চৰ'],
      opdDays: 'সোম – শনি',
      opdHours: 'পুৱা ০৯:০০ – আবেলি ০৪:০০',
      bio: 'মৰিগাঁও মাতৃ স্বাস্থ্য বিভাগৰ ১৪ বছৰীয়া অভিজ্ঞ জ্যেষ্ঠ চিকিৎসক। উচ্চ ৰক্তচাপ, গুৰুতৰ ৰক্তহীনতা আৰু সুৰক্ষিত প্ৰসৱৰ বিশেষজ্ঞ।',
      focusAreas: [
        'উচ্চ ৰক্তচাপ আৰু জটিল গৰ্ভধাৰণ',
        'ওলোটা আৰু পথালি শিশুৰ পৰ্যালোচনা',
        'গুৰুতৰ ৰক্তহীনতা আৰু সুৰক্ষিত প্ৰসৱ পৰিকল্পনা',
      ],
      freeSchemes: ['বিনামূলীয়া চৰকাৰী পৰীক্ষা', 'জননী সুৰক্ষা যোজনা', '১০৮ অগ্ৰাধিকাৰ সেৱা'],
    },
    'dr-rohan-das': {
      name: 'ডাঃ ৰোহন দাস',
      credentials: 'প্ৰসূতি আৰু স্ত্ৰীৰোগ বিশেষজ্ঞ',
      specialty: 'প্ৰসৱ-পূৰ্ব আল্ট্ৰাছাউণ্ড আৰু শিশু বিকাশ বিশেষজ্ঞ',
      hospital: 'কপিলী উপত্যকা স্বাস্থ্য কেন্দ্ৰ আৰু নগাঁও চিকিৎসালয়',
      district: 'নগাঁও, অসম',
      languages: ['অসমীয়া', 'বড়ো', 'হিন্দী', 'ইংৰাজী'],
      catchmentVillages: ['ৰহা', 'জাগীৰোড', 'কপিলী উপত্যকা'],
      opdDays: 'সোম, মঙল, বৃহঃ, শুক্ৰ, শনি',
      opdHours: 'পুৱা ০৯:৩০ – আবেলি ০৩:৩০',
      bio: 'গুৱাহাটী চিকিৎসা মহাবিদ্যালয়ৰ প্ৰশিক্ষিত ১১ বছৰীয়া অভিজ্ঞ চিকিৎসক। গ্ৰাম্য আল্ট্ৰাছাউণ্ড পৰীক্ষা, গৰ্ভফুল নিৰীক্ষণ আৰু আশা কৰ্মীৰ প্ৰশিক্ষণত বিশেষজ্ঞ।',
      focusAreas: [
        '২য় আৰু ৩য় ত্ৰৈমাসিক আল্ট্ৰাছাউণ্ড পৰ্যালোচনা',
        'গৰ্ভফুল আৰু গৰ্ভৰ পানীৰ পৰীক্ষা',
        'আশা টেলি-আল্ট্ৰাছাউণ্ড পৰামৰ্শ',
      ],
      freeSchemes: ['বিনামূলীয়া আল্ট্ৰাছাউণ্ড পৰীক্ষা', 'প্ৰধানমন্ত্ৰী সুৰক্ষিত মাতৃত্ব অভিযান', 'মাতৃ বন্দনা যোজনা'],
    },
    'dr-monalisa-hazarika': {
      name: 'ডাঃ মনালিছা হাজৰিকা',
      credentials: 'মাতৃ স্বাস্থ্য বিশেষজ্ঞ',
      specialty: 'মাতৃ পুষ্টি, প্ৰাৰম্ভিক যত্ন আৰু স্বাভাৱিক প্ৰসৱ বিশেষজ্ঞ',
      hospital: 'তেজপুৰ আৰু যোৰহাট গ্ৰাম্য মাতৃ বিভাগ',
      district: 'শোণিতপুৰ আৰু যোৰহাট, অসম',
      languages: ['অসমীয়া', 'হিন্দী', 'ইংৰাজী'],
      catchmentVillages: ['যোৰহাট', 'তেজপুৰ'],
      opdDays: 'সোম – শুক্ৰ',
      opdHours: 'পুৱা ০৯:০০ – আবেলি ০৩:০০',
      bio: 'প্ৰথমবাৰ গৰ্ভৱতী হোৱা মাতৃসকলৰ বাবে স্নেহময় পৰামৰ্শ, প্ৰাৰম্ভিক স্কেন, আইৰন পুষ্টি আৰু সুৰক্ষিত স্বাভাৱিক প্ৰসৱৰ প্ৰস্তুতিত ৯ বছৰৰ অভিজ্ঞতা।',
      focusAreas: [
        '১ম ত্ৰৈমাসিক পৰীক্ষা আৰু প্ৰাৰম্ভিক যত্ন',
        'হিম’গ্লবিন আৰু পুষ্টিকৰ আহাৰৰ পৰামৰ্শ',
        'স্বাভাৱিক প্ৰসৱৰ প্ৰস্তুতি',
      ],
      freeSchemes: ['বিনামূলীয়া স্বাস্থ্য পৰীক্ষা', 'বিনামূলীয়া আইৰন আৰু কেলচিয়াম', 'জননী সুৰক্ষা অনুদান'],
    },
  },
  'hi-IN': {
    'dr-anindita-baruah': {
      name: 'डॉ. अनिंदिता बरुआ',
      credentials: 'स्त्रीरोग विशेषज्ञ',
      specialty: 'वरिष्ठ प्रसूति एवं उच्च-जोखिम गर्भावस्था विशेषज्ञ',
      hospital: 'मोरीगाँव सिविल अस्पताल',
      district: 'मोरीगाँव, असम',
      languages: ['असमिया', 'हिंदी', 'अंग्रेज़ी'],
      catchmentVillages: ['जागीरोड', 'नेली', 'मोरीगाँव चर'],
      opdDays: 'सोम – शनि',
      opdHours: 'सुबह 09:00 – शाम 04:00',
      bio: 'मोरीगाँव मातृ वार्ड में 14 वर्षों का अनुभव। उच्च रक्तचाप, गंभीर खून की कमी और सुरक्षित संस्थागत प्रसव की देखभाल में विशेषज्ञ।',
      focusAreas: [
        'उच्च रक्तचाप और जटिल गर्भावस्था',
        'उल्टी और आड़ी स्थिति की समीक्षा',
        'गंभीर एनीमिया व सुरक्षित प्रसव योजना',
      ],
      freeSchemes: ['निःशुल्क सरकारी जांच', 'जननी सुरक्षा योजना', '108 प्राथमिकता सेवा'],
    },
    'dr-rohan-das': {
      name: 'डॉ. रोहन दास',
      credentials: 'प्रसूति एवं स्त्रीरोग विशेषज्ञ',
      specialty: 'प्रसव-पूर्व अल्ट्रासाउंड व शिशु विकास विशेषज्ञ',
      hospital: 'कोपिली घाटी स्वास्थ्य केंद्र व नगाँव अस्पताल',
      district: 'नगाँव, असम',
      languages: ['असमिया', 'बोडो', 'हिंदी', 'अंग्रेज़ी'],
      catchmentVillages: ['राहा', 'जागीरोड', 'कोपिली घाटी'],
      opdDays: 'सोम, मंगल, गुरु, शुक्र, शनि',
      opdHours: 'सुबह 09:30 – दोपहर 03:30',
      bio: '11 वर्षों के अनुभव के साथ ग्रामीण अल्ट्रासाउंड जांच, नाल और गर्भ के पानी की समीक्षा तथा आशा कार्यकर्ताओं के मार्गदर्शन में विशेषज्ञ।',
      focusAreas: [
        'दूसरी और तीसरी तिमाही अल्ट्रासाउंड समीक्षा',
        'नाल और गर्भ के पानी की जांच',
        'आशा टेली-अल्ट्रासाउंड परामर्श',
      ],
      freeSchemes: ['निःशुल्क अल्ट्रासाउंड जांच', 'प्रधानमंत्री सुरक्षित मातृत्व अभियान', 'मातृ वंदना योजना'],
    },
    'dr-monalisa-hazarika': {
      name: 'डॉ. मोनालिसा हजारिका',
      credentials: 'मातृ स्वास्थ्य विशेषज्ञ',
      specialty: 'मातृ पोषण, प्रारंभिक देखभाल व सामान्य प्रसव विशेषज्ञ',
      hospital: 'तेजपुर एवं जोरहाट ग्रामीण मातृ विभाग',
      district: 'सोनितपुर व जोरहाट, असम',
      languages: ['असमिया', 'हिंदी', 'अंग्रेज़ी'],
      catchmentVillages: ['जोरहाट', 'तेजपुर'],
      opdDays: 'सोम – शुक्र',
      opdHours: 'सुबह 09:00 – दोपहर 03:00',
      bio: 'पहली बार माँ बनने वाली महिलाओं के लिए स्नेहपूर्ण परामर्श, पहली तिमाही की जांच, आयरन पोषण और सामान्य प्रसव की तैयारी में 9 वर्षों का अनुभव।',
      focusAreas: [
        'पहली तिमाही जांच और शुरुआती देखभाल',
        'हीमोग्लोबिन व पौष्टिक आहार मार्गदर्शन',
        'सामान्य प्रसव की तैयारी',
      ],
      freeSchemes: ['निःशुल्क स्वास्थ्य जांच', 'निःशुल्क आयरन और कैल्शियम', 'जननी सुरक्षा सहायता'],
    },
  },
  'en-IN': {},
};

export function localizeDoctor(doc: DoctorProfile, lang: VoiceLangCode): DoctorProfile {
  if (lang === 'en-IN') return doc;
  const tr = DOCTOR_TRANSLATIONS[lang]?.[doc.id];
  if (!tr) return doc;
  return {
    ...doc,
    ...tr,
  };
}

export function localizeFacilityName(name: string, lang: VoiceLangCode): string {
  if (name === 'Kopili Valley HWC') {
    if (lang === 'as-IN') return 'কপিলী উপত্যকা স্বাস্থ্য কেন্দ্ৰ';
    if (lang === 'hi-IN') return 'कोपिली घाटी स्वास्थ्य केंद्र';
  }
  return name;
}

export function localizeWorkerName(name: string, lang: VoiceLangCode): string {
  if (name === 'Mina Das (ANM)') {
    if (lang === 'as-IN') return 'মীনা দাস (স্বাস্থ্য কৰ্মী)';
    if (lang === 'hi-IN') return 'मीना दास (स्वास्थ्य कार्यकर्ता)';
  }
  return name;
}

interface LocalizedDemoPatient {
  name: string;
  village: string;
  remarks: string;
  doctorNotes: string;
  timeline: { time: string; text: string }[];
}

const DEMO_PATIENT_TRANSLATIONS: Record<'as-IN' | 'hi-IN', Record<number, LocalizedDemoPatient>> = {
  'as-IN': {
    1: {
      name: 'বৰ্ণালী কলিতা',
      village: 'জাগীৰোড',
      remarks: 'সন্ধিয়া ভৰিৰ গোৰোহা সামান্য ফুলা দেখা গৈছে। খোৱাৰ পাছত শিশুৰ লৰচৰ নিয়মীয়াকৈ অনুভৱ হৈছে।',
      doctorNotes: '',
      timeline: [
        { time: 'আজি, ০৯:১৫', text: 'নিৰ্দেশিত স্কেন চুইপ সম্পূৰ্ণ — ওলোটা অৱস্থান, হৃদস্পন্দন ১৪৪।' },
        { time: 'আজি, ০৯:০৫', text: 'স্বাস্থ্য কেন্দ্ৰত ৰক্তচাপ ১৩২/৮৬ আৰু হিম’গ্লবিন ৯.৮ নথিভুক্ত।' },
        { time: '১৪ দিন আগতে', text: 'আশা কৰ্মীয়ে আইৰন আৰু কেলচিয়াম টেবলেট প্ৰদান কৰিলে।' },
      ],
    },
    2: {
      name: 'ৰুমি বেগম',
      village: 'নেলী',
      remarks: 'পুৱাৰে পৰা মূৰৰ বিষ আৰু চকুৰ চাৰিওফালে সামান্য ফুলা অনুভৱ হৈছে।',
      doctorNotes: 'উচ্চ ৰক্তচাপ আৰু কম গৰ্ভৰ পানীৰ আশংকা। তৎক্ষণাত ১০৮ এম্বুলেঞ্চেৰে মৰিগাঁও অসামৰিক চিকিৎসালয়লৈ পঠিয়াওক।',
      timeline: [
        { time: 'আজি, ০৮:৫২', text: 'চিকিৎসকে জৰুৰী চিহ্নিত কৰিলে — চিকিৎসালয়লৈ প্ৰেৰণৰ নিৰ্দেশ।' },
        { time: 'আজি, ০৮:৪০', text: 'স্কেন সম্পূৰ্ণ — গৰ্ভৰ পানী কম আৰু ৰক্তচাপ বেছি (১৪৮/৯৬)।' },
        { time: 'আজি, ০৮:৩০', text: 'গৃহ পৰিদৰ্শনত উচ্চ বিপদৰ লক্ষণ চিনাক্ত কৰা হ’ল।' },
      ],
    },
    3: {
      name: 'জোনমণি শইকীয়া',
      village: 'ৰহা',
      remarks: 'কোনো অসুবিধা নাই। খোৱা-বোৱা ভাল, নিয়মীয়াকৈ আইৰন আৰু ফলিক এচিড খাই আছে।',
      doctorNotes: 'স্বাভাৱিক গৰ্ভধাৰণ। মাহেকীয়া স্বাস্থ্য পৰীক্ষা আৰু পুষ্টিকৰ আহাৰ চলাই ৰাখক।',
      timeline: [
        { time: 'কালি, ০৪:১০', text: 'চিকিৎসকে পৰীক্ষা কৰিলে — স্বাভাৱিক যত্নৰ অনুমোদন।' },
        { time: 'কালি, ০৩:২০', text: 'স্কেন সম্পূৰ্ণ — মূৰ তললৈ, হৃদস্পন্দন ১৪০, পানী স্বাভাৱিক।' },
      ],
    },
    4: {
      name: 'দীপালী বড়ো',
      village: 'মৰিগাঁও চৰ',
      remarks: 'অলপ খোজ কাঢ়িলেই উশাহ চুটি লাগে; শৰীৰত গুৰুতৰ শেঁতা ভাব দেখা গৈছে।',
      doctorNotes: '',
      timeline: [
        { time: '২ দিন আগতে', text: 'হিম’গ্লবিন পৰীক্ষা আৰু গৰ্ভফুল অৱস্থান স্কেনৰ বাবে পঞ্জীয়ন।' },
      ],
    },
    5: {
      name: 'অনন্যা গগৈ',
      village: 'যোৰহাট',
      remarks: '২য় ত্ৰৈমাসিক বিকাশ পৰীক্ষা। শিশুৰ লৰচৰ সক্ৰিয়ভাৱে অনুভৱ হৈছে।',
      doctorNotes: '২০ সপ্তাহৰ স্বাভাৱিক বিকাশ। আইৰন আৰু কেলচিয়াম নিয়মীয়াকৈ খাই থাকক।',
      timeline: [
        { time: 'আজি, ১০:০৫', text: '২য় ত্ৰৈমাসিক স্কেন সম্পূৰ্ণ — স্বাভাৱিক অৱস্থান, হৃদস্পন্দন ১৪৬।' },
      ],
    },
    6: {
      name: 'প্ৰিয়ংকা দাস',
      village: 'তেজপুৰ',
      remarks: 'প্ৰথম ত্ৰৈমাসিক প্ৰাৰম্ভিক পৰীক্ষা। পুৱা সামান্য বমি ভাব আছে, ফলিক এচিড খাই আছে।',
      doctorNotes: '',
      timeline: [
        { time: 'আজি, ০৯:৪০', text: '১ম ত্ৰৈমাসিক প্ৰাৰম্ভিক স্কেন সংৰক্ষিত — হৃদস্পন্দন ১৫৮।' },
      ],
    },
  },
  'hi-IN': {
    1: {
      name: 'बरनाली कलिता',
      village: 'जागीरोड',
      remarks: 'शाम को टखनों में हल्की सूजन की शिकायत। भोजन के बाद शिशु की हलचल नियमित महसूस होती है।',
      doctorNotes: '',
      timeline: [
        { time: 'आज, 09:15', text: 'निर्देशित स्कैन स्वीप पूरा — उल्टी स्थिति, धड़कन 144।' },
        { time: 'आज, 09:05', text: 'स्वास्थ्य केंद्र पर रक्तचाप 132/86 व हीमोग्लोबिन 9.8 दर्ज।' },
        { time: '14 दिन पहले', text: 'आशा कार्यकर्ता द्वारा आयरन और कैल्शियम की गोलियाँ दी गईं।' },
      ],
    },
    2: {
      name: 'रूमी बेगम',
      village: 'नेली',
      remarks: 'सुबह से माथे में तेज सिरदर्द और आंखों के आसपास हल्की सूजन है।',
      doctorNotes: 'उच्च रक्तचाप और गर्भ में कम पानी की आशंका। तुरंत 108 एम्बुलेंस से मोरीगाँव सिविल अस्पताल भेजें।',
      timeline: [
        { time: 'आज, 08:52', text: 'डॉक्टर ने अति आवश्यक चिह्नित किया — अस्पताल रेफर की सलाह।' },
        { time: 'आज, 08:40', text: 'स्कैन पूरा — गर्भ में कम पानी और बढ़ा हुआ रक्तचाप (148/96)।' },
        { time: 'आज, 08:30', text: 'गृह भेंट में उच्च जोखिम खतरे के संकेत दर्ज किए गए।' },
      ],
    },
    3: {
      name: 'जुनमोनी सैकिया',
      village: 'राहा',
      remarks: 'कोई परेशानी नहीं। भूख अच्छी है, रोज़ आयरन और फोलिक एसिड ले रही हैं।',
      doctorNotes: 'सामान्य कम-जोखिम गर्भावस्था। मासिक जांच और पौष्टिक आहार जारी रखें।',
      timeline: [
        { time: 'कल, 04:10', text: 'डॉक्टर द्वारा समीक्षित — नियमित प्रसव-पूर्व देखभाल स्वीकृत।' },
        { time: 'कल, 03:20', text: 'स्कैन पूरा — सिर नीचे, धड़कन 140, गर्भ का पानी सामान्य।' },
      ],
    },
    4: {
      name: 'दीपाली बोडो',
      village: 'मोरीगाँव चर',
      remarks: 'थोड़ा चलने पर सांस फूलती है; जांच में गंभीर पीलापन दिखा।',
      doctorNotes: '',
      timeline: [
        { time: '2 दिन पहले', text: 'हीमोग्लोबिन जांच और नाल स्थिति स्कैन के लिए पंजीकृत।' },
      ],
    },
    5: {
      name: 'अनन्या गोगोई',
      village: 'जोरहाट',
      remarks: 'दूसरी तिमाही विकास जांच। शिशु की हलचल सक्रिय महसूस हो रही है।',
      doctorNotes: '20 सप्ताह की सामान्य वृद्धि। आयरन और कैल्शियम नियमित लेते रहें।',
      timeline: [
        { time: 'आज, 10:05', text: 'दूसरी तिमाही स्कैन पूरा — सामान्य विकास, धड़कन 146।' },
      ],
    },
    6: {
      name: 'प्रियंका दास',
      village: 'तेजपुर',
      remarks: 'पहली तिमाही शुरुआती जांच। सुबह हल्की मिचली, रोज़ फोलिक एसिड ले रही हैं।',
      doctorNotes: '',
      timeline: [
        { time: 'आज, 09:40', text: 'पहली तिमाही शुरुआती स्कैन दर्ज — धड़कन 158।' },
      ],
    },
  },
};

const IS_ASCII_DEFAULT = /^[\x20-\x7E’—–•·\n\r\t]+$/;

export function localizePatientDisplay(patient: Patient, lang: VoiceLangCode): Patient {
  if (lang === 'en-IN') return patient;
  const tr = DEMO_PATIENT_TRANSLATIONS[lang]?.[patient.id];
  if (!tr) return patient;
  return {
    ...patient,
    name: IS_ASCII_DEFAULT.test(patient.name) ? tr.name : patient.name,
    village: IS_ASCII_DEFAULT.test(patient.village) ? tr.village : patient.village,
    remarks:
      patient.remarks && IS_ASCII_DEFAULT.test(patient.remarks) && tr.remarks
        ? tr.remarks
        : patient.remarks,
    doctorNotes:
      patient.doctorNotes && IS_ASCII_DEFAULT.test(patient.doctorNotes) && tr.doctorNotes
        ? tr.doctorNotes
        : patient.doctorNotes,
    timeline: patient.timeline.map((entry, idx) => {
      if (IS_ASCII_DEFAULT.test(entry.text) && tr.timeline[idx]) {
        return tr.timeline[idx];
      }
      return entry;
    }),
  };
}

export function localizePatientNameById(
  patientNumId: number,
  fallbackName: string,
  lang: VoiceLangCode
): string {
  if (lang === 'en-IN') return fallbackName;
  if (!IS_ASCII_DEFAULT.test(fallbackName)) return fallbackName;
  return DEMO_PATIENT_TRANSLATIONS[lang]?.[patientNumId]?.name || fallbackName;
}

