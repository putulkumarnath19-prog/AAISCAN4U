import usgTrimester1 from '../assets/images/usg_trimester_one_1795187048422.jpg';
import usgTrimester2 from '../assets/images/usg_trimester_two_1795187045912.jpg';
import usgTrimester3Cephalic from '../assets/images/usg_cephalic_scan_1795186993485.jpg';
import usgTrimester3Breech from '../assets/images/usg_breech_scan_1795187021839.jpg';
import usgTransverseLie from '../assets/images/usg_transverse_scan_1795187162190.jpg';
import { Patient } from '../types';

export type UltrasoundScanKey =
  | 'trimester1'
  | 'trimester2'
  | 'trimester3_cephalic'
  | 'trimester3_breech'
  | 'transverse';

export interface UltrasoundScanMeta {
  key: UltrasoundScanKey;
  label: string;
  shortLabel: string;
  periodRange: string;
  presentation: Patient['presentation'];
  imageUrl: string;
  biometryLabel: string;
  typicalBpdMm: number;
  clinicalSummary: string;
}

export const ULTRASOUND_SCANS: Record<UltrasoundScanKey, UltrasoundScanMeta> = {
  trimester1: {
    key: 'trimester1',
    label: '1st Trimester (8–13 wks)',
    shortLabel: '1st Tri (10w)',
    periodRange: '8–13 weeks',
    presentation: 'Cephalic',
    imageUrl: usgTrimester1,
    biometryLabel: 'CRL (Crown-Rump)',
    typicalBpdMm: 42,
    clinicalSummary: 'Intact gestational sac, clear embryonic crown-rump pole and yolk sac.',
  },
  trimester2: {
    key: 'trimester2',
    label: '2nd Trimester (14–27 wks)',
    shortLabel: '2nd Tri (20w)',
    periodRange: '14–27 weeks',
    presentation: 'Cephalic',
    imageUrl: usgTrimester2,
    biometryLabel: 'BPD / Anatomy',
    typicalBpdMm: 48,
    clinicalSummary: 'Second-trimester lateral profile showing cranium, beaded spine, and ample fluid.',
  },
  trimester3_cephalic: {
    key: 'trimester3_cephalic',
    label: '3rd Trimester Cephalic (28–42 wks)',
    shortLabel: '3rd Tri Cephalic',
    periodRange: '28–42 weeks',
    presentation: 'Cephalic',
    imageUrl: usgTrimester3Cephalic,
    biometryLabel: 'BPD (Head Down)',
    typicalBpdMm: 84,
    clinicalSummary: 'Cephalic vertex presentation in lower pole with curved spine and anterior placenta.',
  },
  trimester3_breech: {
    key: 'trimester3_breech',
    label: '3rd Trimester Breech (28–42 wks)',
    shortLabel: 'Breech',
    periodRange: '28–42 weeks',
    presentation: 'Breech',
    imageUrl: usgTrimester3Breech,
    biometryLabel: 'Fundal BPD (Breech)',
    typicalBpdMm: 86,
    clinicalSummary: 'Breech presentation with fetal skull in upper uterine fundus; doctor review advised.',
  },
  transverse: {
    key: 'transverse',
    label: 'Transverse Lie (28–42 wks)',
    shortLabel: 'Transverse',
    periodRange: '28–42 weeks',
    presentation: 'Transverse',
    imageUrl: usgTransverseLie,
    biometryLabel: 'Transverse Spine / BPD',
    typicalBpdMm: 82,
    clinicalSummary: 'Horizontal transverse fetal lie across uterine cavity; urgent specialist referral advised.',
  },
};

export const ULTRASOUND_SCAN_LIST: UltrasoundScanMeta[] = [
  ULTRASOUND_SCANS.trimester1,
  ULTRASOUND_SCANS.trimester2,
  ULTRASOUND_SCANS.trimester3_cephalic,
  ULTRASOUND_SCANS.trimester3_breech,
  ULTRASOUND_SCANS.transverse,
];

export function matchUltrasoundForPatient(patient: Patient): UltrasoundScanMeta {
  if (patient.weeks <= 13) {
    return ULTRASOUND_SCANS.trimester1;
  }
  if (patient.weeks <= 27) {
    if (patient.presentation === 'Transverse') return ULTRASOUND_SCANS.transverse;
    return ULTRASOUND_SCANS.trimester2;
  }
  if (patient.presentation === 'Breech') {
    return ULTRASOUND_SCANS.trimester3_breech;
  }
  if (patient.presentation === 'Transverse') {
    return ULTRASOUND_SCANS.transverse;
  }
  return ULTRASOUND_SCANS.trimester3_cephalic;
}
