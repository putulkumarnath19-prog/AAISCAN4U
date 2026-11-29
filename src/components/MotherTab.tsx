import React, { useEffect, useState } from 'react';
import {
  AudioWaveform,
  Calendar,
  Heart,
  PhoneCall,
  Printer,
  ShieldAlert,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DANGER_SIGNS } from '../data/defaultPatients';
import { ASSIGNED_DOCTORS, getAssignedDoctorForPatient } from '../data/doctors';
import { HERITAGE_IMAGES } from '../data/heritageImages';
import { matchUltrasoundForPatient } from '../data/ultrasoundScans';
import { AppSettings, DoctorAppointment, Patient, VoiceLangCode } from '../types';
import {
  localizeDoctor,
  localizePatientDisplay,
  translatePresentation,
  translateScanMeta,
  translateTimeSlot,
  translateVisitReason,
  UI_STRINGS,
} from '../utils/i18n';
import { evaluateTriage, translateDangerSign } from '../utils/triage';
import { buildSpokenSummary, playVoiceTapTone, speakText, stopSpeaking } from '../utils/voice';

interface MotherTabProps {
  patients: Patient[];
  selectedId: number;
  appointments: DoctorAppointment[];
  settings: AppSettings;
  voiceLang: VoiceLangCode;
  onSelectPatient: (id: number) => void;
  onOpenLiveVoice: () => void;
  onOpenBooking: () => void;
}

