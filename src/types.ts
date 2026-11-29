export type TabId = 'scan' | 'appointments' | 'mother' | 'doctor' | 'settings';

export type RiskLevel = 'low' | 'medium' | 'high';

export type VoiceLangCode = 'as-IN' | 'hi-IN' | 'en-IN';

export type DoctorReviewStatus = 'Pending' | 'Reviewed' | 'Referred' | 'Urgent';

export type AppointmentStatus = 'Confirmed' | 'Completed' | 'Cancelled';

export interface TimelineEntry {
  time: string;
  text: string;
}

export interface Patient {
  id: number;
  name: string;
  age: number;
  weeks: number;
  village: string;
  phone: string;
  bp: string;
  weight: string;
  hb: string;
  heart: number;
  presentation: 'Cephalic' | 'Breech' | 'Transverse';
  ega: string;
  placenta: 'Anterior' | 'Posterior' | 'Low-lying';
  fluid: 'Normal' | 'Low' | 'High';
  dangerSigns: string[];
  remarks: string;
  scanned: boolean;
  lastScanTime?: string;
  doctorStatus: DoctorReviewStatus;
  doctorNotes: string;
  timeline: TimelineEntry[];
}

export interface AppSettings {
  facilityName: string;
  workerName: string;
  emergencyNumber: string;
  whatsappNumber?: string;
  defaultVoiceLang: VoiceLangCode;
  speechRate: number;
}

export interface TriageAssessment {
  level: RiskLevel;
  title: string;
  badgeText: string;
  reasons: string[];
  nextSteps: string[];
  motherPlan: string[];
}

export interface DoctorProfile {
  id: string;
  name: string;
  credentials: string;
  specialty: string;
  hospital: string;
  district: string;
  experienceYears: number;
  languages: string[];
  catchmentVillages: string[];
  opdDays: string;
  opdHours: string;
  bio: string;
  focusAreas: string[];
  freeSchemes: string[];
  portraitUrl: string;
  phoneHelpline: string;
}

export interface DoctorAppointment {
  id: string;
  tokenCode: string;
  patientNumId: number;
  patientName: string;
  patientPhone: string;
  patientVillage: string;
  patientWeeks: number;
  doctorId: string;
  doctorName: string;
  hospital: string;
  date: string; // YYYY-MM-DD
  timeSlot: string;
  reason: string;
  notes: string;
  status: AppointmentStatus;
  createdAtLabel?: string;
}

export interface ScanAssistResponse {
  spokenReply: string;
  probeAction: string;
  checklist: string[];
  scanQuality: 'good' | 'adjust' | 'not_checked';
  recommendedNextStep: string;
}

export type ProbeIssueCode =
  | 'aligned'
  | 'tilt_wrong'
  | 'notch_flipped'
  | 'air_gap'
  | 'off_center';

export interface ProbeAlignmentState {
  issue: ProbeIssueCode;
  trimester: 1 | 2 | 3;
  plane: 'sagittal' | 'transverse';
  actualAngleDeg: number;
  targetAngleDeg: number;
  updatedAt: number;
}

export interface LinkedAshaReport {
  id: string;
  reportCode: string;
  patientId: number;
  patientName: string;
  patientVillage: string;
  patientWeeks: number;
  ashaWorker: string;
  facilityName: string;
  riskLevel: RiskLevel;
  riskBadge: string;
  bp: string;
  hb: string;
  heart: number;
  presentation: Patient['presentation'];
  placenta: Patient['placenta'];
  fluid: Patient['fluid'];
  dangerSigns: string[];
  remarks: string;
  createdAtLabel: string;
  createdAtIso: string;
  sentToDoctorDashboard: boolean;
  sentToAshaDashboard: boolean;
  whatsappNumber: string;
  whatsappSent: boolean;
  doctorReviewed: boolean;
  doctorStatus: DoctorReviewStatus;
  doctorFeedback: string;
  lang: VoiceLangCode;
}


