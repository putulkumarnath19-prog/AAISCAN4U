import drAninditaImg from '../assets/images/doctor_anindita_baruah_1795871169153.jpg';
import drRohanImg from '../assets/images/doctor_pranjal_kalita_1795871172334.jpg';
import drMonalisaImg from '../assets/images/doctor_monalisa_hazarika_1795871172704.jpg';
import { DoctorAppointment, DoctorProfile, Patient } from '../types';
import { evaluateTriage } from '../utils/triage';

export const APPOINTMENTS_STORAGE_KEY = 'aaiscan_assam_appointments_v1';

export const ASSIGNED_DOCTORS: DoctorProfile[] = [
  {
    id: 'dr-anindita-baruah',
    name: 'Dr. Anindita Baruah',
    credentials: 'MBBS, MD (OB-GYN)',
    specialty: 'Senior Obstetrician & High-Risk Pregnancy Specialist',
    hospital: 'Morigaon Civil Hospital (FRU)',
    district: 'Morigaon, Assam',
    experienceYears: 14,
    languages: ['Assamese', 'Hindi', 'English'],
    catchmentVillages: ['Jagiroad', 'Nellie', 'Morigaon Char'],
    opdDays: 'Mon – Sat',
    opdHours: '09:00 AM – 04:00 PM',
    bio: 'Leads the First Referral Unit maternal ward in Morigaon with 14 years of experience caring for rural Assam mothers, managing elevated blood pressure, severe anemia, and safe institutional deliveries.',
    focusAreas: [
      'High Blood Pressure & Pre-eclampsia',
      'Breech & Transverse Presentation Review',
      'Severe Anemia & Safe Birth Planning',
    ],
    freeSchemes: ['Free Govt ANC', 'Janani Suraksha Yojana', '108 Referral Priority'],
    portraitUrl: drAninditaImg,
    phoneHelpline: '03678-240108',
  },
  {
    id: 'dr-rohan-das',
    name: 'Dr. Rohan Das',
    credentials: 'MBBS, MS (OB-GYN) · GMCH',
    specialty: 'Antenatal Sonography & Fetal Growth Specialist',
    hospital: 'Kopili Valley CHC & Nagaon District Hospital',
    district: 'Nagaon, Assam',
    experienceYears: 11,
    languages: ['Assamese', 'Bodo', 'Hindi', 'English'],
    catchmentVillages: ['Raha', 'Jagiroad', 'Kopili Valley'],
    opdDays: 'Mon, Tue, Thu, Fri, Sat',
    opdHours: '09:30 AM – 03:30 PM',
    bio: 'Medical Officer in Obstetrics & Gynaecology trained at GMCH, specializing in rural point-of-care ultrasound verification, placenta location checks, and mentoring ASHA/ANM teams across Nagaon.',
    focusAreas: [
      '2nd & 3rd Trimester Ultrasound Review',
      'Placenta & Amniotic Fluid Checks',
      'ASHA Tele-Ultrasound Consultation',
    ],
    freeSchemes: ['Free USG Verification', 'PMSMA 9th-Day Clinic', 'PMMVY Support'],
    portraitUrl: drRohanImg,
    phoneHelpline: '03672-231104',
  },
  {
    id: 'dr-monalisa-hazarika',
    name: 'Dr. Monalisa Hazarika',
    credentials: 'MBBS, DGO',
    specialty: 'Maternal Wellness, Nutrition & Safe Delivery Doctor',
    hospital: 'Tezpur & Jorhat Rural Maternal Wing',
    district: 'Sonitpur & Jorhat, Assam',
    experienceYears: 9,
    languages: ['Assamese', 'Hindi', 'English'],
    catchmentVillages: ['Jorhat', 'Tezpur'],
    opdDays: 'Mon – Fri',
    opdHours: '09:00 AM – 03:00 PM',
    bio: 'Dedicated to warm, unhurried antenatal consultations for first-time mothers, early dating scans, iron-folic nutrition counseling, and gentle birth preparedness across upper and central Assam.',
    focusAreas: [
      '1st Trimester Dating & Early Care',
      'Maternal Hemoglobin & Diet Guidance',
      'Normal Delivery Preparation',
    ],
    freeSchemes: ['Free ANC Checkup', 'Free IFA & Calcium Supply', 'JSY Cash Benefit'],
    portraitUrl: drMonalisaImg,
    phoneHelpline: '03712-220108',
  },
];

export const APPOINTMENT_TIME_SLOTS: string[] = [
  '09:30 AM',
  '10:30 AM',
  '11:30 AM',
  '02:00 PM',
  '03:30 PM',
];

