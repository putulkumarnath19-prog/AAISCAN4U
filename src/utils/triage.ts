import { Patient, RiskLevel, TriageAssessment, VoiceLangCode } from '../types';

const HIGH_RISK_SIGNS = new Set([
  'Severe headache or blurred vision',
  'Vaginal bleeding or fluid leak',
  'Reduced or absent fetal movement',
  'Severe abdominal pain',
]);

const DANGER_SIGN_LABELS: Record<VoiceLangCode, Record<string, string>> = {
  'as-IN': {
    'Severe headache or blurred vision': 'তীব্ৰ মূৰৰ বিষ বা চকু ধোঁৱলীয়া দেখা',
    'Vaginal bleeding or fluid leak': 'ৰক্তস্ৰাৱ বা পানী সৰা',
    'Reduced or absent fetal movement': 'শিশুৰ লৰচৰ কমি যোৱা বা বন্ধ হোৱা',
    'Severe abdominal pain': 'তীব্ৰ পেটৰ বিষ',
    'Swelling of face, hands, or feet': 'মুখ, হাত বা ভৰি ফুলা',
    'High fever or chills': 'বেছি জ্বৰ বা কঁপনি',
  },
  'hi-IN': {
    'Severe headache or blurred vision': 'तेज़ सिरदर्द या धुंधला दिखना',
    'Vaginal bleeding or fluid leak': 'रक्तस्राव या पानी का रिसाव',
    'Reduced or absent fetal movement': 'शिशु की हलचल कम होना या बंद होना',
    'Severe abdominal pain': 'तेज़ पेट दर्द',
    'Swelling of face, hands, or feet': 'चेहरे, हाथ या पैरों में सूजन',
    'High fever or chills': 'तेज़ बुखार या कंपकंपी',
  },
  'en-IN': {
    'Severe headache or blurred vision': 'Severe headache or blurred vision',
    'Vaginal bleeding or fluid leak': 'Vaginal bleeding or fluid leak',
    'Reduced or absent fetal movement': 'Reduced or absent fetal movement',
    'Severe abdominal pain': 'Severe abdominal pain',
    'Swelling of face, hands, or feet': 'Swelling of face, hands, or feet',
    'High fever or chills': 'High fever or chills',
  },
};

export function translateDangerSign(sign: string, lang: VoiceLangCode): string {
  return DANGER_SIGN_LABELS[lang]?.[sign] || sign;
}

export function parseBP(bp: string): { sys: number; dia: number } | null {
  if (!bp) return null;
  const match = bp.trim().match(/(\d{2,3})\s*[/\\-]\s*(\d{2,3})/);
  if (!match) return null;
  const sys = parseInt(match[1], 10);
  const dia = parseInt(match[2], 10);
  if (Number.isNaN(sys) || Number.isNaN(dia)) return null;
  return { sys, dia };
}

