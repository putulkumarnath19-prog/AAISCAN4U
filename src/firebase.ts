import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
  User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { AppSettings, Patient } from './types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Validate Firestore connection on startup
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await firebaseSignOut(auth);
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

function clampStr(val: string | undefined, maxLen: number, fallback = ''): string {
  const cleaned = (val ?? fallback).trim();
  return cleaned.length > maxLen ? cleaned.slice(0, maxLen) : cleaned;
}

export function patientDocId(patientId: number): string {
  const id = `patient_${Math.max(1, Math.floor(patientId))}`;
  return VALID_ID_REGEX.test(id) ? id : `patient_${Date.now()}`;
}

export async function ensureUserRootDoc(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    const displayName = clampStr(user.displayName || user.email || 'Aai-Scan Worker', 120, 'Worker');
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: user.uid,
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function buildSanitizedPatientPayload(uid: string, patient: Patient) {
  const safePresentation = (['Cephalic', 'Breech', 'Transverse'] as const).includes(
    patient.presentation
  )
    ? patient.presentation
    : 'Cephalic';
  const safePlacenta = (['Anterior', 'Posterior', 'Low-lying'] as const).includes(patient.placenta)
    ? patient.placenta
    : 'Anterior';
  const safeFluid = (['Normal', 'Low', 'High'] as const).includes(patient.fluid)
    ? patient.fluid
    : 'Normal';
  const safeStatus = (['Pending', 'Reviewed', 'Referred', 'Urgent'] as const).includes(
    patient.doctorStatus
  )
    ? patient.doctorStatus
    : 'Pending';

  return {
    ownerId: uid,
    patientNumId: Math.max(1, Number(patient.id) || Date.now()),
    name: clampStr(patient.name, 120, 'Mother'),
    age: Math.min(55, Math.max(14, Number(patient.age) || 24)),
    weeks: Math.min(44, Math.max(4, Number(patient.weeks) || 28)),
    village: clampStr(patient.village, 120, 'Assam'),
    phone: clampStr(patient.phone, 30, ''),
    bp: clampStr(patient.bp, 30, ''),
    weight: clampStr(patient.weight, 20, ''),
    hb: clampStr(patient.hb, 20, ''),
    heart: Math.min(240, Math.max(50, Number(patient.heart) || 140)),
    presentation: safePresentation,
    ega: clampStr(patient.ega, 30, `${patient.weeks}w 0d`),
    placenta: safePlacenta,
    fluid: safeFluid,
    dangerSigns: (Array.isArray(patient.dangerSigns) ? patient.dangerSigns : [])
      .filter((s): s is string => typeof s === 'string')
      .slice(0, 12)
      .map((s) => s.slice(0, 120)),
    remarks: clampStr(patient.remarks, 4000, ''),
    scanned: Boolean(patient.scanned),
    lastScanTime: clampStr(patient.lastScanTime, 60, ''),
    doctorStatus: safeStatus,
    doctorNotes: clampStr(patient.doctorNotes, 2000, ''),
    timeline: (Array.isArray(patient.timeline) ? patient.timeline : [])
      .slice(0, 20)
      .map((entry) => ({
        time: clampStr(entry?.time, 60, 'Today'),
        text: clampStr(entry?.text, 300, ''),
      })),
  };
}

export async function savePatientToCloud(
  uid: string,
  patient: Patient,
  mode: 'create' | 'ashaUpdate' | 'doctorUpdate'
): Promise<void> {
  const docId = patientDocId(patient.id);
  const path = `users/${uid}/patients/${docId}`;
  const ref = doc(db, 'users', uid, 'patients', docId);
  const base = buildSanitizedPatientPayload(uid, patient);

  try {
    if (mode === 'create') {
      await setDoc(ref, {
        ...base,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return;
    }

    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ...base,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return;
    }

    if (mode === 'doctorUpdate') {
      await updateDoc(ref, {
        doctorStatus: base.doctorStatus,
        doctorNotes: base.doctorNotes,
        timeline: base.timeline,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        name: base.name,
        age: base.age,
        weeks: base.weeks,
        village: base.village,
        phone: base.phone,
        bp: base.bp,
        weight: base.weight,
        hb: base.hb,
        heart: base.heart,
        presentation: base.presentation,
        ega: base.ega,
        placenta: base.placenta,
        fluid: base.fluid,
        dangerSigns: base.dangerSigns,
        remarks: base.remarks,
        scanned: base.scanned,
        lastScanTime: base.lastScanTime,
        doctorStatus: base.doctorStatus,
        timeline: base.timeline,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      mode === 'create' ? OperationType.CREATE : OperationType.UPDATE,
      path
    );
  }
}

export async function saveSettingsToCloud(uid: string, settings: AppSettings): Promise<void> {
  const path = `users/${uid}/settings/clinic`;
  const ref = doc(db, 'users', uid, 'settings', 'clinic');

  const safeLang = (['as-IN', 'hi-IN', 'en-IN'] as const).includes(settings.defaultVoiceLang)
    ? settings.defaultVoiceLang
    : 'as-IN';

  const sanitized = {
    facilityName: clampStr(settings.facilityName, 140, 'Kopili Valley HWC'),
    workerName: clampStr(settings.workerName, 120, 'Mina Das (ANM)'),
    emergencyNumber: clampStr(settings.emergencyNumber, 30, '108'),
    defaultVoiceLang: safeLang,
    speechRate: Math.min(2.0, Math.max(0.5, Number(settings.speechRate) || 0.95)),
  };

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...sanitized,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function getUserPatientsCollection(uid: string) {
  return collection(db, 'users', uid, 'patients');
}

export function getUserSettingsDoc(uid: string) {
  return doc(db, 'users', uid, 'settings', 'clinic');
}

export function getUserAppointmentsCollection(uid: string) {
  return collection(db, 'users', uid, 'appointments');
}

export function sanitizeAppointmentId(id: string): string {
  const cleaned = id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  return cleaned && VALID_ID_REGEX.test(cleaned) ? cleaned : `appt_${Date.now()}`;
}

export async function saveAppointmentToCloud(
  uid: string,
  appointment: import('./types').DoctorAppointment
): Promise<void> {
  const docId = sanitizeAppointmentId(appointment.id);
  const path = `users/${uid}/appointments/${docId}`;
  const ref = doc(db, 'users', uid, 'appointments', docId);
  const safeDoctorId = sanitizeAppointmentId(appointment.doctorId || 'dr-anindita-baruah');
  const safeStatus = (['Confirmed', 'Completed', 'Cancelled'] as const).includes(appointment.status)
    ? appointment.status
    : 'Confirmed';

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        appointmentId: docId,
        tokenCode: clampStr(appointment.tokenCode, 24, 'AAI-100'),
        patientNumId: Math.max(1, Number(appointment.patientNumId) || 1),
        patientName: clampStr(appointment.patientName, 120, 'Mother'),
        patientPhone: clampStr(appointment.patientPhone, 30, ''),
        patientVillage: clampStr(appointment.patientVillage, 120, 'Assam'),
        patientWeeks: Math.min(44, Math.max(4, Number(appointment.patientWeeks) || 28)),
        doctorId: safeDoctorId,
        doctorName: clampStr(appointment.doctorName, 120, 'Assigned Doctor'),
        hospital: clampStr(appointment.hospital, 160, 'Assam FRU'),
        date: clampStr(appointment.date, 20, '2026-12-01'),
        timeSlot: clampStr(appointment.timeSlot, 30, '10:30 AM'),
        reason: clampStr(appointment.reason, 160, 'Antenatal Checkup'),
        notes: clampStr(appointment.notes, 600, ''),
        status: 'Confirmed',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (safeStatus === 'Confirmed') {
      await updateDoc(ref, {
        date: clampStr(appointment.date, 20, '2026-12-01'),
        timeSlot: clampStr(appointment.timeSlot, 30, '10:30 AM'),
        reason: clampStr(appointment.reason, 160, 'Antenatal Checkup'),
        notes: clampStr(appointment.notes, 600, ''),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        status: safeStatus,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateAppointmentStatusInCloud(
  uid: string,
  appointmentId: string,
  status: 'Completed' | 'Cancelled'
): Promise<void> {
  const docId = sanitizeAppointmentId(appointmentId);
  const path = `users/${uid}/appointments/${docId}`;
  const ref = doc(db, 'users', uid, 'appointments', docId);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    await updateDoc(ref, {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

