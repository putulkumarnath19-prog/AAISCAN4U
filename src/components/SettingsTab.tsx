import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Download,
  LogIn,
  LogOut,
  RotateCcw,
  Save,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { HERITAGE_IMAGES } from '../data/heritageImages';
import { AppSettings, Patient, VoiceLangCode } from '../types';
import { UI_STRINGS } from '../utils/i18n';
import { DEFAULT_WHATSAPP_NUMBER } from '../utils/reports';
import {
  getVoiceLanguagesForUi,
  playVoiceTapTone,
  speakText,
  stopSpeaking,
} from '../utils/voice';

interface SettingsTabProps {
  settings: AppSettings;
  patients: Patient[];
  voiceLang: VoiceLangCode;
  user: User | null;
  authBusy: boolean;
  onGoogleSignIn: () => void;
  onSignOut: () => void;
  onVoiceLangChange: (lang: VoiceLangCode) => void;
  onSaveSettings: (next: AppSettings) => void;
  onResetDemoData: () => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  settings,
  patients,
  voiceLang,
  user,
  authBusy,
  onGoogleSignIn,
  onSignOut,
  onVoiceLangChange,
  onSaveSettings,
  onResetDemoData,
}) => {
  const [form, setForm] = useState<AppSettings>({ ...settings, defaultVoiceLang: voiceLang });
  const [savedNotice, setSavedNotice] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [testingVoice, setTestingVoice] = useState(false);
  const strings = UI_STRINGS[voiceLang];
  const s = strings.settings;
  const langOptions = getVoiceLanguagesForUi(voiceLang);

  useEffect(() => {
    setForm({ ...settings, defaultVoiceLang: voiceLang });
    setSavedNotice('');
  }, [settings, voiceLang]);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedWhatsapp =
      (form.whatsappNumber || DEFAULT_WHATSAPP_NUMBER).replace(/\D/g, '') ||
      DEFAULT_WHATSAPP_NUMBER;
    const cleaned: AppSettings = {
      ...form,
      facilityName: form.facilityName.trim() || 'Kopili Valley HWC',
      workerName: form.workerName.trim() || 'Mina Das (ANM)',
      emergencyNumber: form.emergencyNumber.trim() || '108',
      whatsappNumber: cleanedWhatsapp,
    };
    onSaveSettings(cleaned);
    onVoiceLangChange(cleaned.defaultVoiceLang);
    setSavedNotice(user ? s.savedCloud : s.savedLocal);
    window.setTimeout(() => setSavedNotice(''), 2800);
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: strings.brandName,
      settings: form,
      patients,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aaiscan-assam-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleTestSpeech = () => {
    if (testingVoice) {
      playVoiceTapTone('stop');
      stopSpeaking();
      setTestingVoice(false);
      return;
    }

    playVoiceTapTone('start');
    const sampleByLang: Record<VoiceLangCode, string> = {
      'as-IN': `নমস্কাৰ! ${form.facilityName} ৰ আই-স্কেন কণ্ঠস্বৰ পৰীক্ষা। জৰুৰীকালীন এম্বুলেঞ্চ নম্বৰ ${form.emergencyNumber}।`,
      'hi-IN': `नमस्कार! ${form.facilityName} के लिए आई-स्कैन वॉइस परीक्षण। आपातकालीन एम्बुलेंस नंबर ${form.emergencyNumber} है।`,
      'en-IN': `Aai-Scan voice readout test for ${form.facilityName}. Emergency ambulance number is ${form.emergencyNumber}.`,
    };

    setTestingVoice(true);
    speakText(
      sampleByLang[form.defaultVoiceLang],
      form.speechRate,
      {
        onStart: () => setTestingVoice(true),
        onEnd: () => setTestingVoice(false),
        onError: () => setTestingVoice(false),
      },
      form.defaultVoiceLang
    );
  };

  return (
    <div className="space-y-6">
      <section className="bg-[#fffdf9] border border-[#e5dccd] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 p-6 md:p-7 flex flex-col justify-center">
          <div className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#b6842c]">
            {s.eyebrow}
          </div>
          <h2 className="text-[28px] md:text-[34px] font-semibold tracking-tight leading-[1.15] mt-1.5 mb-2 text-[#172a28]">
            {strings.settingsTitle}
          </h2>
          <p className="text-[#445956] text-[14px] leading-relaxed m-0 max-w-2xl">
            {strings.settingsSubtitle}
          </p>
        </div>
        <div className="lg:col-span-5 relative min-h-[190px] bg-[#efe5d5]">
          <img
            src={HERITAGE_IMAGES.heritageGamosa}
            alt={strings.brandSub}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <form
          onSubmit={handleSave}
          className="bg-[#fffdf9] border border-[#e5dccd] p-6 rounded-2xl space-y-3.5"
        >
          <h3 className="m-0 text-[19px] font-semibold text-[#172a28]">{s.prefsTitle}</h3>

          <div>
            <label htmlFor="facilityName" className="font-semibold text-[12px] text-[#445956] block">
              {s.facilityLabel}
            </label>
            <input
              id="facilityName"
              type="text"
              value={form.facilityName}
              onChange={(e) => setForm({ ...form, facilityName: e.target.value })}
              className="w-full p-2.5 border border-[#d8ccb8] rounded-xl mt-1 bg-white"
            />
          </div>

          <div>
            <label htmlFor="workerName" className="font-semibold text-[12px] text-[#445956] block">
              {s.workerLabel}
            </label>
            <input
              id="workerName"
              type="text"
              value={form.workerName}
              onChange={(e) => setForm({ ...form, workerName: e.target.value })}
              className="w-full p-2.5 border border-[#d8ccb8] rounded-xl mt-1 bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="emergencyNumber"
              className="font-semibold text-[12px] text-[#445956] block"
            >
              {s.emergencyLabel}
            </label>
            <input
              id="emergencyNumber"
              type="text"
              value={form.emergencyNumber}
              onChange={(e) => setForm({ ...form, emergencyNumber: e.target.value })}
              className="w-full p-2.5 border border-[#d8ccb8] rounded-xl mt-1 bg-white font-mono-vitals"
            />
          </div>

          <div>
            <label
              htmlFor="whatsappNumber"
              className="font-semibold text-[12px] text-[#445956] block"
            >
              {s.whatsappLabel}
            </label>
            <input
              id="whatsappNumber"
              type="tel"
              value={form.whatsappNumber ?? DEFAULT_WHATSAPP_NUMBER}
              onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
              placeholder={DEFAULT_WHATSAPP_NUMBER}
              className="w-full p-2.5 border border-[#d8ccb8] rounded-xl mt-1 bg-white font-mono-vitals"
            />
            <p className="m-0 mt-1 text-[11.5px] text-[#5c706d]">{s.whatsappHint}</p>
          </div>

          <div>
            <label
              htmlFor="defaultVoiceLang"
              className="font-semibold text-[12px] text-[#445956] block"
            >
              {s.langLabel}
            </label>
            <select
              id="defaultVoiceLang"
              value={form.defaultVoiceLang}
              onChange={(e) => {
                const nextLang = e.target.value as VoiceLangCode;
                setForm({ ...form, defaultVoiceLang: nextLang });
                onVoiceLangChange(nextLang);
              }}
              className="w-full p-2.5 border border-[#d8ccb8] rounded-xl mt-1 bg-white"
            >
              {langOptions.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="speechRate"
              className="font-semibold text-[12px] text-[#445956] block font-mono-vitals"
            >
              {s.speedLabel} ({form.speechRate.toFixed(2)}×)
            </label>
            <input
              id="speechRate"
              type="range"
              min={0.75}
              max={1.25}
              step={0.05}
              value={form.speechRate}
              onChange={(e) => setForm({ ...form, speechRate: parseFloat(e.target.value) })}
              className="w-full my-2 accent-[#0f6b63]"
            />
          </div>

          <div className="flex flex-wrap gap-2.5 pt-2">
            <button
              type="submit"
              className="flex-1 inline-flex items-center justify-center gap-2 bg-[#0f6b63] hover:bg-[#0c564f] text-white font-semibold py-3 px-4 rounded-xl cursor-pointer transition"
            >
              <Save className="w-4 h-4" />
              {s.saveBtn}
            </button>
            <button
              type="button"
              onClick={handleTestSpeech}
              className={`min-h-[48px] inline-flex items-center justify-center gap-2 text-white font-semibold py-3 px-4 rounded-xl cursor-pointer transition active:scale-[0.98] touch-manipulation ${
                testingVoice ? 'bg-[#b6842c]' : 'bg-[#172a28] hover:bg-[#233f3c]'
              }`}
            >
              {testingVoice ? <VolumeX className="w-4 h-4 shrink-0" /> : <Volume2 className="w-4 h-4 shrink-0" />}
              {testingVoice ? s.stopTestBtn : s.testReadoutBtn}
            </button>
          </div>

          {savedNotice && (
            <div className="flex items-center gap-2 text-[13px] font-semibold text-[#0c534d] bg-[#ebf7f5] border border-[#b9e2dc] px-3.5 py-2.5 rounded-xl">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {savedNotice}
            </div>
          )}
        </form>

        {/* Cloud Sync + Offline Backups */}
        <div className="space-y-6">
          <div className="bg-[#fffdf9] border border-[#e5dccd] p-6 rounded-2xl">
            <div className="flex items-center gap-2 mb-2">
              <Cloud className="w-5 h-5 text-[#0f6b63]" />
              <h3 className="m-0 text-[19px] font-semibold text-[#172a28]">{s.cloudTitle}</h3>
            </div>
            <p className="text-[13px] text-[#445956] m-0 mb-4 leading-relaxed">{s.cloudBody}</p>

            {user ? (
              <div className="bg-[#ebf7f5] border border-[#b9e2dc] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[14px] font-semibold text-[#172a28]">
                    {user.displayName || s.signedInWorker}
                  </div>
                  <div className="text-[12px] text-[#445956]">{user.email}</div>
                </div>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 bg-[#fffdf9] hover:bg-[#faf6ee] border border-[#b9e2dc] text-[#172a28] font-semibold text-[13px] px-3.5 py-2 rounded-xl cursor-pointer transition whitespace-nowrap"
                >
                  <LogOut className="w-4 h-4" />
                  {strings.cloudSignOut}
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={authBusy}
                onClick={onGoogleSignIn}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#172a28] hover:bg-[#233f3c] text-[#faf6ee] font-semibold py-3 px-4 rounded-xl cursor-pointer transition disabled:opacity-60"
              >
                <LogIn className="w-4 h-4 text-[#e7c582]" />
                {strings.cloudSignIn}
              </button>
            )}
          </div>

          <div className="bg-[#fffdf9] border border-[#e5dccd] p-6 rounded-2xl">
            <h3 className="m-0 mb-2 text-[19px] font-semibold text-[#172a28]">{s.offlineTitle}</h3>
            <p className="text-[13px] text-[#445956] m-0 mb-4 leading-relaxed">{s.offlineBody}</p>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleExportJson}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#f4ece0] hover:bg-[#eadcc7] text-[#172a28] font-semibold py-3 px-4 rounded-xl cursor-pointer transition"
              >
                <Download className="w-4 h-4" />
                {s.exportJsonBtn(patients.length)}
              </button>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#fdf2f3] hover:bg-[#f9e1e4] border border-[#f2c6cc] text-[#a82436] font-semibold py-3 px-4 rounded-xl cursor-pointer transition"
                >
                  <RotateCcw className="w-4 h-4" />
                  {s.resetDemoBtn}
                </button>
              ) : (
                <div className="bg-[#fdf2f3] border border-[#f2c6cc] rounded-xl p-4">
                  <div className="text-[13px] font-semibold text-[#7c1927] mb-2.5">
                    {s.resetConfirmPrompt}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onResetDemoData();
                        setConfirmReset(false);
                        setSavedNotice(s.resetDoneNotice);
                        window.setTimeout(() => setSavedNotice(''), 2800);
                      }}
                      className="flex-1 bg-[#a82436] text-white font-semibold py-2.5 px-3 rounded-xl cursor-pointer text-[13px]"
                    >
                      {s.yesReset}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="flex-1 bg-white text-[#172a28] border border-[#e5dccd] font-semibold py-2.5 px-3 rounded-xl cursor-pointer text-[13px]"
                    >
                      {s.cancel}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="bg-[#fbf4e4] border border-[#ebd4a4] text-[#7a4d0c] p-3.5 rounded-xl mt-4 text-[12px] leading-relaxed">
              <strong>{s.disclaimerLabel}</strong> {strings.footerDisclaimer}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
