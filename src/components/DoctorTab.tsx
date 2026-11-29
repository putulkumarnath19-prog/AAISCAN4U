import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  MessageCircle,
  PhoneCall,
  Stethoscope,
} from 'lucide-react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { ASSIGNED_DOCTORS } from '../data/doctors';
import { matchUltrasoundForPatient } from '../data/ultrasoundScans';
import {
  AppSettings,
  DoctorAppointment,
  DoctorReviewStatus,
  LinkedAshaReport,
  Patient,
  VoiceLangCode,
} from '../types';
import {
  localizeDoctor,
  localizePatientDisplay,
  localizePatientNameById,
  translateAppointmentStatus,
  translateDoctorStatus,
  translateFluid,
  translatePlacenta,
  translatePresentation,
  translateScanMeta,
  translateTimeSlot,
  translateVisitReason,
  UI_STRINGS,
} from '../utils/i18n';
import { buildWhatsappShareUrl, formatWhatsappDisplay } from '../utils/reports';
import { evaluateTriage, parseBP } from '../utils/triage';

interface DoctorTabProps {
  patients: Patient[];
  selectedId: number;
  appointments: DoctorAppointment[];
  linkedReports: LinkedAshaReport[];
  settings: AppSettings;
  voiceLang: VoiceLangCode;
  onSelectPatient: (id: number) => void;
  onUpdatePatient: (updated: Patient, mode?: 'ashaUpdate' | 'doctorUpdate') => void;
  onMarkWhatsappSent: (reportId: string) => void;
  onDoctorReviewReport: (patientId: number, status: DoctorReviewStatus, feedback: string) => void;
}

type FilterKey = 'all' | 'high' | 'medium' | 'pending' | 'reviewed';

function buildHealthRadarData(patient: Patient, lang: VoiceLangCode) {
  const m = UI_STRINGS[lang].doctor.radarMetrics;
  const bpParsed = parseBP(patient.bp);
  const sys = bpParsed?.sys ?? 0;
  const dia = bpParsed?.dia ?? 0;
  const bpScore =
    sys >= 140 || dia >= 90 ? 40 : sys >= 130 || dia >= 85 ? 70 : sys > 0 ? 94 : 78;

  const hbVal = parseFloat(patient.hb);
  const hbScore =
    Number.isNaN(hbVal) ? 75 : hbVal < 8 ? 35 : hbVal < 10 ? 64 : hbVal < 11 ? 82 : 96;

  const fhrScore =
    patient.heart < 110 || patient.heart > 165
      ? 42
      : patient.heart < 120 || patient.heart > 160
        ? 72
        : 95;

  const posScore =
    patient.presentation === 'Cephalic' ? 95 : patient.presentation === 'Breech' ? 58 : 40;

  const fluidPlacentaScore =
    patient.placenta === 'Low-lying' || patient.fluid === 'Low'
      ? 46
      : patient.fluid === 'High'
        ? 68
        : 94;

  const safetyScore = Math.max(25, 98 - patient.dangerSigns.length * 24);

  return [
    { metric: m.bp, score: bpScore, ideal: 95 },
    { metric: m.hb, score: hbScore, ideal: 95 },
    { metric: m.fhr, score: fhrScore, ideal: 95 },
    { metric: m.presentation, score: posScore, ideal: 95 },
    { metric: m.placentaFluid, score: fluidPlacentaScore, ideal: 95 },
    { metric: m.safety, score: safetyScore, ideal: 95 },
  ];
}

