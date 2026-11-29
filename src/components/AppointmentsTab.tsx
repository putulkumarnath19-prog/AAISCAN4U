import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  PhoneCall,
  Stethoscope,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import {
  APPOINTMENT_TIME_SLOTS,
  ASSIGNED_DOCTORS,
  getAssignedDoctorForPatient,
  getUpcomingDates,
  VISIT_REASONS,
} from '../data/doctors';
import {
  AppSettings,
  DoctorAppointment,
  DoctorProfile,
  Patient,
  VoiceLangCode,
} from '../types';
import {
  localizeDoctor,
  localizePatientDisplay,
  localizePatientNameById,
  translateAppointmentStatus,
  translatePresentation,
  translateTimeSlot,
  translateVisitReason,
  UI_STRINGS,
} from '../utils/i18n';
import { evaluateTriage } from '../utils/triage';
import { playVoiceTapTone, speakText, stopSpeaking } from '../utils/voice';

interface AppointmentsTabProps {
  patients: Patient[];
  selectedId: number;
  appointments: DoctorAppointment[];
  settings: AppSettings;
  voiceLang: VoiceLangCode;
  onSelectPatient: (id: number) => void;
  onCreateAppointment: (appt: DoctorAppointment) => void;
  onUpdateAppointmentStatus: (id: string, status: 'Completed' | 'Cancelled') => void;
}

function getLocalizedAppointmentNote(appt: DoctorAppointment, lang: VoiceLangCode): string {
  if (appt.id === 'appt_demo_101') {
    if (lang === 'as-IN') {
      return '৩৪ সপ্তাহৰ স্কেনত শিশুৰ ওলোটা অৱস্থান দেখা গৈছে; বিশেষজ্ঞ পৰীক্ষাৰ বাবে আগতীয়া বুকিং।';
    }
    if (lang === 'hi-IN') {
      return '34 सप्ताह की जांच में शिशु उल्टी स्थिति में दिखा; विशेषज्ञ जांच के लिए अग्रिम बुकिंग।';
    }
  }
  if (appt.id === 'appt_demo_102') {
    if (lang === 'as-IN') {
      return '২৮ সপ্তাহৰ বিকাশ পৰীক্ষা আৰু আইৰন টেবলেট সংগ্ৰহ।';
    }
    if (lang === 'hi-IN') {
      return '28 सप्ताह की वृद्धि जांच और आयरन की गोली के लिए मुलाकात।';
    }
  }
  return appt.notes;
}

