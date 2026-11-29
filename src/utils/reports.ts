import {
  AppSettings,
  LinkedAshaReport,
  Patient,
  TriageAssessment,
  VoiceLangCode,
} from '../types';
import {
  localizeFacilityName,
  localizePatientDisplay,
  localizeWorkerName,
  translateFluid,
  translatePlacenta,
  translatePresentation,
} from './i18n';
import { translateDangerSign } from './triage';

export const DEFAULT_WHATSAPP_NUMBER = '9954573797';
export const REPORTS_STORAGE_KEY = 'aaiscan_linked_reports_v1';

export function normalizeIndianWhatsappNumber(raw?: string): string {
  const digits = (raw || DEFAULT_WHATSAPP_NUMBER).replace(/\D/g, '');
  if (!digits) return `91${DEFAULT_WHATSAPP_NUMBER}`;
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function formatWhatsappDisplay(raw?: string): string {
  const normalized = normalizeIndianWhatsappNumber(raw);
  if (normalized.length === 12 && normalized.startsWith('91')) {
    return `+91 ${normalized.slice(2)}`;
  }
  return `+${normalized}`;
}

export function buildLinkedAshaReport(
  patient: Patient,
  assessment: TriageAssessment,
  settings: AppSettings,
  lang: VoiceLangCode
): LinkedAshaReport {
  const displayPatient = localizePatientDisplay(patient, lang);
  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const createdAtLabel =
    lang === 'as-IN'
      ? `আজি, ${timeStr}`
      : lang === 'hi-IN'
        ? `आज, ${timeStr}`
        : `Today, ${timeStr}`;

  const codeNum = 100 + ((Date.now() % 899) + 1);

  return {
    id: `rpt_${Date.now()}`,
    reportCode: `RPT-${codeNum}`,
    patientId: patient.id,
    patientName: displayPatient.name,
    patientVillage: displayPatient.village,
    patientWeeks: patient.weeks,
    ashaWorker: localizeWorkerName(settings.workerName, lang),
    facilityName: localizeFacilityName(settings.facilityName, lang),
    riskLevel: assessment.level,
    riskBadge: assessment.badgeText,
    bp: patient.bp || '—',
    hb: patient.hb || '—',
    heart: patient.heart,
    presentation: patient.presentation,
    placenta: patient.placenta,
    fluid: patient.fluid,
    dangerSigns: [...patient.dangerSigns],
    remarks: displayPatient.remarks || '',
    createdAtLabel,
    createdAtIso: now.toISOString(),
    sentToDoctorDashboard: true,
    sentToAshaDashboard: true,
    whatsappNumber: (settings.whatsappNumber || DEFAULT_WHATSAPP_NUMBER).replace(/\D/g, '') || DEFAULT_WHATSAPP_NUMBER,
    whatsappSent: false,
    doctorReviewed: false,
    doctorStatus: assessment.level === 'high' ? 'Urgent' : 'Pending',
    doctorFeedback: '',
    lang,
  };
}

export function buildWhatsappReportMessage(
  report: LinkedAshaReport,
  lang: VoiceLangCode
): string {
  const pos = translatePresentation(report.presentation, lang);
  const plac = translatePlacenta(report.placenta, lang);
  const fl = translateFluid(report.fluid, lang);
  const signsText =
    report.dangerSigns.length > 0
      ? report.dangerSigns.map((s) => translateDangerSign(s, lang)).join(', ')
      : lang === 'as-IN'
        ? 'কোনো বিপদৰ লক্ষণ নাই'
        : lang === 'hi-IN'
          ? 'कोई खतरे का संकेत नहीं'
          : 'None recorded';

  if (lang === 'as-IN') {
    return [
      `আই-স্কেন আশা মাতৃ স্বাস্থ্য ৰিপ’ৰ্ট (${report.reportCode})`,
      `মাতৃ: ${report.patientName} (${report.patientWeeks} সপ্তাহ)`,
      `গাঁও: ${report.patientVillage}`,
      `বিপদৰ স্তৰ: ${report.riskBadge}`,
      `ৰক্তচাপ: ${report.bp} | হিম’গ্লবিন: ${report.hb}`,
      `শিশুৰ হৃদস্পন্দন: ${report.heart} স্পন্দন/মিনিট`,
      `অৱস্থান: ${pos} | গৰ্ভফুল: ${plac} | পানী: ${fl}`,
      `বিপদৰ লক্ষণ: ${signsText}`,
      report.remarks ? `আশাৰ টোকা: ${report.remarks}` : '',
      `প্ৰেৰক: ${report.ashaWorker}, ${report.facilityName}`,
      `সময়: ${report.createdAtLabel}`,
    ]
      .filter(Boolean)
      .join('\n');
  }

  if (lang === 'hi-IN') {
    return [
      `आई-स्कैन आशा मातृ स्वास्थ्य रिपोर्ट (${report.reportCode})`,
      `माँ: ${report.patientName} (${report.patientWeeks} सप्ताह)`,
      `गाँव: ${report.patientVillage}`,
      `जोखिम स्तर: ${report.riskBadge}`,
      `रक्तचाप: ${report.bp} | हीमोग्लोबिन: ${report.hb}`,
      `शिशु की धड़कन: ${report.heart} धड़कन/मिनट`,
      `स्थिति: ${pos} | नाल: ${plac} | पानी: ${fl}`,
      `खतरे के संकेत: ${signsText}`,
      report.remarks ? `आशा नोट्स: ${report.remarks}` : '',
      `प्रेषक: ${report.ashaWorker}, ${report.facilityName}`,
      `समय: ${report.createdAtLabel}`,
    ]
      .filter(Boolean)
      .join('\n');
  }

  return [
    `Aai-Scan ASHA Maternal Scan Report (${report.reportCode})`,
    `Mother: ${report.patientName} (${report.patientWeeks} weeks)`,
    `Village: ${report.patientVillage}`,
    `Triage Risk: ${report.riskBadge}`,
    `BP: ${report.bp} | Hemoglobin: ${report.hb}`,
    `Fetal Heartbeat: ${report.heart} bpm`,
    `Position: ${pos} | Placenta: ${plac} | Fluid: ${fl}`,
    `Warning Signs: ${signsText}`,
    report.remarks ? `ASHA Notes: ${report.remarks}` : '',
    `Sent by: ${report.ashaWorker}, ${report.facilityName}`,
    `Time: ${report.createdAtLabel}`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildWhatsappShareUrl(report: LinkedAshaReport, lang: VoiceLangCode): string {
  const phone = normalizeIndianWhatsappNumber(report.whatsappNumber);
  const text = buildWhatsappReportMessage(report, lang);
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}