export const DoctorTab: React.FC<DoctorTabProps> = ({
  patients,
  selectedId,
  appointments,
  linkedReports,
  settings,
  voiceLang,
  onSelectPatient,
  onUpdatePatient,
  onMarkWhatsappSent,
  onDoctorReviewReport,
}) => {
  const [filter, setFilter] = useState<FilterKey>('all');
  const [actionMsg, setActionMsg] = useState('');
  const strings = UI_STRINGS[voiceLang];
  const d = strings.doctor;

  useEffect(() => {
    setActionMsg('');
  }, [voiceLang]);

  const filteredPatients = patients.filter((p) => {
    const t = evaluateTriage(p, voiceLang);
    if (filter === 'high') return t.level === 'high';
    if (filter === 'medium') return t.level === 'medium';
    if (filter === 'pending') return p.doctorStatus === 'Pending' || p.doctorStatus === 'Urgent';
    if (filter === 'reviewed')
      return p.doctorStatus === 'Reviewed' || p.doctorStatus === 'Referred';
    return true;
  });

  const patient =
    filteredPatients.find((p) => p.id === selectedId) ||
    patients.find((p) => p.id === selectedId) ||
    filteredPatients[0] ||
    patients[0];

  if (!patient) {
    return (
      <div className="bg-[#fffdf9] border border-[#e5dccd] rounded-2xl p-10 text-center">
        <h2 className="text-xl font-semibold mt-0">{d.noRecords}</h2>
      </div>
    );
  }

  const displayPatient = localizePatientDisplay(patient, voiceLang);
  const assessment = evaluateTriage(patient, voiceLang);
  const radarData = buildHealthRadarData(patient, voiceLang);
  const matchedUsg = matchUltrasoundForPatient(patient);
  const scanMeta = translateScanMeta(matchedUsg.key, voiceLang);
  const patientAppointments = appointments.filter((a) => a.patientNumId === patient.id);

  const resolveApptDoctorName = (appt: DoctorAppointment) => {
    const matched = ASSIGNED_DOCTORS.find((doc) => doc.id === appt.doctorId);
    return matched ? localizeDoctor(matched, voiceLang).name : appt.doctorName;
  };

  const handleDoctorDecision = (status: DoctorReviewStatus) => {
    const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const statusLabel = translateDoctorStatus(status, voiceLang);
    const timeStamp =
      voiceLang === 'as-IN'
        ? `আজি, ${nowLabel}`
        : voiceLang === 'hi-IN'
          ? `आज, ${nowLabel}`
          : `Today, ${nowLabel}`;

    const defaultNote =
      voiceLang === 'as-IN'
        ? status === 'Referred'
          ? `জৰুৰী চিকিৎসালয় প্ৰেৰণ। ${settings.emergencyNumber} এম্বুলেঞ্চৰ ব্যৱস্থা কৰক।`
          : status === 'Reviewed'
            ? 'চিকিৎসকৰ দ্বাৰা পৰীক্ষিত। স্বাভাৱিক প্ৰসৱ-পূৰ্ব যত্ন চলাই ৰাখক।'
            : 'জৰুৰী টেলি-পৰামৰ্শৰ বাবে চিহ্নিত।'
        : voiceLang === 'hi-IN'
          ? status === 'Referred'
            ? `तत्काल अस्पताल रेफर। ${settings.emergencyNumber} एम्बुलेंस की व्यवस्था करें।`
            : status === 'Reviewed'
              ? 'चिकित्सा अधिकारी द्वारा समीक्षित। नियमित प्रसव-पूर्व देखभाल जारी रखें।'
              : 'तत्काल टेली-परामर्श के लिए चिह्नित।'
          : status === 'Referred'
            ? `Urgent FRU referral initiated. Arrange ${settings.emergencyNumber} ambulance transport.`
            : status === 'Reviewed'
              ? 'Reviewed by Medical Officer. Continue supervised antenatal plan.'
              : 'Flagged urgent for tele-consultation.';

    const noteText = patient.doctorNotes.trim() || defaultNote;

    onUpdatePatient(
      {
        ...patient,
        doctorStatus: status,
        doctorNotes: noteText,
        timeline: [
          {
            time: timeStamp,
            text: `${d.clinicalReview}: ${statusLabel} — ${noteText}`,
          },
          ...patient.timeline,
        ].slice(0, 12),
      },
      'doctorUpdate'
    );

    // Sync review decision & notes live back to the linked ASHA Reports Dashboard
    onDoctorReviewReport(patient.id, status, noteText);

    setActionMsg(d.statusUpdated(statusLabel, displayPatient.name));
    window.setTimeout(() => setActionMsg(''), 3000);
  };

  const riskTextClass = (level: 'low' | 'medium' | 'high') =>
    level === 'high'
      ? 'text-[#a82436]'
      : level === 'medium'
        ? 'text-[#9a6312]'
        : 'text-[#0f6b63]';

  const verdictStyle =
    assessment.level === 'high'
      ? 'bg-[#fdf2f3] border border-[#f2c6cc] text-[#7c1927]'
      : assessment.level === 'medium'
        ? 'bg-[#fbf4e4] border border-[#ebd4a4] text-[#7a4d0c]'
        : 'bg-[#ebf7f5] border border-[#b9e2dc] text-[#0c534d]';

  const chips: { key: FilterKey; label: string }[] = [
    { key: 'all', label: `${d.filterAll} (${patients.length})` },
    {
      key: 'high',
      label: `${d.filterHigh} (${patients.filter((p) => evaluateTriage(p, voiceLang).level === 'high').length})`,
    },
    {
      key: 'medium',
      label: `${d.filterMedium} (${patients.filter((p) => evaluateTriage(p, voiceLang).level === 'medium').length})`,
    },
    {
      key: 'pending',
      label: `${d.filterPending} (${patients.filter((p) => p.doctorStatus === 'Pending' || p.doctorStatus === 'Urgent').length})`,
    },
    {
      key: 'reviewed',
      label: `${d.filterReviewed} (${patients.filter((p) => p.doctorStatus === 'Reviewed' || p.doctorStatus === 'Referred').length})`,
    },
  ];

  return (
    <div className="space-y-6">
      <section className="bg-[#fffdf9] border border-[#e5dccd] rounded-2xl p-6">
        <div className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#0f6b63]">
          {d.eyebrow} • {settings.facilityName}
        </div>
        <h2 className="text-[28px] md:text-[34px] font-semibold tracking-tight leading-[1.15] mt-1.5 mb-2 text-[#172a28]">
          {strings.doctorTitle}
        </h2>
        <p className="text-[#445956] text-[14px] leading-relaxed m-0 max-w-3xl">
          {strings.doctorSubtitle}
        </p>

        {/* Filter Controls */}
        <div className="flex flex-wrap gap-2 mt-5 pt-4 border-t border-[#efe7d8]">
          {chips.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setFilter(c.key)}
              className={`px-3.5 py-2 rounded-xl text-[12px] font-semibold cursor-pointer transition whitespace-nowrap ${
                filter === c.key
                  ? 'bg-[#172a28] text-[#faf6ee]'
                  : 'bg-[#faf6ee] text-[#172a28] border border-[#e5dccd] hover:bg-[#f4ece0]'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </section>

      {/* Incoming Linked ASHA Reports Inbox (Synced live from ASHA Scan Guide & WhatsApp) */}
      <section className="bg-[#fffdf9] border border-[#e5dccd] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#efe7d8]">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#0f6b63]">
              <FileCheck2 className="w-4 h-4 shrink-0" />
              <span>{strings.reports.doctorInboxTitle}</span>
            </div>
            <p className="m-0 mt-1 text-[13px] text-[#445956]">
              {strings.reports.doctorInboxSubtitle(
                linkedReports.length,
                linkedReports.filter((r) => !r.doctorReviewed).length
              )}
            </p>
          </div>
          {linkedReports.filter((r) => !r.doctorReviewed).length > 0 && (
            <span className="text-[12.5px] font-bold text-[#a82436]">
              {strings.reports.unreviewedBadge(
                linkedReports.filter((r) => !r.doctorReviewed).length
              )}
            </span>
          )}
        </div>

        {linkedReports.length === 0 ? (
          <p className="m-0 py-4 text-[13.5px] text-[#445956]">{strings.reports.doctorEmptyInbox}</p>
        ) : (
          <div className="divide-y divide-[#efe7d8]">
            {linkedReports.map((rpt) => {
              const isCurrent = rpt.patientId === patient.id;
              const rptMotherName = localizePatientNameById(
                rpt.patientId,
                rpt.patientName,
                voiceLang
              );
              const rptWaDisplay = formatWhatsappDisplay(rpt.whatsappNumber);
              return (
                <div
                  key={rpt.id}
                  className={`py-3.5 px-3 -mx-3 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-3 transition ${
                    isCurrent ? 'bg-[#ebf7f5]' : 'hover:bg-[#faf6ee]'
                  }`}
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[14.5px] font-semibold text-[#172a28]">
                      <span>{rptMotherName}</span>
                      <span className="text-[#9aa8a5]" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono-vitals text-[12.5px] text-[#0f6b63]">
                        {rpt.reportCode}
                      </span>
                      <span className="text-[#9aa8a5]" aria-hidden="true">
                        ·
                      </span>
                      <span className={`text-[12.5px] font-bold ${riskTextClass(rpt.riskLevel)}`}>
                        {rpt.riskBadge}
                      </span>
                    </div>

                    <div className="text-[12.5px] text-[#445956] font-mono-vitals">
                      {rpt.patientWeeks} {strings.weeksShort} · {strings.scan.vitalsSummaryBp}{' '}
                      {rpt.bp} · {strings.scan.vitalsSummaryHb} {rpt.hb} ·{' '}
                      {strings.scan.vitalsSummaryHeart} {rpt.heart} {strings.bpmUnit} ·{' '}
                      {rpt.createdAtLabel}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px]">
                      <span className="text-[#445956]">
                        {strings.reports.sentByLabel}: <strong>{rpt.ashaWorker}</strong>
                      </span>
                      <span
                        className={`font-semibold inline-flex items-center gap-1 ${
                          rpt.doctorReviewed ? 'text-[#0c534d]' : 'text-[#9a6312]'
                        }`}
                      >
                        {rpt.doctorReviewed && <Check className="w-3.5 h-3.5" />}
                        {rpt.doctorReviewed
                          ? `${strings.reports.reviewedSyncedTag}: ${translateDoctorStatus(
                              rpt.doctorStatus,
                              voiceLang
                            )}`
                          : strings.reports.awaitingReviewTag}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSelectPatient(rpt.patientId)}
                      className={`min-h-[42px] px-3.5 py-2 rounded-xl text-[12.5px] font-semibold cursor-pointer transition whitespace-nowrap ${
                        isCurrent
                          ? 'bg-[#0f6b63] text-white'
                          : 'bg-[#172a28] hover:bg-[#233f3c] text-white'
                      }`}
                    >
                      {isCurrent ? strings.reports.activeCaseTag : strings.reports.openCaseBtn}
                    </button>

                    <a
                      href={buildWhatsappShareUrl(rpt, voiceLang)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => onMarkWhatsappSent(rpt.id)}
                      className="min-h-[42px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white font-semibold text-[12.5px] no-underline transition whitespace-nowrap"
                    >
                      <MessageCircle className="w-4 h-4 shrink-0" />
                      {strings.reports.whatsappTag} ({rptWaDisplay})
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Case Queue */}
        <div className="lg:col-span-5 bg-[#fffdf9] border border-[#e5dccd] p-5 rounded-2xl">
          <h3 className="m-0 mb-1 text-[19px] font-semibold text-[#172a28]">{d.caseQueueTitle}</h3>
          <p className="text-[#445956] text-[13px] m-0 mb-4">{d.caseQueueSubtitle}</p>

          {filteredPatients.length === 0 ? (
            <div className="text-center py-8 text-[#445956] text-[14px]">{d.noMatches}</div>
          ) : (
            <div className="divide-y divide-[#efe7d8] border-t border-[#efe7d8]">
              {filteredPatients.map((p) => {
                const dp = localizePatientDisplay(p, voiceLang);
                const t = evaluateTriage(p, voiceLang);
                const isSelected = p.id === patient.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectPatient(p.id)}
                    className={`w-full text-left flex justify-between items-center gap-3 py-3.5 px-3.5 transition cursor-pointer ${
                      isSelected
                        ? 'bg-[#ebf7f5] border-l-4 border-[#0f6b63]'
                        : 'hover:bg-[#faf6ee]'
                    }`}
                  >
                    <div>
                      <div className="text-[15px] font-semibold text-[#172a28]">{dp.name}</div>
                      <div className="text-[12px] text-[#445956] mt-0.5 font-mono-vitals">
                        {p.weeks} {strings.weeksShort} • {strings.scan.vitalsSummaryBp}{' '}
                        {p.bp || '—'} • {strings.scan.vitalsSummaryHb} {p.hb || '—'}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className={`text-[12px] font-bold ${riskTextClass(t.level)}`}>
                        {t.badgeText}
                      </div>
                      <div className="text-[11px] text-[#445956] mt-0.5">
                        {translateDoctorStatus(p.doctorStatus, voiceLang)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Clinical File + Recharts Maternal Health Radar + Doctor Decision */}
        <div className="lg:col-span-7 bg-[#fffdf9] border border-[#e5dccd] p-5 md:p-6 rounded-2xl space-y-5">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#efe7d8]">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#0f6b63] mb-1">
                <Stethoscope className="w-4 h-4" />
                {d.clinicalReview}
              </div>
              <h3 className="m-0 text-[22px] font-semibold text-[#172a28]">
                {displayPatient.name}
              </h3>
              <p className="text-[#445956] text-[13px] m-0 mt-0.5 font-mono-vitals">
                {patient.age} {strings.yearsShort} • {patient.weeks} {strings.weeksShort} •{' '}
                {displayPatient.village}
                {patient.phone ? ` • ${patient.phone}` : ''}
              </p>
            </div>
            <span className="text-[12px] font-bold px-3 py-1 rounded-lg bg-[#f4ece0] text-[#172a28] whitespace-nowrap">
              {translateDoctorStatus(patient.doctorStatus, voiceLang)}
            </span>
          </div>

          <div className={`p-4 rounded-xl ${verdictStyle}`}>
            <div className="font-semibold text-[15px] mb-1">{assessment.title}</div>
            <ul className="m-0 pl-5 text-[13px] space-y-1">
              {assessment.reasons.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>

          {/* Maternal Health Radar Visualization (Recharts) + Key Vitals */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center bg-[#faf6ee] border border-[#e5dccd] rounded-xl p-4">
            <div className="md:col-span-7 h-[240px] w-full">
              <div className="text-[12px] font-semibold text-[#445956] mb-1">{d.radarTitle}</div>
              <ResponsiveContainer width="100%" height={215}>
                <RadarChart data={radarData} outerRadius="72%">
                  <PolarGrid stroke="#d8ccb8" />
                  <PolarAngleAxis
                    dataKey="metric"
                    tick={{ fill: '#172a28', fontSize: 11, fontWeight: 600 }}
                  />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                  <Radar
                    name={d.radarIdeal}
                    dataKey="ideal"
                    stroke="#b6842c"
                    fill="#b6842c"
                    fillOpacity={0.08}
                    strokeDasharray="3 3"
                  />
                  <Radar
                    name={displayPatient.name}
                    dataKey="score"
                    stroke={assessment.level === 'high' ? '#a82436' : '#0f6b63'}
                    fill={assessment.level === 'high' ? '#a82436' : '#0f6b63'}
                    fillOpacity={0.28}
                    strokeWidth={2}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#fffdf9',
                      borderColor: '#e5dccd',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>

            <div className="md:col-span-5 grid grid-cols-2 md:grid-cols-1 gap-2.5">
              <div className="bg-[#fffdf9] border border-[#e5dccd] rounded-xl p-3">
                <small className="block text-[#445956] text-[11px]">{d.bpHbLabel}</small>
                <strong className="text-[14px] font-mono-vitals text-[#172a28]">
                  {patient.bp || '—'} • {patient.hb || '—'}
                </strong>
              </div>
              <div className="bg-[#fffdf9] border border-[#e5dccd] rounded-xl p-3">
                <small className="block text-[#445956] text-[11px]">{d.fhrLabel}</small>
                <strong className="text-[14px] font-mono-vitals text-[#172a28]">
                  {patient.heart} {strings.bpmUnit}
                </strong>
              </div>
              <div className="bg-[#fffdf9] border border-[#e5dccd] rounded-xl p-3">
                <small className="block text-[#445956] text-[11px]">{d.presentationEgaLabel}</small>
                <strong className="text-[14px] text-[#172a28]">
                  {translatePresentation(patient.presentation, voiceLang)} • {patient.weeks}{' '}
                  {strings.weeksShort}
                </strong>
              </div>
              <div className="bg-[#fffdf9] border border-[#e5dccd] rounded-xl p-3">
                <small className="block text-[#445956] text-[11px]">{d.placentaFluidLabel}</small>
                <strong className="text-[14px] text-[#172a28]">
                  {translatePlacenta(patient.placenta, voiceLang)} •{' '}
                  {translateFluid(patient.fluid, voiceLang)}
                </strong>
              </div>
            </div>
          </div>

          {/* Period-Matched Fetal Ultrasound Reference Preview */}
          <div className="bg-[#0b121c] border border-[#1e2d3d] rounded-xl p-3.5 text-[#ccfbf1] grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-center">
            <div className="sm:col-span-5 rounded-lg overflow-hidden border border-[#1e3144] bg-black">
              <img
                src={matchedUsg.imageUrl}
                alt={`${scanMeta.label} — ${patient.name}`}
                referrerPolicy="no-referrer"
                className="w-full h-[145px] object-cover"
              />
            </div>
            <div className="sm:col-span-7 space-y-1.5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#5eead4]">
                {d.sonogramLabel} • {scanMeta.label}
              </div>
              <div className="text-[13px] font-semibold text-white">
                {patient.weeks} {strings.weeksShort} •{' '}
                {translatePresentation(patient.presentation, voiceLang)} • {patient.heart}{' '}
                {strings.bpmUnit}
              </div>
              <p className="m-0 text-[12px] text-[#cbd5e1] leading-relaxed">
                {scanMeta.clinicalSummary}
              </p>
              <div className="text-[11px] font-mono text-[#e7c582]">
                {translatePlacenta(patient.placenta, voiceLang)} •{' '}
                {translateFluid(patient.fluid, voiceLang)}
              </div>
            </div>
          </div>

          {/* ASHA Field & Voice Notes */}
          <div className="bg-[#faf6ee] border border-[#e5dccd] rounded-xl p-4">
            <div className="font-semibold text-[13px] text-[#172a28] mb-1">{d.ashaNotesTitle}</div>
            <p className="m-0 text-[13px] text-[#354845] whitespace-pre-line leading-relaxed">
              {displayPatient.remarks.trim() || d.noNotesYet}
            </p>
          </div>

          {patientAppointments.length > 0 && (
            <div className="bg-[#ebf7f5] border border-[#b9e2dc] rounded-xl p-4 space-y-1.5">
              <div className="font-semibold text-[13px] text-[#0c534d]">
                {d.bookedVisitsTitle} ({patientAppointments.length})
              </div>
              {patientAppointments.map((a) => (
                <div key={a.id} className="text-[13px] text-[#172a28]">
                  <strong className="font-mono-vitals">
                    {a.date} · {translateTimeSlot(a.timeSlot, voiceLang)}
                  </strong>{' '}
                  · <strong>{resolveApptDoctorName(a)}</strong> ({a.tokenCode} ·{' '}
                  {translateAppointmentStatus(a.status, voiceLang)}) —{' '}
                  {translateVisitReason(a.reason, voiceLang)}
                </div>
              ))}
            </div>
          )}

          {/* Doctor Assessment Input */}
          <div>
            <label htmlFor="doctorNotes" className="font-semibold text-[13px] text-[#172a28] block">
              {d.doctorNotesLabel}
            </label>
            <textarea
              id="doctorNotes"
              rows={3}
              placeholder={d.doctorNotesPlaceholder}
              value={displayPatient.doctorNotes}
              onChange={(e) =>
                onUpdatePatient({ ...patient, doctorNotes: e.target.value }, 'doctorUpdate')
              }
              className="w-full p-3 border border-[#d8ccb8] rounded-xl mt-1.5 bg-white text-[14px]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => handleDoctorDecision('Reviewed')}
              className="inline-flex items-center justify-center gap-1.5 bg-[#0f6b63] hover:bg-[#0c564f] text-white font-semibold text-[13px] py-3 px-3 rounded-xl cursor-pointer transition"
            >
              <ClipboardCheck className="w-4 h-4 shrink-0" />
              {d.approveAnc}
            </button>
            <button
              type="button"
              onClick={() => handleDoctorDecision('Urgent')}
              className="inline-flex items-center justify-center gap-1.5 bg-[#b6842c] hover:bg-[#996d22] text-white font-semibold text-[13px] py-3 px-3 rounded-xl cursor-pointer transition"
            >
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {d.flagUrgent}
            </button>
            <button
              type="button"
              onClick={() => handleDoctorDecision('Referred')}
              className="inline-flex items-center justify-center gap-1.5 bg-[#a82436] hover:bg-[#8d1d2d] text-white font-semibold text-[13px] py-3 px-3 rounded-xl cursor-pointer transition"
            >
              <PhoneCall className="w-4 h-4 shrink-0" />
              {d.referFru}
            </button>
          </div>

          {actionMsg && (
            <div className="flex items-center gap-2 text-[13px] font-semibold text-[#0c534d] bg-[#ebf7f5] border border-[#b9e2dc] px-3.5 py-2.5 rounded-xl">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {actionMsg}
            </div>
          )}

          {/* Care Timeline */}
          <div className="pt-4 border-t border-[#efe7d8]">
            <div className="font-semibold text-[14px] text-[#172a28] mb-2.5">{d.careTimeline}</div>
            <div className="border-l-2 border-[#b9e2dc] pl-4 space-y-3">
              {displayPatient.timeline.map((item, idx) => (
                <div key={idx} className="text-[13px]">
                  <strong className="block text-[12px] text-[#0f6b63]">{item.time}</strong>
                  <span className="text-[#354845]">{item.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