export function evaluateTriage(
  patient: Patient,
  lang: VoiceLangCode = 'en-IN'
): TriageAssessment {
  let severity = 0; // 0 = low, 1 = medium, 2 = high
  const reasons: string[] = [];

  const elevate = (target: RiskLevel) => {
    const rank = target === 'high' ? 2 : target === 'medium' ? 1 : 0;
    if (rank > severity) {
      severity = rank;
    }
  };

  // Danger signs
  for (const sign of patient.dangerSigns) {
    const label = translateDangerSign(sign, lang);
    if (HIGH_RISK_SIGNS.has(sign)) {
      elevate('high');
      if (lang === 'as-IN') reasons.push(`বিপদৰ লক্ষণ: ${label}`);
      else if (lang === 'hi-IN') reasons.push(`खतरे का संकेत: ${label}`);
      else reasons.push(`Danger sign reported: ${label}`);
    } else {
      elevate('medium');
      if (lang === 'as-IN') reasons.push(`লক্ষণ চিহ্নিত: ${label}`);
      else if (lang === 'hi-IN') reasons.push(`लक्षण दर्ज: ${label}`);
      else reasons.push(`Symptom noted: ${label}`);
    }
  }

  // Blood pressure
  const bpParsed = parseBP(patient.bp);
  if (bpParsed) {
    if (bpParsed.sys >= 140 || bpParsed.dia >= 90) {
      elevate('high');
      if (lang === 'as-IN')
        reasons.push(`উচ্চ ৰক্তচাপ (${bpParsed.sys}/${bpParsed.dia}) — তৎক্ষণাত চিকিৎসকৰ পৰীক্ষা প্ৰয়োজন`);
      else if (lang === 'hi-IN')
        reasons.push(`उच्च रक्तचाप (${bpParsed.sys}/${bpParsed.dia}) — तुरंत डॉक्टर से जांच आवश्यक`);
      else
        reasons.push(`Elevated blood pressure (${bpParsed.sys}/${bpParsed.dia} mmHg) — evaluate for pre-eclampsia`);
    } else if (bpParsed.sys >= 130 || bpParsed.dia >= 85) {
      elevate('medium');
      if (lang === 'as-IN')
        reasons.push(`সামান্য বেছি ৰক্তচাপ (${bpParsed.sys}/${bpParsed.dia}) — ৪৮ ঘণ্টাত পুনৰ পৰীক্ষা কৰক`);
      else if (lang === 'hi-IN')
        reasons.push(`सीमा पर रक्तचाप (${bpParsed.sys}/${bpParsed.dia}) — 48 घंटे में दोबारा जांच करें`);
      else
        reasons.push(`Borderline blood pressure (${bpParsed.sys}/${bpParsed.dia} mmHg) — recheck within 48 hours`);
    }
  }

  // Hemoglobin
  const hbVal = parseFloat(patient.hb);
  if (!Number.isNaN(hbVal) && hbVal > 0) {
    if (hbVal < 7) {
      elevate('high');
      if (lang === 'as-IN')
        reasons.push(`গুৰুতৰ ৰক্তহীনতা (${hbVal.toFixed(1)}) — জৰুৰী চিকিৎসালয়ত পৰীক্ষা দৰকাৰ`);
      else if (lang === 'hi-IN')
        reasons.push(`गंभीर खून की कमी (${hbVal.toFixed(1)}) — तुरंत अस्पताल में जांच आवश्यक`);
      else
        reasons.push(`Severe anemia (Hb ${hbVal.toFixed(1)} g/dL) — urgent FRU evaluation needed`);
    } else if (hbVal < 10) {
      elevate('medium');
      if (lang === 'as-IN')
        reasons.push(`মধ্যম ৰক্তহীনতা (${hbVal.toFixed(1)}) — নিয়মিত আইৰন আৰু পুষ্টিকৰ খাদ্য দিয়ক`);
      else if (lang === 'hi-IN')
        reasons.push(`मध्यम खून की कमी (${hbVal.toFixed(1)}) — आयरन की गोली और पौष्टिक आहार बढ़ाएं`);
      else
        reasons.push(`Moderate anemia (Hb ${hbVal.toFixed(1)} g/dL) — intensify iron/folic acid care`);
    }
  }

  // Fetal heart rate
  if (patient.heart < 110 || patient.heart > 160) {
    elevate('high');
    if (lang === 'as-IN') reasons.push(`অস্বাভাৱিক শিশুৰ হৃদস্পন্দন (${patient.heart})`);
    else if (lang === 'hi-IN') reasons.push(`असामान्य शिशु धड़कन (${patient.heart})`);
    else reasons.push(`Abnormal fetal heart rate (${patient.heart} bpm)`);
  }

  // Presentation
  if (patient.presentation === 'Transverse') {
    elevate('high');
    if (lang === 'as-IN') reasons.push('শিশু পথালিকৈ আছে — বিশেষজ্ঞ চিকিৎসকৰ প্ৰসৱ পৰিকল্পনা প্ৰয়োজন');
    else if (lang === 'hi-IN') reasons.push('शिशु आड़ा है — विशेषज्ञ डॉक्टर की प्रसव योजना आवश्यक');
    else reasons.push('Transverse fetal lie — requires specialist obstetric delivery plan');
  } else if (patient.presentation === 'Breech') {
    if (patient.weeks >= 36) {
      elevate('high');
      if (lang === 'as-IN') reasons.push(`${patient.weeks} সপ্তাহত ওলোটা অৱস্থান — চিকিৎসালয়ত প্ৰসৱৰ ব্যৱস্থা কৰক`);
      else if (lang === 'hi-IN') reasons.push(`${patient.weeks} सप्ताह में उल्टी स्थिति — अस्पताल में प्रसव की योजना बनाएं`);
      else reasons.push(`Breech presentation at ${patient.weeks} weeks — plan hospital delivery`);
    } else {
      elevate('medium');
      if (lang === 'as-IN') reasons.push(`${patient.weeks} সপ্তাহত ওলোটা অৱস্থান — পুনৰ পৰীক্ষা আৰু চিকিৎসকৰ পৰামৰ্শ লওক`);
      else if (lang === 'hi-IN') reasons.push(`${patient.weeks} सप्ताह में उल्टी स्थिति — दोबारा जांच व डॉक्टर की सलाह लें`);
      else reasons.push(`Breech presentation at ${patient.weeks} weeks — repeat position check & doctor review`);
    }
  }

  // Placenta
  if (patient.placenta === 'Low-lying') {
    elevate('high');
    if (lang === 'as-IN') reasons.push('গৰ্ভফুল তলত আছে — গধুৰ কাম নকৰিব আৰু বিশেষজ্ঞ আল্ট্ৰাছাউণ্ড কৰাওক');
    else if (lang === 'hi-IN') reasons.push('नाल नीचे है — भारी काम न करें और विशेषज्ञ अल्ट्रासाउंड करवाएं');
    else reasons.push('Low-lying placenta — avoid heavy exertion and refer for specialist ultrasound');
  }

  // Amniotic fluid
  if (patient.fluid === 'Low') {
    elevate('medium');
    if (lang === 'as-IN') reasons.push('গৰ্ভৰ পানী কম — পৰ্যাপ্ত পানী খাবলৈ কওক আৰু চিকিৎসকক দেখাওক');
    else if (lang === 'hi-IN') reasons.push('गर्भ का पानी कम है — पर्याप्त पानी पिएं और डॉक्टर से जांच करवाएं');
    else reasons.push('Low amniotic fluid level — advise hydration and doctor assessment');
  } else if (patient.fluid === 'High') {
    elevate('medium');
    if (lang === 'as-IN') reasons.push('গৰ্ভৰ পানী বেছি — তেজৰ চেনি পৰীক্ষা কৰাওক');
    else if (lang === 'hi-IN') reasons.push('गर्भ का पानी अधिक है — शुगर की जांच करवाएं');
    else reasons.push('Increased amniotic fluid level — screen for gestational diabetes');
  }

  if (reasons.length === 0) {
    if (lang === 'as-IN')
      reasons.push('স্বাস্থ্য সূচক, শিশুৰ হৃদস্পন্দন আৰু স্কেন স্বাভাৱিক অৱস্থাত আছে');
    else if (lang === 'hi-IN')
      reasons.push('सभी स्वास्थ्य सूचक, शिशु की धड़कन और स्कैन सामान्य सीमा में हैं');
    else
      reasons.push('Vitals, fetal heart rate, and scan indicators are within expected range');
  }

  const level: RiskLevel = severity === 2 ? 'high' : severity === 1 ? 'medium' : 'low';

  if (lang === 'as-IN') {
    if (level === 'high') {
      return {
        level: 'high',
        title: 'উচ্চ বিপদ — তৎক্ষণাত চিকিৎসালয়লৈ প্ৰেৰণ কৰক',
        badgeText: 'উচ্চ বিপদ',
        reasons,
        nextSteps: [
          'তৎক্ষণাত চিকিৎসকৰ সৈতে যোগাযোগ কৰক আৰু ১০৮ এম্বুলেঞ্চেৰে চিকিৎসালয়লৈ পঠিয়াওক।',
          'মাতৃগৰাকীক অকলে নেৰিব; ৰক্তচাপ আৰু শিশুৰ লৰচৰ লক্ষ্য ৰাখক।',
          'মাতৃৰ কাৰ্ড আৰু পূৰ্বৰ ৰিপ’ৰ্টসমূহ লগত সাজু ৰাখক।',
        ],
        motherPlan: [
          'অনুগ্ৰহ কৰি আজি পৰিয়াল আৰু আশা বাইদেউৰ সৈতে চিকিৎসালয়লৈ যাওক — প্ৰয়োজনত ১০৮ নম্বৰত ফোন কৰক।',
          'বাওঁফালে কাতি হৈ জিৰণি লওক, শান্ত থাকক আৰু গধুৰ কাম নকৰিব।',
          'আপোনাৰ মাতৃৰ কাৰ্ড আৰু তেজৰ ৰিপ’ৰ্ট লগত লৈ যাওক।',
        ],
      };
    }
    if (level === 'medium') {
      return {
        level: 'medium',
        title: 'মধ্যম বিপদ — চিকিৎসকৰ পৰীক্ষা আৰু নিৰীক্ষণ প্ৰয়োজন',
        badgeText: 'মধ্যম বিপদ',
        reasons,
        nextSteps: [
          '২৪–৪৮ ঘণ্টাৰ ভিতৰত চিকিৎসকৰ পৰামৰ্শৰ বাবে তথ্য পঠিয়াওক।',
          'অহা ভ্ৰমণত ৰক্তচাপ, হিম’গ্লবিন আৰু শিশুৰ অৱস্থান পুনৰ পৰীক্ষা কৰক।',
          'মাতৃ আৰু পৰিয়ালক বিপদৰ লক্ষণ আৰু ১০৮ নম্বৰৰ বিষয়ে বুজাই দিয়ক।',
        ],
        motherPlan: [
          'অহা ২ দিনৰ ভিতৰত স্বাস্থ্য কেন্দ্ৰ বা আপোনাৰ নিৰ্ধাৰিত চিকিৎসকক দেখা কৰক।',
          'প্ৰতিদিনে আইৰন, ফলিক এচিড আৰু কেলচিয়াম টেবলেট পুষ্টিকৰ খাদ্যৰ সৈতে খাওক।',
          'প্ৰতিদিনে শিশুৰ লৰচৰ গণনা কৰক আৰু যিকোনো অসুবিধা হ’লে ১০৮ নম্বৰত ফোন কৰক।',
        ],
      };
    }
    return {
      level: 'low',
      title: 'কম বিপদ — নিয়মীয়া প্ৰসৱ-পূৰ্ব যত্ন',
      badgeText: 'কম বিপদ',
      reasons,
      nextSteps: [
        'স্বাস্থ্য কেন্দ্ৰত নিয়মীয়া পৰীক্ষা আৰু আইৰন-কেলচিয়াম টেবলেট চলাই যাওক।',
        'পৰিয়ালৰ সৈতে সুৰক্ষিত প্ৰসৱ আৰু যাতায়াতৰ পৰিকল্পনা নিশ্চিত কৰক।',
        'মূৰৰ বিষ, ৰক্তস্ৰাৱ, জ্বৰ বা লৰচৰ কমিলে লগে লগে জনাবলৈ কওক।',
      ],
      motherPlan: [
        'আপোনাৰ পৰীক্ষা সম্পূৰ্ণ স্বাভাৱিক। নিয়মীয়াকৈ মাহেকীয়া স্বাস্থ্য পৰীক্ষা কৰাই থাকক।',
        'সেউজীয়া শাক-পাচলি, দাইল, কণী বা মাছ, ফলমূল খাওক আৰু দুপৰীয়া ভালকৈ জিৰণি লওক।',
        'জৰুৰীকালীন ১০৮ নম্বৰ সংৰক্ষণ কৰি ৰাখক আৰু চিকিৎসালয়ত প্ৰসৱৰ পৰিকল্পনা কৰক।',
      ],
    };
  }

  if (lang === 'hi-IN') {
    if (level === 'high') {
      return {
        level: 'high',
        title: 'उच्च जोखिम — तुरंत अस्पताल भेजें',
        badgeText: 'उच्च जोखिम',
        reasons,
        nextSteps: [
          'तुरंत डॉक्टर से संपर्क करें और 108 एम्बुलेंस से रेफरल अस्पताल भेजें।',
          'माँ को अकेला न छोड़ें; रक्तचाप और शिशु की हलचल पर ध्यान रखें।',
          'माँ का कार्ड और पिछली जांच रिपोर्ट साथ तैयार रखें।',
        ],
        motherPlan: [
          'कृपया आज ही परिवार और आशा दीदी के साथ अस्पताल जाएं — ज़रूरत हो तो 108 पर कॉल करें।',
          'बाईं करवट आराम करें, शांत रहें और कोई भी भारी काम न करें।',
          'अपना माँ का कार्ड, खून की जांच रिपोर्ट और ज़रूरी फोन नंबर साथ रखें।',
        ],
      };
    }
    if (level === 'medium') {
      return {
        level: 'medium',
        title: 'मध्यम जोखिम — डॉक्टर समीक्षा व नियमित निगरानी',
        badgeText: 'मध्यम जोखिम',
        reasons,
        nextSteps: [
          '24–48 घंटे के भीतर डॉक्टर समीक्षा के लिए रिपोर्ट साझा करें।',
          'अगली जांच में रक्तचाप, हीमोग्लोबिन और शिशु की स्थिति फिर से जांचें।',
          'माँ और परिवार को खतरे के संकेतों व 108 सेवा के बारे में समझाएं।',
        ],
        motherPlan: [
          'अगले 2 दिनों के भीतर स्वास्थ्य केंद्र या अपने डॉक्टर से जांच करवाएं।',
          'रोज़ाना आयरन, फोलिक एसिड और कैल्शियम की गोलियां पौष्टिक भोजन के साथ लें।',
          'रोज़ शिशु की हलचल गिनें और कोई परेशानी होने पर तुरंत 108 पर कॉल करें।',
        ],
      };
    }
    return {
      level: 'low',
      title: 'कम जोखिम — नियमित प्रसव-पूर्व देखभाल',
      badgeText: 'कम जोखिम',
      reasons,
      nextSteps: [
        'स्वास्थ्य केंद्र में नियमित जांच और आयरन-कैल्शियम की गोलियां जारी रखें।',
        'परिवार के साथ सुरक्षित प्रसव और वाहन की तैयारी सुनिश्चित करें।',
        'तेज़ सिरदर्द, रक्तस्राव, बुखार या हलचल कम होने पर तुरंत सूचित करने को कहें।',
      ],
      motherPlan: [
        'आपकी जांच संतोषजनक है। अपनी नियमित मासिक जांच जारी रखें।',
        'हरी सब्ज़ियां, दाल, फल और पौष्टिक भोजन करें तथा दोपहर में आराम करें।',
        'आपातकालीन नंबर 108 सेव रखें और नजदीकी स्वास्थ्य केंद्र में प्रसव की योजना बनाएं।',
      ],
    };
  }

  if (level === 'high') {
    return {
      level: 'high',
      title: 'HIGH RISK — Urgent Referral Recommended',
      badgeText: 'High Risk',
      reasons,
      nextSteps: [
        'Contact the Medical Officer immediately and arrange 108 Ambulance transfer to the nearest FRU / Civil Hospital.',
        'Do not leave the mother unattended; monitor blood pressure, consciousness, and fetal movements.',
        'Keep the Mother’s Card, MCP card, and recorded symptoms ready for the receiving obstetric team.',
      ],
      motherPlan: [
        'Please visit the referral hospital today with your family and ASHA worker — call 108 if travel is needed.',
        'Rest on your left side, stay calm, and avoid any strenuous household work.',
        'Carry your Mother’s Card, previous blood reports, and emergency family phone numbers.',
      ],
    };
  }

  if (level === 'medium') {
    return {
      level: 'medium',
      title: 'MEDIUM RISK — Doctor Review & Close Monitoring',
      badgeText: 'Medium Risk',
      reasons,
      nextSteps: [
        'Share this record in the Doctor Review queue for Medical Officer confirmation within 24–48 hours.',
        'Recheck blood pressure, hemoglobin adherence, and fetal position at the next HWC visit.',
        'Counsel mother and family on immediate danger signs and 108 emergency readiness.',
      ],
      motherPlan: [
        'Visit Kopili Valley HWC or your assigned doctor within 2 days for a follow-up check.',
        'Take your iron, folic acid, and calcium tablets daily with nutritious home meals and plenty of water.',
        'Count baby movements every day and call your ASHA worker or 108 right away if any warning sign starts.',
      ],
    };
  }

  return {
    level: 'low',
    title: 'LOW RISK — Routine Antenatal Care (ANC)',
    badgeText: 'Low Risk',
    reasons,
    nextSteps: [
      'Continue scheduled ANC checkups at Kopili Valley HWC and maintain IFA/calcium supplementation.',
      'Re-confirm birth preparedness plan and transport readiness with family.',
      'Remind mother to report immediately if headache, bleeding, fever, or reduced baby movement occurs.',
    ],
    motherPlan: [
      'Your checkup looks reassuring. Continue your regular monthly clinic visits.',
      'Eat iron-rich greens, dal, eggs/fish, and fruits, drink clean water, and rest well in the afternoon.',
      'Keep emergency number 108 saved and plan institutional delivery at your nearest health center.',
    ],
  };
}