export const VISIT_REASONS: string[] = [
  'Doctor Ultrasound Review',
  'Routine Antenatal Checkup (ANC)',
  'High Blood Pressure / Anemia Check',
  'Delivery & Birth Plan Consultation',
];

export function getAssignedDoctorForPatient(patient: Patient): DoctorProfile {
  const triage = evaluateTriage(patient);
  if (triage.level === 'high') {
    return ASSIGNED_DOCTORS[0]; // Dr. Anindita Baruah (FRU High-Risk)
  }
  const villageLower = patient.village.toLowerCase();
  const matchedByVillage = ASSIGNED_DOCTORS.find((doc) =>
    doc.catchmentVillages.some((v) => villageLower.includes(v.toLowerCase()))
  );
  return matchedByVillage || ASSIGNED_DOCTORS[1];
}

const WEEKDAY_SHORT: Record<'as-IN' | 'hi-IN' | 'en-IN', string[]> = {
  'as-IN': ['দেও', 'সোম', 'মঙল', 'বুধ', 'বৃহঃ', 'শুক্ৰ', 'শনি'],
  'hi-IN': ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'],
  'en-IN': ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
};

const MONTH_SHORT: Record<'as-IN' | 'hi-IN' | 'en-IN', string[]> = {
  'as-IN': ['জানু', 'ফেব্ৰু', 'মাৰ্চ', 'এপ্ৰিল', 'মে’', 'জুন', 'জুলাই', 'আগ', 'ছেপ্টে', 'অক্টো', 'নৱে', 'ডিচে'],
  'hi-IN': ['जन', 'फर', 'मार्च', 'अप्रै', 'मई', 'जून', 'जुला', 'अग', 'सित', 'अक्टू', 'नव', 'दिस'],
  'en-IN': ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

export function getUpcomingDates(
  days = 14,
  lang: 'as-IN' | 'hi-IN' | 'en-IN' = 'en-IN'
): { iso: string; dayShort: string; dateNum: string; monthShort: string; fullLabel: string }[] {
  const result: { iso: string; dayShort: string; dateNum: string; monthShort: string; fullLabel: string }[] = [];
  const base = new Date();
  const weekdays = WEEKDAY_SHORT[lang] || WEEKDAY_SHORT['en-IN'];
  const months = MONTH_SHORT[lang] || MONTH_SHORT['en-IN'];
  for (let i = 1; i <= days; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    // Skip Sunday for routine OPD
    if (d.getDay() === 0) continue;
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const iso = `${yyyy}-${mm}-${dd}`;
    const dayShort = weekdays[d.getDay()];
    const monthShort = months[d.getMonth()];
    const fullLabel = `${dayShort}, ${dd} ${monthShort} ${yyyy}`;
    result.push({ iso, dayShort, dateNum: dd, monthShort, fullLabel });
  }
  return result;
}

function getOffsetIsoDate(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  if (d.getDay() === 0) d.setDate(d.getDate() + 1);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export const DEFAULT_APPOINTMENTS: DoctorAppointment[] = [
  {
    id: 'appt_demo_101',
    tokenCode: 'AAI-204',
    patientNumId: 1,
    patientName: 'Bornali Kalita',
    patientPhone: '98541-22014',
    patientVillage: 'Jagiroad',
    patientWeeks: 34,
    doctorId: 'dr-anindita-baruah',
    doctorName: 'Dr. Anindita Baruah',
    hospital: 'Morigaon Civil Hospital (FRU)',
    date: getOffsetIsoDate(2),
    timeSlot: '10:30 AM',
    reason: 'Doctor Ultrasound Review',
    notes: 'Breech presentation noted at 34w sweep; advance visit booked for specialist check.',
    status: 'Confirmed',
    createdAtLabel: 'Booked in advance',
  },
  {
    id: 'appt_demo_102',
    tokenCode: 'AAI-209',
    patientNumId: 3,
    patientName: 'Junmoni Saikia',
    patientPhone: '94350-77312',
    patientVillage: 'Raha',
    patientWeeks: 28,
    doctorId: 'dr-rohan-das',
    doctorName: 'Dr. Rohan Das',
    hospital: 'Kopili Valley CHC & Nagaon District Hospital',
    date: getOffsetIsoDate(4),
    timeSlot: '11:30 AM',
    reason: 'Routine Antenatal Checkup (ANC)',
    notes: '28-week growth check and iron supplement refill.',
    status: 'Confirmed',
    createdAtLabel: 'Booked in advance',
  },
];
