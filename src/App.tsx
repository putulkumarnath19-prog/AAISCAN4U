/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { onSnapshot, query, where } from 'firebase/firestore';
import { AudioWaveform, Cloud, LogIn, LogOut } from 'lucide-react';
import { AppointmentsTab } from './components/AppointmentsTab';
import { DoctorTab } from './components/DoctorTab';
import { LiveVoiceCompanion } from './components/LiveVoiceCompanion';
import { MotherTab } from './components/MotherTab';
import {
  getTargetAngleForTrimester,
  getTrimesterFromWeeks,
} from './components/ProbeOrientationOverlay';
import { ScanGuideTab } from './components/ScanGuideTab';
import { SettingsTab } from './components/SettingsTab';
import {
  DEFAULT_PATIENTS,
  DEFAULT_SETTINGS,
  SETTINGS_KEY,
  STORAGE_KEY,
} from './data/defaultPatients';
import { APPOINTMENTS_STORAGE_KEY, DEFAULT_APPOINTMENTS } from './data/doctors';
import {
  auth,
  ensureUserRootDoc,
  getUserAppointmentsCollection,
  getUserPatientsCollection,
  getUserSettingsDoc,
  handleFirestoreError,
  OperationType,
  saveAppointmentToCloud,
  savePatientToCloud,
  saveSettingsToCloud,
  signInWithGoogle,
  signOutUser,
  updateAppointmentStatusInCloud,
} from './firebase';
import {
  AppSettings,
  DoctorAppointment,
  DoctorReviewStatus,
  LinkedAshaReport,
  Patient,
  ProbeAlignmentState,
  TabId,
  VoiceLangCode,
} from './types';
import {
  localizeFacilityName,
  localizePatientDisplay,
  localizeWorkerName,
  UI_STRINGS,
} from './utils/i18n';
import { DEFAULT_WHATSAPP_NUMBER, REPORTS_STORAGE_KEY } from './utils/reports';
import { evaluateTriage } from './utils/triage';
import { getVoiceLanguagesForUi, playVoiceTapTone, stopSpeaking } from './utils/voice';

function loadPatients(): Patient[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PATIENTS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // fallback to defaults
  }
  return DEFAULT_PATIENTS;
}

function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadAppointments(): DoctorAppointment[] {
  try {
    const raw = localStorage.getItem(APPOINTMENTS_STORAGE_KEY);
    if (!raw) return DEFAULT_APPOINTMENTS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // fallback
  }
  return DEFAULT_APPOINTMENTS;
}