export const AppointmentsTab: React.FC<AppointmentsTabProps> = ({
  patients,
  selectedId,
  appointments,
  settings,
  voiceLang,
  onSelectPatient,
  onCreateAppointment,
  onUpdateAppointmentStatus,
}) => {
  const strings = UI_STRINGS[voiceLang];
  const t = strings.appointments;
  const patient = patients.find((p) => p.id === selectedId) || patients[0];
  const recommendedDoctorRaw = useMemo(
    () => (patient ? getAssignedDoctorForPatient(patient) : ASSIGNED_DOCTORS[0]),
    [patient]
  );

  const upcomingDates = useMemo(() => getUpcomingDates(14, voiceLang), [voiceLang]);

  const [selectedDoctorId, setSelectedDoctorId] = useState<string>(recommendedDoctorRaw.id);
  const [selectedDate, setSelectedDate] = useState<string>(upcomingDates[0]?.iso || '2026-12-01');
  const [selectedSlot, setSelectedSlot] = useState<string>(APPOINTMENT_TIME_SLOTS[1]);
  const [selectedReason, setSelectedReason] = useState<string>(VISIT_REASONS[0]);
  const [notes, setNotes] = useState<string>('');
  const [confirmedSlip, setConfirmedSlip] = useState<DoctorAppointment | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [bookingError, setBookingError] = useState<string>('');

  // Auto-select mother's assigned doctor when switching mothers
  useEffect(() => {
    setSelectedDoctorId(recommendedDoctorRaw.id);
    setConfirmedSlip(null);
    setBookingError('');
  }, [recommendedDoctorRaw.id, patient?.id]);

  // Clear old-language error & stop speech when language switches
  useEffect(() => {
    setBookingError('');
    stopSpeaking();
    setSpeakingId(null);
  }, [voiceLang]);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  if (!patient) {
    return (
      <div className="bg-[#fffdf9] border border-[#e5dccd] rounded-2xl p-10 text-center">
        <h2 className="text-xl font-semibold m-0">{t.noMothers}</h2>
      </div>
    );
  }

  const displayPatient = localizePatientDisplay(patient, voiceLang);
  const localizedDoctors = ASSIGNED_DOCTORS.map((doc) => localizeDoctor(doc, voiceLang));
  const activeDoctor: DoctorProfile =
    localizedDoctors.find((d) => d.id === selectedDoctorId) || localizedDoctors[0];
  const assessment = evaluateTriage(patient, voiceLang);

  const resolveApptDoctor = (appt: DoctorAppointment) => {
    const matched = ASSIGNED_DOCTORS.find((d) => d.id === appt.doctorId);
    if (!matched) {
      return { name: appt.doctorName, hospital: appt.hospital };
    }
    const loc = localizeDoctor(matched, voiceLang);
    return { name: loc.name, hospital: loc.hospital };
  };

  // Check slots already booked for this doctor & date
  const takenSlots = new Set(
    appointments
      .filter(
        (a) =>
          a.doctorId === activeDoctor.id &&
          a.date === selectedDate &&
          a.status === 'Confirmed'
      )
      .map((a) => a.timeSlot)
  );

  const buildBookingVoiceText = (appt: DoctorAppointment): string => {
    const docInfo = resolveApptDoctor(appt);
    const slotLabel = translateTimeSlot(appt.timeSlot, voiceLang);
    const motherDisplayName = localizePatientNameById(appt.patientNumId, appt.patientName, voiceLang);
    if (voiceLang === 'as-IN') {
      return `নমস্কাৰ ${motherDisplayName}। আপোনাৰ এপইণ্টমেণ্ট নিশ্চিত হ’ল। চিকিৎসক ${docInfo.name}, ${docInfo.hospital}। তাৰিখ ${appt.date}, সময় ${slotLabel}। টোকেন নম্বৰ ${appt.tokenCode}। অনুগ্ৰহ কৰি মাতৃৰ কাৰ্ডখন লগত আনিব।`;
    }
    if (voiceLang === 'hi-IN') {
      return `नमस्कार ${motherDisplayName}। आपकी अपॉइंटमेंट पक्की हो गई है। डॉक्टर ${docInfo.name}, ${docInfo.hospital}। तारीख ${appt.date}, समय ${slotLabel}। टोकन नंबर ${appt.tokenCode}। कृपया अपना माँ कार्ड साथ लेकर आएं।`;
    }
    return `Namaskar ${motherDisplayName}. Your advance appointment is confirmed with ${docInfo.name} at ${docInfo.hospital} on ${appt.date} at ${slotLabel}. Your token number is ${appt.tokenCode}. Please bring your Mother's Card.`;
  };

  const handleToggleSpeakBooking = (appt: DoctorAppointment) => {
    if (speakingId === appt.id) {
      playVoiceTapTone('stop');
      stopSpeaking();
      setSpeakingId(null);
      return;
    }
    playVoiceTapTone('start');
    setSpeakingId(appt.id);
    speakText(
      buildBookingVoiceText(appt),
      settings.speechRate,
      {
        onStart: () => setSpeakingId(appt.id),
        onEnd: () => setSpeakingId(null),
        onError: () => setSpeakingId(null),
      },
      voiceLang
    );
  };

  const handleConfirmBooking = (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError('');
    if (takenSlots.has(selectedSlot)) {
      setBookingError(t.slotTakenError);
      return;
    }

    const tokenNum = 210 + ((Date.now() % 780) + 1);
    const rawDoc = ASSIGNED_DOCTORS.find((d) => d.id === activeDoctor.id) || recommendedDoctorRaw;
    const autoSummaryNote =
      notes.trim() ||
      (voiceLang === 'as-IN'
        ? `${patient.weeks} সপ্তাহ · ${translatePresentation(patient.presentation, voiceLang)} · হৃদস্পন্দন ${patient.heart}${
            assessment.level === 'high' ? ` · ${assessment.badgeText}` : ''
          }`
        : voiceLang === 'hi-IN'
          ? `${patient.weeks} सप्ताह · ${translatePresentation(patient.presentation, voiceLang)} · धड़कन ${patient.heart}${
              assessment.level === 'high' ? ` · ${assessment.badgeText}` : ''
            }`
          : `${patient.weeks} weeks gestation · ${patient.presentation} · FHR ${patient.heart} bpm${
              assessment.level === 'high' ? ' · High-Risk Priority' : ''
            }`);

    const created: DoctorAppointment = {
      id: `appt_${Date.now()}`,
      tokenCode: `AAI-${tokenNum}`,
      patientNumId: patient.id,
      patientName: patient.name,
      patientPhone: patient.phone,
      patientVillage: patient.village,
      patientWeeks: patient.weeks,
      doctorId: rawDoc.id,
      doctorName: rawDoc.name,
      hospital: rawDoc.hospital,
      date: selectedDate,
      timeSlot: selectedSlot,
      reason: selectedReason,
      notes: autoSummaryNote,
      status: 'Confirmed',
      createdAtLabel:
        voiceLang === 'as-IN' ? 'এইমাত্ৰ বুক কৰা হ’ল' : voiceLang === 'hi-IN' ? 'अभी बुक किया गया' : 'Booked just now',
    };

    onCreateAppointment(created);
    setConfirmedSlip(created);
    setNotes('');
  };

  const motherAppointments = appointments.filter((a) => a.patientNumId === patient.id);
  const otherAppointments = appointments.filter((a) => a.patientNumId !== patient.id);

  return (
    <div className="space-y-6">
      {/* Header & Mother Picker */}
      <section className="bg-[#fffdf9] border border-[#e5dccd] rounded-2xl p-5 sm:p-6 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <div className="text-[12px] font-semibold text-[#0f6b63]">{t.eyebrow}</div>
          <h2 className="m-0 mt-1 text-[26px] sm:text-[32px] font-semibold tracking-tight leading-tight text-[#172a28]">
            {t.heading}
          </h2>
          <p className="m-0 mt-1.5 text-[14px] text-[#445956] leading-relaxed">{t.subtitle}</p>
        </div>

        <div className="min-w-[240px]">
          <label
            htmlFor="bookingMotherSelect"
            className="block text-[12px] font-semibold text-[#445956] mb-1"
          >
            {t.bookingForMother}
          </label>
          <select
            id="bookingMotherSelect"
            value={patient.id}
            onChange={(e) => onSelectPatient(Number(e.target.value))}
            className="w-full min-h-[44px] px-3.5 py-2 border border-[#d8ccb8] rounded-xl bg-white text-[14px] font-semibold text-[#172a28]"
          >
            {patients.map((p) => {
              const dp = localizePatientDisplay(p, voiceLang);
              return (
                <option key={p.id} value={p.id}>
                  {dp.name} — {p.weeks} {strings.weeksShort} ({dp.village})
                </option>
              );
            })}
          </select>
        </div>
      </section>

      {/* 3 Assigned Doctor Portfolio Cards */}
      <section aria-label={t.eyebrow} className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {localizedDoctors.map((doc) => {
          const isSelected = doc.id === activeDoctor.id;
          const isAssigned = doc.id === recommendedDoctorRaw.id;
          return (
            <article
              key={doc.id}
              className={`bg-[#fffdf9] rounded-2xl overflow-hidden flex flex-col justify-between transition ${
                isSelected
                  ? 'border-2 border-[#0f6b63] shadow-sm'
                  : 'border border-[#e5dccd] hover:border-[#cbbca4]'
              }`}
            >
              <div>
                <div className="aspect-[4/3] bg-[#efe5d5] relative overflow-hidden">
                  <img
                    src={doc.portraitUrl}
                    alt={`${doc.name} — ${doc.specialty}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#172a28]/80 via-[#172a28]/30 to-transparent" />
                  <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
                    <div className="text-[11px] font-medium text-[#f5ddb0]">{doc.credentials}</div>
                    <h3 className="m-0 text-[18px] font-semibold leading-snug">{doc.name}</h3>
                  </div>
                </div>

                <div className="p-4 sm:p-5 space-y-2.5">
                  {isAssigned && (
                    <div className="text-[12px] font-semibold text-[#0f6b63]">
                      {t.assignedForPrefix} {displayPatient.name} ({displayPatient.village})
                    </div>
                  )}

                  <div className="text-[13.5px] font-semibold text-[#172a28] leading-snug">
                    {doc.specialty}
                  </div>

                  <div className="text-[12.5px] text-[#445956] space-y-1">
                    <div className="flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 mt-0.5 text-[#a82436] shrink-0" />
                      <span>{doc.hospital}</span>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <Clock className="w-3.5 h-3.5 mt-0.5 text-[#0f6b63] shrink-0" />
                      <span>
                        {doc.opdDays} · {doc.opdHours}
                      </span>
                    </div>
                  </div>

                  <div className="text-[12px] text-[#445956] pt-1">
                    <span>
                      {doc.experienceYears} {t.experienceSuffix}
                    </span>
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span>{doc.languages.join(', ')}</span>
                  </div>
                </div>
              </div>

              <div className="px-4 sm:px-5 pb-5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDoctorId(doc.id);
                    setConfirmedSlip(null);
                    setBookingError('');
                  }}
                  className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl text-[13.5px] font-semibold cursor-pointer transition ${
                    isSelected
                      ? 'bg-[#0f6b63] text-white'
                      : 'bg-[#faf6ee] hover:bg-[#f0e6d5] text-[#172a28] border border-[#e5dccd]'
                  }`}
                >
                  {isSelected ? t.selectedForBooking : t.viewPortfolioBook}
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {/* Detailed Selected Doctor Portfolio + Simple 3-Step Advance Booking Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left 5 Cols: Selected Doctor Full Portfolio */}
        <section className="lg:col-span-5 bg-[#fffdf9] border border-[#e5dccd] rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="pb-4 border-b border-[#efe7d8]">
              <div className="text-[12px] font-semibold text-[#a82436]">
                {t.doctorPortfolioEyebrow}
              </div>
              <h3 className="m-0 mt-1 text-[23px] font-semibold text-[#172a28]">
                {activeDoctor.name}
              </h3>
              <div className="text-[13px] text-[#445956] mt-0.5">
                {activeDoctor.credentials} · {activeDoctor.district}
              </div>
            </div>

            <p className="m-0 text-[14px] text-[#2c403d] leading-relaxed">{activeDoctor.bio}</p>

            <div>
              <div className="text-[12.5px] font-semibold text-[#172a28] mb-1.5">
                {t.careAreasHeading}
              </div>
              <ul className="m-0 pl-5 space-y-1 text-[13.5px] text-[#354845]">
                {activeDoctor.focusAreas.map((area) => (
                  <li key={area}>{area}</li>
                ))}
              </ul>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#efe7d8] text-[13px]">
              <div>
                <div className="text-[11.5px] font-semibold text-[#445956]">{t.assignedVillages}</div>
                <div className="font-medium text-[#172a28] mt-0.5">
                  {activeDoctor.catchmentVillages.join(', ')}
                </div>
              </div>
              <div>
                <div className="text-[11.5px] font-semibold text-[#445956]">{t.clinicHelpline}</div>
                <div className="font-mono-vitals font-semibold text-[#0f6b63] mt-0.5">
                  {activeDoctor.phoneHelpline}
                </div>
              </div>
            </div>

            <div className="bg-[#ebf7f5] border border-[#b9e2dc] rounded-xl p-3.5 text-[13px] text-[#0c534d]">
              <strong className="block mb-1">{t.freeBenefitsHeading}</strong>
              {activeDoctor.freeSchemes.join(' · ')}
            </div>
          </div>

          <a
            href={`tel:${activeDoctor.phoneHelpline}`}
            className="min-h-[46px] inline-flex items-center justify-center gap-2 bg-[#faf6ee] hover:bg-[#f0e6d5] border border-[#e5dccd] text-[#172a28] font-semibold text-[13.5px] px-4 py-2.5 rounded-xl no-underline transition"
          >
            <PhoneCall className="w-4 h-4 text-[#0f6b63]" />
            {t.callHospitalDesk} ({activeDoctor.phoneHelpline})
          </a>
        </section>

        {/* Right 7 Cols: Simple 3-Step Advance Appointment Booking */}
        <section className="lg:col-span-7 bg-[#fffdf9] border border-[#e5dccd] rounded-2xl p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#efe7d8] mb-5">
            <div>
              <div className="text-[12px] font-semibold text-[#0f6b63]">{t.bookingEyebrow}</div>
              <h3 className="m-0 mt-0.5 text-[22px] font-semibold text-[#172a28]">
                {t.reserveSlotPrefix} {activeDoctor.name}
              </h3>
              <p className="m-0 mt-0.5 text-[13px] text-[#445956]">
                {t.patientLabel} <strong className="text-[#172a28]">{displayPatient.name}</strong> (
                {patient.weeks} {strings.weeksUnit} · {displayPatient.village})
              </p>
            </div>
            <Stethoscope className="w-5 h-5 text-[#0f6b63] shrink-0 mt-1" />
          </div>

          {confirmedSlip && (
            <div className="bg-[#ebf7f5] border border-[#0f6b63] rounded-2xl p-5 mb-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-[#0c534d] font-semibold text-[16px]">
                  <CheckCircle2 className="w-5 h-5" />
                  {t.confirmedHeading}
                </div>
                <span className="font-mono-vitals text-[15px] font-bold text-[#172a28]">
                  {t.tokenLabel} {confirmedSlip.tokenCode}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[13.5px] text-[#172a28]">
                <div>
                  <span className="text-[#445956]">{t.motherLabel}</span>{' '}
                  <strong>
                    {localizePatientNameById(
                      confirmedSlip.patientNumId,
                      confirmedSlip.patientName,
                      voiceLang
                    )}
                  </strong>
                </div>
                <div>
                  <span className="text-[#445956]">{t.doctorLabel}</span>{' '}
                  <strong>{resolveApptDoctor(confirmedSlip).name}</strong>
                </div>
                <div>
                  <span className="text-[#445956]">{t.dateTimeLabel}</span>{' '}
                  <strong className="font-mono-vitals">
                    {confirmedSlip.date} · {translateTimeSlot(confirmedSlip.timeSlot, voiceLang)}
                  </strong>
                </div>
                <div>
                  <span className="text-[#445956]">{t.hospitalLabel}</span>{' '}
                  <strong>{resolveApptDoctor(confirmedSlip).hospital}</strong>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleToggleSpeakBooking(confirmedSlip)}
                  className={`min-h-[48px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-[13.5px] font-semibold cursor-pointer transition active:scale-[0.98] touch-manipulation ${
                    speakingId === confirmedSlip.id
                      ? 'bg-[#b6842c] hover:bg-[#996d22]'
                      : 'bg-[#0f6b63] hover:bg-[#0c564f]'
                  }`}
                >
                  {speakingId === confirmedSlip.id ? (
                    <>
                      <VolumeX className="w-4 h-4 shrink-0" /> {t.stopReading}
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-4 h-4 shrink-0" /> {t.readAloud}
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmedSlip(null)}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-white border border-[#b9e2dc] text-[#172a28] text-[13px] font-semibold cursor-pointer transition"
                >
                  {t.bookAnotherDate}
                </button>
              </div>
            </div>
          )}

          <form onSubmit={handleConfirmBooking} className="space-y-5">
            {/* Step 1: Pick Upcoming Date */}
            <div>
              <div className="text-[13.5px] font-semibold text-[#172a28] mb-2">{t.step1Date}</div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {upcomingDates.map((d) => {
                  const active = selectedDate === d.iso;
                  return (
                    <button
                      key={d.iso}
                      type="button"
                      onClick={() => {
                        setSelectedDate(d.iso);
                        setBookingError('');
                      }}
                      className={`min-w-[74px] min-h-[64px] px-2.5 py-2 rounded-xl flex flex-col items-center justify-center cursor-pointer transition shrink-0 ${
                        active
                          ? 'bg-[#172a28] text-white'
                          : 'bg-[#faf6ee] hover:bg-[#f0e6d5] text-[#172a28] border border-[#e5dccd]'
                      }`}
                    >
                      <span className="text-[11px] opacity-80">{d.dayShort}</span>
                      <span className="text-[18px] font-bold font-mono-vitals leading-tight">
                        {d.dateNum}
                      </span>
                      <span className="text-[11px] opacity-80">{d.monthShort}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Pick OPD Time Slot */}
            <div>
              <div className="text-[13.5px] font-semibold text-[#172a28] mb-2">{t.step2Slot}</div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {APPOINTMENT_TIME_SLOTS.map((slot) => {
                  const isBooked = takenSlots.has(slot);
                  const active = selectedSlot === slot && !isBooked;
                  return (
                    <button
                      key={slot}
                      type="button"
                      disabled={isBooked}
                      onClick={() => {
                        setSelectedSlot(slot);
                        setBookingError('');
                      }}
                      className={`min-h-[46px] px-2 py-2 rounded-xl text-[13px] font-semibold font-mono-vitals cursor-pointer transition whitespace-nowrap ${
                        isBooked
                          ? 'bg-[#f4ece0] text-[#9aa8a5] line-through cursor-not-allowed'
                          : active
                            ? 'bg-[#0f6b63] text-white'
                            : 'bg-[#faf6ee] hover:bg-[#f0e6d5] text-[#172a28] border border-[#e5dccd]'
                      }`}
                    >
                      {translateTimeSlot(slot, voiceLang)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Visit Purpose */}
            <div>
              <div className="text-[13.5px] font-semibold text-[#172a28] mb-2">{t.step3Reason}</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {VISIT_REASONS.map((reason) => {
                  const active = selectedReason === reason;
                  return (
                    <button
                      key={reason}
                      type="button"
                      onClick={() => setSelectedReason(reason)}
                      className={`min-h-[44px] px-3.5 py-2 rounded-xl text-left text-[13px] font-semibold cursor-pointer transition ${
                        active
                          ? 'bg-[#172a28] text-white'
                          : 'bg-[#faf6ee] hover:bg-[#f0e6d5] text-[#172a28] border border-[#e5dccd]'
                      }`}
                    >
                      {translateVisitReason(reason, voiceLang)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Note */}
            <div>
              <label
                htmlFor="bookingNote"
                className="block text-[13px] font-semibold text-[#445956] mb-1"
              >
                {t.optionalNoteLabel}
              </label>
              <input
                id="bookingNote"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t.optionalNotePlaceholder}
                className="w-full min-h-[44px] px-3.5 py-2 border border-[#d8ccb8] rounded-xl bg-white text-[14px]"
              />
            </div>

            {bookingError && (
              <div className="text-[13px] text-[#a82436] bg-[#fdf2f3] border border-[#f2c6cc] px-3.5 py-2.5 rounded-xl">
                {bookingError}
              </div>
            )}

            <button
              type="submit"
              className="w-full min-h-[52px] inline-flex items-center justify-center gap-2 bg-[#a82436] hover:bg-[#8d1d2d] text-white font-semibold text-[16px] px-5 py-3 rounded-2xl cursor-pointer transition"
            >
              <Calendar className="w-5 h-5" />
              {t.confirmBtnPrefix} ({translateTimeSlot(selectedSlot, voiceLang)})
            </button>
          </form>
        </section>
      </div>

      {/* Booked Advance Appointments List */}
      <section className="bg-[#fffdf9] border border-[#e5dccd] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#efe7d8]">
          <div>
            <h3 className="m-0 text-[20px] font-semibold text-[#172a28]">{t.upcomingHeading}</h3>
            <p className="m-0 mt-0.5 text-[13px] text-[#445956]">
              {t.upcomingSubtitle(
                motherAppointments.length,
                displayPatient.name,
                otherAppointments.length
              )}
            </p>
          </div>
        </div>

        {appointments.length === 0 ? (
          <p className="text-[14px] text-[#445956] py-6 text-center m-0">{t.emptyList}</p>
        ) : (
          <div className="divide-y divide-[#efe7d8]">
            {[...motherAppointments, ...otherAppointments].map((appt) => {
              const isConfirmed = appt.status === 'Confirmed';
              const docInfo = resolveApptDoctor(appt);
              const displayNote = getLocalizedAppointmentNote(appt, voiceLang);
              return (
                <div
                  key={appt.id}
                  className="py-4 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-[240px]">
                    <div className="flex flex-wrap items-center gap-2 text-[15px] font-semibold text-[#172a28]">
                      <span>
                        {localizePatientNameById(appt.patientNumId, appt.patientName, voiceLang)}
                      </span>
                      <span className="text-[#9aa8a5]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#0f6b63]">{docInfo.name}</span>
                      <span className="text-[#9aa8a5]" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono-vitals text-[13px] text-[#445956]">
                        {appt.tokenCode}
                      </span>
                    </div>
                    <div className="text-[13px] text-[#445956]">
                      <span className="font-mono-vitals font-semibold text-[#172a28]">
                        {appt.date} · {translateTimeSlot(appt.timeSlot, voiceLang)}
                      </span>
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span>{docInfo.hospital}</span>
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span>{translateVisitReason(appt.reason, voiceLang)}</span>
                    </div>
                    {displayNote && (
                      <div className="text-[12.5px] text-[#5c706d]">{displayNote}</div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-[12.5px] font-semibold mr-2 ${
                        appt.status === 'Confirmed'
                          ? 'text-[#0f6b63]'
                          : appt.status === 'Completed'
                            ? 'text-[#445956]'
                            : 'text-[#a82436]'
                      }`}
                    >
                      {translateAppointmentStatus(appt.status, voiceLang)}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleToggleSpeakBooking(appt)}
                      className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-semibold cursor-pointer transition active:scale-[0.98] touch-manipulation whitespace-nowrap ${
                        speakingId === appt.id
                          ? 'bg-[#b6842c] text-white'
                          : 'bg-[#faf6ee] hover:bg-[#f0e6d5] border border-[#e5dccd] text-[#172a28]'
                      }`}
                    >
                      {speakingId === appt.id ? (
                        <VolumeX className="w-4 h-4 text-white shrink-0" />
                      ) : (
                        <Volume2 className="w-4 h-4 text-[#0f6b63] shrink-0" />
                      )}
                      {speakingId === appt.id ? t.stop : t.listen}
                    </button>

                    {isConfirmed && (
                      <>
                        <button
                          type="button"
                          onClick={() => onUpdateAppointmentStatus(appt.id, 'Completed')}
                          className="min-h-[40px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#ebf7f5] hover:bg-[#d8efe9] text-[#0c534d] text-[12.5px] font-semibold cursor-pointer transition whitespace-nowrap"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          {t.done}
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateAppointmentStatus(appt.id, 'Cancelled')}
                          className="min-h-[40px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#fdf2f3] hover:bg-[#f9e1e4] text-[#8d1d2d] text-[12.5px] font-semibold cursor-pointer transition whitespace-nowrap"
                        >
                          <XCircle className="w-4 h-4" />
                          {t.cancel}
                        </button>
                      </>
                    )}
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