export const MotherTab: React.FC<MotherTabProps> = ({
  patients,
  selectedId,
  appointments,
  settings,
  voiceLang,
  onSelectPatient,
  onOpenLiveVoice,
  onOpenBooking,
}) => {
  const patient = patients.find((p) => p.id === selectedId) || patients[0];
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechError, setSpeechError] = useState('');
  const strings = UI_STRINGS[voiceLang];
  const m = strings.mother;

  useEffect(() => {
    stopSpeaking();
    setIsSpeaking(false);
    setSpeechError('');
  }, [selectedId, voiceLang]);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  if (!patient) {
    return (
      <div className="bg-[#fffdf9] border border-[#e5dccd] rounded-2xl p-10 text-center">
        <h2 className="text-xl font-semibold mt-0">{m.noCard}</h2>
      </div>
    );
  }

  const displayPatient = localizePatientDisplay(patient, voiceLang);
  const assessment = evaluateTriage(patient, voiceLang);
  const matchedUsg = matchUltrasoundForPatient(patient);
  const scanMeta = translateScanMeta(matchedUsg.key, voiceLang);
  const assignedDoctor = localizeDoctor(getAssignedDoctorForPatient(patient), voiceLang);
  const motherBookings = appointments.filter(
    (a) => a.patientNumId === patient.id && a.status === 'Confirmed'
  );

  const resolveApptDoctor = (appt: DoctorAppointment) => {
    const matched = ASSIGNED_DOCTORS.find((d) => d.id === appt.doctorId);
    if (!matched) {
      return { name: appt.doctorName, hospital: appt.hospital };
    }
    const loc = localizeDoctor(matched, voiceLang);
    return { name: loc.name, hospital: loc.hospital };
  };

  const handleToggleReadAloud = () => {
    setSpeechError('');
    if (isSpeaking) {
      playVoiceTapTone('stop');
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }

    playVoiceTapTone('start');
    const summary = buildSpokenSummary(
      displayPatient,
      assessment,
      'mother',
      settings.emergencyNumber,
      voiceLang
    );
    setIsSpeaking(true);
    speakText(
      summary,
      settings.speechRate,
      {
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
        onError: (msg) => {
          setIsSpeaking(false);
          setSpeechError(msg);
        },
      },
      voiceLang
    );
  };

  const verdictStyle =
    assessment.level === 'high'
      ? 'bg-[#fdf2f3] border border-[#f2c6cc] text-[#7c1927]'
      : assessment.level === 'medium'
        ? 'bg-[#fbf4e4] border border-[#ebd4a4] text-[#7a4d0c]'
        : 'bg-[#ebf7f5] border border-[#b9e2dc] text-[#0c534d]';

  return (
    <div className="space-y-6">
      {/* Warm Mother's Card Header */}
      <section className="bg-[#fffdf9] border border-[#e5dccd] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 no-print">
        <div className="lg:col-span-7 p-6 md:p-7 flex flex-col justify-center">
          <div className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#a82436]">
            {m.eyebrow} • {settings.facilityName}
          </div>
          <h2 className="text-[28px] md:text-[34px] font-semibold tracking-tight leading-[1.15] mt-1.5 mb-2 text-[#172a28]">
            {strings.motherTitle}
          </h2>
          <p className="text-[#445956] text-[14px] leading-relaxed m-0 max-w-2xl mb-5">
            {strings.motherSubtitle}
          </p>

          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[230px]">
              <label
                htmlFor="motherSelect"
                className="font-semibold text-[12px] text-[#445956] block mb-1"
              >
                {m.selectCard}
              </label>
              <select
                id="motherSelect"
                value={patient.id}
                onChange={(e) => onSelectPatient(Number(e.target.value))}
                className="w-full p-2.5 border border-[#d8ccb8] rounded-xl bg-white text-[14px]"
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
            <button
              type="button"
              onClick={onOpenLiveVoice}
              className="min-h-[48px] inline-flex items-center gap-2 bg-[#172a28] hover:bg-[#233f3c] active:scale-[0.98] text-[#faf6ee] font-semibold text-[13.5px] px-4 py-2.5 rounded-xl cursor-pointer transition touch-manipulation whitespace-nowrap"
            >
              <AudioWaveform className="w-4 h-4 text-[#e7c582] shrink-0" />
              {strings.heroVoiceCta}
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[220px] bg-[#efe5d5]">
          <img
            src={HERITAGE_IMAGES.motherBaby}
            alt={strings.cardHeritage3Title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#172a28]/80 to-transparent p-4">
            <span className="text-[12px] text-[#faf6ee] font-medium">
              {strings.cardHeritage3Title}
            </span>
          </div>
        </div>
      </section>

      {/* Printable Mother Card Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Left: Mother Summary & Spoken Care Plan */}
        <div className="bg-[#fffdf9] border border-[#e5dccd] rounded-2xl overflow-hidden">
          <div className="gamosa-border-strip" />
          <div className="p-6">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#efe7d8] mb-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#a82436] text-white grid place-items-center shrink-0">
                  <Heart className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="m-0 text-[22px] font-semibold text-[#172a28]">
                    {displayPatient.name}
                  </h3>
                  <p className="m-0 text-[13px] text-[#445956] font-mono-vitals">
                    {displayPatient.village} • {patient.age} {strings.yearsShort} • {patient.weeks}{' '}
                    {strings.weeksUnit}
                  </p>
                </div>
              </div>
              <span className="text-[12px] font-semibold text-[#0f6b63] text-right">
                {settings.facilityName}
              </span>
            </div>

            <div className={`p-4 rounded-xl mb-4 ${verdictStyle}`}>
              <div className="font-semibold text-[16px] mb-1">{assessment.title}</div>
              <p className="m-0 text-[13px]">{assessment.reasons[0]}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-5">
              <div className="bg-[#faf6ee] border border-[#e5dccd] rounded-xl p-3">
                <small className="block text-[#445956] mb-0.5 text-[12px]">{m.babyHeartbeat}</small>
                <strong className="text-[16px] font-mono-vitals text-[#172a28]">
                  {patient.heart} {strings.bpmUnit}
                </strong>
              </div>
              <div className="bg-[#faf6ee] border border-[#e5dccd] rounded-xl p-3">
                <small className="block text-[#445956] mb-0.5 text-[12px]">{m.babyPosition}</small>
                <strong className="text-[16px] text-[#172a28]">
                  {translatePresentation(patient.presentation, voiceLang)}
                </strong>
              </div>
              <div className="bg-[#faf6ee] border border-[#e5dccd] rounded-xl p-3">
                <small className="block text-[#445956] mb-0.5 text-[12px]">{m.bloodPressure}</small>
                <strong className="text-[16px] font-mono-vitals text-[#172a28]">
                  {patient.bp || m.notRecorded}
                </strong>
              </div>
              <div className="bg-[#faf6ee] border border-[#e5dccd] rounded-xl p-3">
                <small className="block text-[#445956] mb-0.5 text-[12px]">{m.hemoglobin}</small>
                <strong className="text-[16px] font-mono-vitals text-[#172a28]">
                  {patient.hb ? patient.hb : m.notRecorded}
                </strong>
              </div>
            </div>

            {/* Period-Matched Fetal Ultrasound Keepsake Preview */}
            <div className="bg-[#0b121c] border border-[#1e2d3d] rounded-xl p-3 mb-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center text-[#ccfbf1]">
              <div className="sm:col-span-5 rounded-lg overflow-hidden border border-[#1e3144] bg-black">
                <img
                  src={matchedUsg.imageUrl}
                  alt={`${scanMeta.label} — ${patient.name}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-[126px] object-cover"
                />
              </div>
              <div className="sm:col-span-7 space-y-1">
                <div className="text-[10px] font-mono uppercase tracking-wider text-[#5eead4]">
                  {m.ultrasoundLabel} • {scanMeta.label}
                </div>
                <div className="text-[13px] font-semibold text-white">
                  {patient.weeks} {strings.weeksUnit} •{' '}
                  {translatePresentation(patient.presentation, voiceLang)}
                </div>
                <p className="m-0 text-[11.5px] text-[#cbd5e1] leading-relaxed">
                  {scanMeta.clinicalSummary}
                </p>
              </div>
            </div>

            {/* Care Plan + Read Aloud Instructions */}
            <div className="bg-[#ebf7f5] border border-[#b9e2dc] rounded-xl p-5">
              <h4 className="m-0 mb-2.5 text-[16px] font-semibold text-[#0c534d]">
                {m.carePlanTitle}
              </h4>
              <ul className="m-0 pl-5 text-[14px] text-[#172a28] space-y-2 leading-relaxed">
                {assessment.motherPlan.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>

              {displayPatient.doctorNotes.trim() && (
                <div className="mt-3.5 pt-3.5 border-t border-[#b9e2dc] text-[13px] text-[#172a28]">
                  <strong className="text-[#0c534d]">{m.doctorNoteLabel} </strong>
                  {displayPatient.doctorNotes}
                </div>
              )}

              <button
                type="button"
                onClick={handleToggleReadAloud}
                className={`w-full min-h-[52px] mt-4 inline-flex items-center justify-center gap-2.5 text-white font-semibold text-[15px] py-3.5 px-5 rounded-xl cursor-pointer transition active:scale-[0.98] touch-manipulation no-print ${
                  isSpeaking
                    ? 'bg-[#b6842c] hover:bg-[#996d22]'
                    : 'bg-[#0f6b63] hover:bg-[#0c564f]'
                }`}
              >
                {isSpeaking ? (
                  <>
                    <VolumeX className="w-5 h-5 shrink-0" />
                    {m.stopReading}
                  </>
                ) : (
                  <>
                    <Volume2 className="w-5 h-5 shrink-0" />
                    {m.readAloudBtn}
                  </>
                )}
              </button>
              {speechError && (
                <div className="text-[12px] text-[#a82436] mt-2 no-print">{speechError}</div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Upcoming Advance Doctor Appointment, Danger Signs, 108 Safety & Visit History */}
        <div className="space-y-6">
          <div className="bg-[#fffdf9] border border-[#e5dccd] p-6 rounded-2xl space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#0f6b63]" />
                <h3 className="m-0 text-[19px] font-semibold text-[#172a28]">
                  {m.advanceApptTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={onOpenBooking}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#0f6b63] hover:bg-[#0c564f] text-white text-[12.5px] font-semibold cursor-pointer transition no-print whitespace-nowrap"
              >
                {m.bookAdvanceSlot}
              </button>
            </div>

            {motherBookings.length > 0 ? (
              <div className="space-y-2.5">
                {motherBookings.map((appt) => {
                  const docInfo = resolveApptDoctor(appt);
                  return (
                    <div
                      key={appt.id}
                      className="bg-[#ebf7f5] border border-[#b9e2dc] rounded-xl p-4 text-[13.5px] text-[#172a28]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <strong className="text-[#0c534d]">{docInfo.name}</strong>
                        <span className="font-mono-vitals font-bold text-[#172a28]">
                          {appt.tokenCode}
                        </span>
                      </div>
                      <div className="font-mono-vitals text-[13px] font-semibold">
                        {appt.date} · {translateTimeSlot(appt.timeSlot, voiceLang)}
                      </div>
                      <div className="text-[12.5px] text-[#354845] mt-0.5">
                        {docInfo.hospital} · {translateVisitReason(appt.reason, voiceLang)}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-[#faf6ee] border border-[#e5dccd] rounded-xl p-4 text-[13.5px] text-[#445956]">
                {m.assignedDoctorPrefix}{' '}
                <strong className="text-[#172a28]">{assignedDoctor.name}</strong> (
                {assignedDoctor.hospital}). {m.bookAdvanceHint}
              </div>
            )}
          </div>

          <div className="bg-[#fffdf9] border border-[#e5dccd] p-6 rounded-2xl">
            <div className="flex items-center gap-2 mb-3">
              <ShieldAlert className="w-5 h-5 text-[#a82436]" />
              <h3 className="m-0 text-[19px] font-semibold text-[#172a28]">{m.dangerSignsTitle}</h3>
            </div>
            <div className="bg-[#fdf2f3] border border-[#f2c6cc] p-4 rounded-xl text-[#6e1a26] leading-[1.9] text-[14px]">
              <ul className="m-0 pl-5">
                {DANGER_SIGNS.map((sign) => (
                  <li
                    key={sign}
                    className={patient.dangerSigns.includes(sign) ? 'font-bold text-[#a82436]' : ''}
                  >
                    {translateDangerSign(sign, voiceLang)}
                    {patient.dangerSigns.includes(sign) ? ` ${m.markedToday}` : ''}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="bg-[#fffdf9] border border-[#e5dccd] p-6 rounded-2xl">
            <h3 className="m-0 mb-2 text-[19px] font-semibold text-[#172a28]">{m.safetyTitle}</h3>
            <p className="text-[13px] text-[#445956] m-0 mb-4 leading-relaxed">
              {m.safetyBody(settings.emergencyNumber, settings.workerName)}
            </p>

            <div className="flex flex-wrap gap-2.5 no-print">
              <a
                href={`tel:${settings.emergencyNumber}`}
                className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 bg-[#a82436] hover:bg-[#8d1d2d] text-white font-semibold py-3 px-4 rounded-xl no-underline transition"
              >
                <PhoneCall className="w-4 h-4" />
                {m.callEmergencyPrefix} {settings.emergencyNumber}
              </a>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 bg-[#172a28] hover:bg-[#233f3c] text-white font-semibold py-3 px-4 rounded-xl cursor-pointer transition"
              >
                <Printer className="w-4 h-4" />
                {m.printCard}
              </button>
            </div>
          </div>

          <div className="bg-[#fffdf9] border border-[#e5dccd] p-6 rounded-2xl">
            <h3 className="m-0 mb-3 text-[19px] font-semibold text-[#172a28]">{m.recentHistory}</h3>
            <div className="border-l-2 border-[#b9e2dc] pl-4 space-y-3">
              {displayPatient.timeline.slice(0, 5).map((entry, idx) => (
                <div key={idx} className="text-[13px]">
                  <strong className="block text-[12px] text-[#0f6b63]">{entry.time}</strong>
                  <span className="text-[#354845]">{entry.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