function loadLinkedReports(): LinkedAshaReport[] {
  try {
    const raw = localStorage.getItem(REPORTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // fallback
  }
  return [];
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('scan');
  const [patients, setPatients] = useState<Patient[]>(loadPatients);
  const [appointments, setAppointments] = useState<DoctorAppointment[]>(loadAppointments);
  const [linkedReports, setLinkedReports] = useState<LinkedAshaReport[]>(loadLinkedReports);
  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [voiceLang, setVoiceLang] = useState<VoiceLangCode>(
    () => loadSettings().defaultVoiceLang || 'as-IN'
  );
  const [selectedId, setSelectedId] = useState<number>(() => {
    const initial = loadPatients();
    return initial[0]?.id ?? 1;
  });

  // Firebase auth & cloud sync state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authNotice, setAuthNotice] = useState('');
  const seededUidRef = useRef<string | null>(null);
  const seededApptUidRef = useRef<string | null>(null);

  // Hands-free Live Voice Companion & Audio-Only Eyes-on-Screen probe alert state
  const [liveVoiceOpen, setLiveVoiceOpen] = useState(false);
  const [audioOnlyVoiceMode, setAudioOnlyVoiceMode] = useState(false);
  const [probeAlignment, setProbeAlignment] = useState<ProbeAlignmentState>(() => {
    const initialWeeks = loadPatients()[0]?.weeks ?? 28;
    const tri = getTrimesterFromWeeks(initialWeeks);
    const target = getTargetAngleForTrimester(tri);
    return {
      issue: 'aligned',
      trimester: tri,
      plane: 'sagittal',
      actualAngleDeg: target,
      targetAngleDeg: target,
      updatedAt: Date.now(),
    };
  });

  // Sync HTML document language attribute strictly with active language
  useEffect(() => {
    document.documentElement.lang = voiceLang;
  }, [voiceLang]);

  // Persist locally for offline rural resilience
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(patients));
    } catch {
      // ignore quota error
    }
  }, [patients]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore quota error
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(APPOINTMENTS_STORAGE_KEY, JSON.stringify(appointments));
    } catch {
      // ignore quota error
    }
  }, [appointments]);

  useEffect(() => {
    try {
      localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(linkedReports));
    } catch {
      // ignore quota error
    }
  }, [linkedReports]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Attach Firestore real-time listeners only when auth is ready and user is authenticated
  useEffect(() => {
    if (!authReady || !user) return;
    let active = true;
    let unsubPatients: (() => void) | null = null;
    let unsubSettings: (() => void) | null = null;
    let unsubAppointments: (() => void) | null = null;

    const initCloudSync = async () => {
      try {
        await ensureUserRootDoc(user);
        if (!active) return;

        // 1. Patients real-time listener (owner-isolated query)
        const patientsQuery = query(
          getUserPatientsCollection(user.uid),
          where('ownerId', '==', user.uid)
        );
        unsubPatients = onSnapshot(
          patientsQuery,
          (snapshot) => {
            if (!active) return;
            if (snapshot.empty) {
              if (seededUidRef.current !== user.uid) {
                seededUidRef.current = user.uid;
                const localSnapshot = loadPatients();
                void Promise.all(
                  localSnapshot.map((p) => savePatientToCloud(user.uid, p, 'create'))
                ).catch((err) => console.error('Initial patient seed error:', err));
              }
              return;
            }

            const cloudList: Patient[] = snapshot.docs
              .map((docSnap) => {
                const d = docSnap.data();
                return {
                  id: Number(d.patientNumId) || 1,
                  name: String(d.name || 'Mother'),
                  age: Number(d.age) || 24,
                  weeks: Number(d.weeks) || 28,
                  village: String(d.village || 'Assam'),
                  phone: String(d.phone || ''),
                  bp: String(d.bp || ''),
                  weight: String(d.weight || ''),
                  hb: String(d.hb || ''),
                  heart: Number(d.heart) || 140,
                  presentation: (d.presentation as Patient['presentation']) || 'Cephalic',
                  ega: String(d.ega || ''),
                  placenta: (d.placenta as Patient['placenta']) || 'Anterior',
                  fluid: (d.fluid as Patient['fluid']) || 'Normal',
                  dangerSigns: Array.isArray(d.dangerSigns) ? d.dangerSigns : [],
                  remarks: String(d.remarks || ''),
                  scanned: Boolean(d.scanned),
                  lastScanTime: String(d.lastScanTime || ''),
                  doctorStatus: (d.doctorStatus as Patient['doctorStatus']) || 'Pending',
                  doctorNotes: String(d.doctorNotes || ''),
                  timeline: Array.isArray(d.timeline) ? d.timeline : [],
                };
              })
              .sort((a, b) => b.id - a.id);

            setPatients(cloudList);
            setSelectedId((prev) =>
              cloudList.some((p) => p.id === prev) ? prev : cloudList[0]?.id ?? 1
            );
          },
          (error) => {
            handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/patients`);
          }
        );

        // 2. Appointments real-time listener (owner-isolated query)
        const apptsQuery = query(
          getUserAppointmentsCollection(user.uid),
          where('ownerId', '==', user.uid)
        );
        unsubAppointments = onSnapshot(
          apptsQuery,
          (snapshot) => {
            if (!active) return;
            if (snapshot.empty) {
              if (seededApptUidRef.current !== user.uid) {
                seededApptUidRef.current = user.uid;
                const localAppts = loadAppointments();
                void Promise.all(
                  localAppts.map((a) => saveAppointmentToCloud(user.uid, a))
                ).catch((err) => console.error('Initial appointment seed error:', err));
              }
              return;
            }

            const cloudAppts: DoctorAppointment[] = snapshot.docs
              .map((docSnap) => {
                const d = docSnap.data();
                return {
                  id: String(d.appointmentId || docSnap.id),
                  tokenCode: String(d.tokenCode || 'AAI-100'),
                  patientNumId: Number(d.patientNumId) || 1,
                  patientName: String(d.patientName || 'Mother'),
                  patientPhone: String(d.patientPhone || ''),
                  patientVillage: String(d.patientVillage || 'Assam'),
                  patientWeeks: Number(d.patientWeeks) || 28,
                  doctorId: String(d.doctorId || 'dr-anindita-baruah'),
                  doctorName: String(d.doctorName || 'Assigned Doctor'),
                  hospital: String(d.hospital || 'Assam FRU'),
                  date: String(d.date || ''),
                  timeSlot: String(d.timeSlot || ''),
                  reason: String(d.reason || 'Antenatal Checkup'),
                  notes: String(d.notes || ''),
                  status: (d.status as DoctorAppointment['status']) || 'Confirmed',
                };
              })
              .sort((a, b) => a.date.localeCompare(b.date));

            setAppointments(cloudAppts);
          },
          (error) => {
            handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/appointments`);
          }
        );

        // 3. Settings listener
        const settingsRef = getUserSettingsDoc(user.uid);
        unsubSettings = onSnapshot(
          settingsRef,
          (docSnap) => {
            if (!active) return;
            if (!docSnap.exists()) {
              void saveSettingsToCloud(user.uid, loadSettings()).catch((err) =>
                console.error('Initial settings seed error:', err)
              );
              return;
            }
            const d = docSnap.data();
            const nextVoiceLang =
              (d.defaultVoiceLang as VoiceLangCode) || DEFAULT_SETTINGS.defaultVoiceLang;
            setSettings((prev) => ({
              facilityName: String(d.facilityName || DEFAULT_SETTINGS.facilityName),
              workerName: String(d.workerName || DEFAULT_SETTINGS.workerName),
              emergencyNumber: String(d.emergencyNumber || DEFAULT_SETTINGS.emergencyNumber),
              whatsappNumber: prev.whatsappNumber || DEFAULT_WHATSAPP_NUMBER,
              defaultVoiceLang: nextVoiceLang,
              speechRate: Number(d.speechRate) || DEFAULT_SETTINGS.speechRate,
            }));
            setVoiceLang(nextVoiceLang);
          },
          (error) => {
            handleFirestoreError(error, OperationType.GET, `users/${user.uid}/settings/clinic`);
          }
        );
      } catch (err) {
        console.error('Cloud sync initialization error:', err);
      }
    };

    void initCloudSync();

    return () => {
      active = false;
      unsubPatients?.();
      unsubSettings?.();
      unsubAppointments?.();
    };
  }, [authReady, user]);

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setAuthNotice('');
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthNotice(msg);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    setAuthNotice('');
    try {
      await signOutUser();
      seededUidRef.current = null;
      seededApptUidRef.current = null;
    } catch (err) {
      setAuthNotice(err instanceof Error ? err.message : '');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleVoiceLangChange = (nextLang: VoiceLangCode) => {
    stopSpeaking();
    setVoiceLang(nextLang);
    const updatedSettings: AppSettings = { ...settings, defaultVoiceLang: nextLang };
    setSettings(updatedSettings);
    if (user) {
      void saveSettingsToCloud(user.uid, updatedSettings).catch((err) =>
        console.error('Settings sync error:', err)
      );
    }
  };

  const handleNavigate = (tab: TabId) => {
    stopSpeaking();
    setActiveTab(tab);
  };

  const handleUpdatePatient = (
    updated: Patient,
    mode: 'ashaUpdate' | 'doctorUpdate' = 'ashaUpdate'
  ) => {
    setPatients((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    if (user) {
      void savePatientToCloud(user.uid, updated, mode).catch((err) =>
        console.error('Patient cloud update error:', err)
      );
    }
  };

  const handleAddPatient = (created: Patient) => {
    setPatients((prev) => [created, ...prev]);
    setSelectedId(created.id);
    if (user) {
      void savePatientToCloud(user.uid, created, 'create').catch((err) =>
        console.error('Patient cloud create error:', err)
      );
    }
  };

  const handleCreateAppointment = (created: DoctorAppointment) => {
    setAppointments((prev) => [created, ...prev]);
    if (user) {
      void saveAppointmentToCloud(user.uid, created).catch((err) =>
        console.error('Appointment cloud create error:', err)
      );
    }
  };

  const handleUpdateAppointmentStatus = (id: string, status: 'Completed' | 'Cancelled') => {
    setAppointments((prev) =>
      prev.map((a) => (a.id === id && a.status === 'Confirmed' ? { ...a, status } : a))
    );
    if (user) {
      void updateAppointmentStatusInCloud(user.uid, id, status).catch((err) =>
        console.error('Appointment status cloud update error:', err)
      );
    }
  };

  const handleSaveSettings = (next: AppSettings) => {
    setSettings(next);
    if (user) {
      void saveSettingsToCloud(user.uid, next).catch((err) =>
        console.error('Settings cloud save error:', err)
      );
    }
  };

  const handleDispatchLinkedReport = (report: LinkedAshaReport, updatedPatient: Patient) => {
    setLinkedReports((prev) => [report, ...prev].slice(0, 50));
    handleUpdatePatient(updatedPatient, 'ashaUpdate');
  };

  const handleMarkWhatsappSent = (reportId: string) => {
    setLinkedReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, whatsappSent: true } : r))
    );
  };

  const handleDoctorReviewReport = (
    patientId: number,
    status: DoctorReviewStatus,
    feedback: string
  ) => {
    setLinkedReports((prev) =>
      prev.map((r) =>
        r.patientId === patientId
          ? {
              ...r,
              doctorReviewed: true,
              doctorStatus: status,
              doctorFeedback: feedback,
            }
          : r
      )
    );
  };

  const handleResetDemoData = () => {
    stopSpeaking();
    setPatients(DEFAULT_PATIENTS);
    setAppointments(DEFAULT_APPOINTMENTS);
    setLinkedReports([]);
    setSettings(DEFAULT_SETTINGS);
    setVoiceLang(DEFAULT_SETTINGS.defaultVoiceLang);
    setSelectedId(DEFAULT_PATIENTS[0].id);
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(SETTINGS_KEY);
      localStorage.removeItem(APPOINTMENTS_STORAGE_KEY);
      localStorage.removeItem(REPORTS_STORAGE_KEY);
    } catch {
      // ignore
    }
    if (user) {
      void saveSettingsToCloud(user.uid, DEFAULT_SETTINGS).catch(() => {});
      void Promise.all(
        DEFAULT_PATIENTS.map((p) => savePatientToCloud(user.uid, p, 'create'))
      ).catch(() => {});
      void Promise.all(
        DEFAULT_APPOINTMENTS.map((a) => saveAppointmentToCloud(user.uid, a))
      ).catch(() => {});
    }
  };

  const selectedPatientRaw = patients.find((p) => p.id === selectedId) || patients[0];
  const selectedPatient = selectedPatientRaw
    ? localizePatientDisplay(selectedPatientRaw, voiceLang)
    : selectedPatientRaw;
  const displaySettings: AppSettings = {
    ...settings,
    facilityName: localizeFacilityName(settings.facilityName, voiceLang),
    workerName: localizeWorkerName(settings.workerName, voiceLang),
  };
  const selectedAssessment = evaluateTriage(selectedPatient, voiceLang);
  const strings = UI_STRINGS[voiceLang];
  const langButtons = getVoiceLanguagesForUi(voiceLang);

  const unreviewedReportsCount = linkedReports.filter((r) => !r.doctorReviewed).length;

  const navItems: { id: TabId; label: string; count?: number }[] = [
    { id: 'scan', label: strings.tabs.scan },
    { id: 'appointments', label: strings.tabs.appointments },
    { id: 'mother', label: strings.tabs.mother },
    {
      id: 'doctor',
      label: strings.tabs.doctor,
      count: unreviewedReportsCount > 0 ? unreviewedReportsCount : undefined,
    },
    { id: 'settings', label: strings.tabs.settings },
  ];

  const handleOpenFullVoice = () => {
    playVoiceTapTone('start');
    setAudioOnlyVoiceMode(false);
    setLiveVoiceOpen(true);
  };

  const handleOpenAudioOnlyAlerts = () => {
    playVoiceTapTone('start');
    setAudioOnlyVoiceMode(true);
    setLiveVoiceOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Subtle Gamosa accent strip */}
      <div className="gamosa-border-strip no-print" />

      {/* Strict 3-Zone Top Bar: [Brand Wordmark] — [5 single-line nav links] — [1 primary CTA] */}
      <header className="bg-[#fffdf9] border-b border-[#e5dccd] no-print">
        <div className="max-w-[1220px] mx-auto px-4 py-3.5 flex items-center justify-between gap-8">
          {/* Zone 1: Single localized brand wordmark */}
          <button
            type="button"
            onClick={() => handleNavigate('scan')}
            className="font-serif-display text-[22px] font-bold tracking-tight text-[#172a28] whitespace-nowrap shrink-0 cursor-pointer bg-transparent border-0 p-0"
          >
            {strings.brandName}
          </button>

          {/* Zone 2: 5 concise single-line text navigation links */}
          <nav
            aria-label={strings.brandName}
            className="hidden md:flex items-center gap-6 text-[14px] font-semibold"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`py-1.5 bg-transparent border-0 border-b-2 cursor-pointer transition whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                    active
                      ? 'text-[#0f6b63] border-[#0f6b63]'
                      : 'text-[#445956] border-transparent hover:text-[#172a28]'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.count ? (
                    <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-md bg-[#a82436] text-white text-[11px] font-bold font-mono-vitals">
                      {item.count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Responsive Voice Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleOpenFullVoice}
              className="min-h-[46px] inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl bg-[#a82436] hover:bg-[#8d1d2d] active:scale-[0.97] text-white text-[13.5px] font-semibold cursor-pointer transition shadow-sm whitespace-nowrap shrink-0 touch-manipulation"
            >
              <AudioWaveform className="w-4 h-4 shrink-0" />
              {strings.handsFreeVoiceCta}
            </button>
          </div>
        </div>
      </header>

      {/* Clean Compact Workspace Toolbar: Language Switcher + Mobile Nav + Cloud Sync */}
      <div className="bg-[#faf6ee] border-b border-[#e5dccd] no-print">
        <div className="max-w-[1220px] mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          {/* Strict Single-Language Switcher — renders all options in active language script */}
          <div className="flex items-center gap-1.5 p-1 bg-[#f0e7d8] rounded-xl">
            {langButtons.map((btn) => {
              const active = voiceLang === btn.code;
              return (
                <button
                  key={btn.code}
                  type="button"
                  onClick={() => handleVoiceLangChange(btn.code)}
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-[13px] font-semibold cursor-pointer transition whitespace-nowrap ${
                    active
                      ? 'bg-[#172a28] text-white'
                      : 'text-[#445956] hover:text-[#172a28]'
                  }`}
                >
                  {btn.shortLabel}
                </button>
              );
            })}
          </div>

          {/* Mobile Horizontal Nav (visible only on small screens) */}
          <nav
            aria-label={strings.tabs.scan}
            className="flex md:hidden items-center gap-1.5 overflow-x-auto w-full pb-0.5"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`min-h-[42px] px-3 py-1.5 rounded-xl text-[13px] font-semibold cursor-pointer transition whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                    active
                      ? 'bg-[#0f6b63] text-white'
                      : 'bg-white border border-[#e5dccd] text-[#172a28]'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.count ? (
                    <span
                      className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded text-[11px] font-bold font-mono-vitals ${
                        active ? 'bg-white text-[#a82436]' : 'bg-[#a82436] text-white'
                      }`}
                    >
                      {item.count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* Quiet Facility Info + Optional Google Cloud Sync */}
          <div className="hidden sm:flex items-center gap-3 text-[12.5px] text-[#445956]">
            <span>
              {displaySettings.facilityName} · {strings.emergencyWord}{' '}
              <strong className="text-[#a82436]">{displaySettings.emergencyNumber}</strong>
            </span>
            {user ? (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 font-semibold text-[#0f6b63]">
                  <Cloud className="w-3.5 h-3.5" />
                  {user.displayName?.split(' ')[0] || strings.cloudSynced}
                </span>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#d8ccb8] bg-white hover:bg-[#f4ece0] text-[12px] font-semibold text-[#172a28] cursor-pointer transition whitespace-nowrap"
                >
                  <LogOut className="w-3 h-3" />
                  {strings.cloudSignOut}
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={authBusy}
                onClick={handleGoogleSignIn}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#d8ccb8] bg-white hover:bg-[#f4ece0] text-[#172a28] text-[12px] font-semibold cursor-pointer transition whitespace-nowrap disabled:opacity-60"
              >
                <LogIn className="w-3.5 h-3.5 text-[#0f6b63]" />
                {strings.cloudSignIn}
              </button>
            )}
          </div>
        </div>
        {authNotice && (
          <div className="max-w-[1220px] mx-auto px-4 pb-2 text-[12px] text-[#a82436]">
            {authNotice}
          </div>
        )}
      </div>

      {/* Focused Main Workspace — Opens Immediately into Guided Ultrasound Scan Studio */}
      <main id="app" className="max-w-[1220px] w-full mx-auto px-4 pt-6 pb-12 flex-1">
        {activeTab === 'scan' && (
          <ScanGuideTab
            patients={patients}
            selectedId={selectedId}
            settings={displaySettings}
            voiceLang={voiceLang}
            probeAlignment={probeAlignment}
            onProbeAlignmentChange={setProbeAlignment}
            audioAlertsOpen={liveVoiceOpen && audioOnlyVoiceMode}
            onOpenAudioOnlyAlerts={handleOpenAudioOnlyAlerts}
            onSelectPatient={setSelectedId}
            onUpdatePatient={handleUpdatePatient}
            onAddPatient={handleAddPatient}
            onNavigateTab={(tab) => handleNavigate(tab)}
            onOpenLiveVoice={handleOpenFullVoice}
            linkedReports={linkedReports}
            onDispatchLinkedReport={handleDispatchLinkedReport}
            onMarkWhatsappSent={handleMarkWhatsappSent}
          />
        )}

        {activeTab === 'appointments' && (
          <AppointmentsTab
            patients={patients}
            selectedId={selectedId}
            appointments={appointments}
            settings={displaySettings}
            voiceLang={voiceLang}
            onSelectPatient={setSelectedId}
            onCreateAppointment={handleCreateAppointment}
            onUpdateAppointmentStatus={handleUpdateAppointmentStatus}
          />
        )}

        {activeTab === 'mother' && (
          <MotherTab
            patients={patients}
            selectedId={selectedId}
            appointments={appointments}
            settings={displaySettings}
            voiceLang={voiceLang}
            onSelectPatient={setSelectedId}
            onOpenLiveVoice={handleOpenFullVoice}
            onOpenBooking={() => handleNavigate('appointments')}
          />
        )}

        {activeTab === 'doctor' && (
          <DoctorTab
            patients={patients}
            selectedId={selectedId}
            appointments={appointments}
            linkedReports={linkedReports}
            settings={displaySettings}
            voiceLang={voiceLang}
            onSelectPatient={setSelectedId}
            onUpdatePatient={handleUpdatePatient}
            onMarkWhatsappSent={handleMarkWhatsappSent}
            onDoctorReviewReport={handleDoctorReviewReport}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsTab
            settings={displaySettings}
            patients={patients}
            voiceLang={voiceLang}
            user={user}
            authBusy={authBusy}
            onGoogleSignIn={handleGoogleSignIn}
            onSignOut={handleSignOut}
            onVoiceLangChange={handleVoiceLangChange}
            onSaveSettings={handleSaveSettings}
            onResetDemoData={handleResetDemoData}
          />
        )}
      </main>

      {/* Quiet, Simple Footer */}
      <footer className="border-t border-[#e5dccd] bg-[#f4ece0]/60 py-6 px-4 text-center text-[#445956] text-[12px] leading-relaxed no-print">
        <div className="font-serif-display text-[14px] font-semibold text-[#172a28]">
          {strings.footerLine1}
        </div>
        <div className="mt-1 max-w-2xl mx-auto text-[#667774]">{strings.footerDisclaimer}</div>
      </footer>

      {/* Mobile Thumb-Friendly Floating Quick Voice Button (hidden when Live Voice dock/modal is open) */}
      {!liveVoiceOpen && (
        <button
          type="button"
          onClick={handleOpenFullVoice}
          aria-label={strings.voice.mobileVoiceFab}
          className="md:hidden fixed bottom-4 right-4 z-40 min-h-[54px] px-4 py-3 rounded-2xl bg-[#a82436] hover:bg-[#8d1d2d] active:scale-95 text-white font-semibold text-[14px] inline-flex items-center gap-2 shadow-xl cursor-pointer transition touch-manipulation no-print"
        >
          <AudioWaveform className="w-5 h-5 shrink-0" />
          <span>{strings.voice.mobileVoiceFab}</span>
        </button>
      )}

      {/* Hands-Free Live Voice Companion + Eyes-on-Screen Audio-Only Probe Positioning Alerts */}
      {selectedPatient && (
        <LiveVoiceCompanion
          open={liveVoiceOpen}
          audioOnlyMode={audioOnlyVoiceMode}
          onToggleAudioOnlyMode={setAudioOnlyVoiceMode}
          onClose={() => setLiveVoiceOpen(false)}
          patient={selectedPatient}
          assessment={selectedAssessment}
          probeAlignment={probeAlignment}
          speechRate={settings.speechRate}
          voiceLang={voiceLang}
          onVoiceLangChange={handleVoiceLangChange}
        />
      )}
    </div>
  );
}
