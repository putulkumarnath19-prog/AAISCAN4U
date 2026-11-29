import React, { useImperativeHandle, useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Globe,
  Pause,
  Play,
  Ruler,
  SlidersHorizontal,
  Upload,
  X,
} from 'lucide-react';
import {
  matchUltrasoundForPatient,
  ULTRASOUND_SCAN_LIST,
  ULTRASOUND_SCANS,
  UltrasoundScanKey,
} from '../data/ultrasoundScans';
import { Patient, VoiceLangCode } from '../types';
import {
  translateFluid,
  translatePlacenta,
  translatePresentation,
  translateScanMeta,
  UI_STRINGS,
} from '../utils/i18n';

export interface UltrasoundCanvasHandle {
  captureFrame: () => string | null;
  setFrozenState: (frozen: boolean) => void;
}

interface UltrasoundCanvasProps {
  patient: Patient;
  isScanning: boolean;
  progress: number; // 0..100
  voiceLang?: VoiceLangCode;
  simpleMode?: boolean;
  overlay?: React.ReactNode;
  onManualCapture?: (dataUrl: string, label: string) => void;
}

interface CaliperPoint {
  x: number;
  y: number;
}

const DEPTH_OPTIONS = [12, 15, 18] as const;

export const UltrasoundCanvas = React.forwardRef<UltrasoundCanvasHandle, UltrasoundCanvasProps>(
  ({ patient, isScanning, progress, voiceLang = 'en-IN', simpleMode = false, overlay, onManualCapture }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const loadedImageRef = useRef<HTMLImageElement | null>(null);

    const [selectedScanOverride, setSelectedScanOverride] = useState<'auto' | UltrasoundScanKey>(
      'auto'
    );
    const [customImageUrl, setCustomImageUrl] = useState<string | null>(null);
    const [customImageName, setCustomImageName] = useState<string>('');
    const [showUrlInput, setShowUrlInput] = useState<boolean>(false);
    const [showFineTune, setShowFineTune] = useState<boolean>(!simpleMode);
    const [urlDraft, setUrlDraft] = useState<string>('');
    const [urlNotice, setUrlNotice] = useState<string>('');
    const [gain, setGain] = useState<number>(108);
    const [depthCm, setDepthCm] = useState<(typeof DEPTH_OPTIONS)[number]>(15);
    const [frozen, setFrozen] = useState<boolean>(false);
    const [caliperMode, setCaliperMode] = useState<boolean>(false);
    const [caliperPoints, setCaliperPoints] = useState<CaliperPoint[]>([]);
    const [imageReadyTick, setImageReadyTick] = useState<number>(0);
    const [lastSnapshot, setLastSnapshot] = useState<{ url: string; label: string } | null>(null);

    const strings = UI_STRINGS[voiceLang];
    const c = strings.canvas;

    const autoScan = matchUltrasoundForPatient(patient);
    const activeScan =
      selectedScanOverride === 'auto' ? autoScan : ULTRASOUND_SCANS[selectedScanOverride];
    const activeScanLocalized = translateScanMeta(activeScan.key, voiceLang);
    const activeSrc = customImageUrl || activeScan.imageUrl;

    useImperativeHandle(ref, () => ({
      captureFrame: () => {
        const canvas = canvasRef.current;
        if (!canvas) return null;
        try {
          return canvas.toDataURL('image/png');
        } catch {
          return null;
        }
      },
      setFrozenState: (nextFrozen: boolean) => {
        setFrozen(nextFrozen);
      },
    }));

    useEffect(() => {
      setSelectedScanOverride('auto');
      setCustomImageUrl(null);
      setCustomImageName('');
      setCaliperPoints([]);
      setFrozen(false);
    }, [patient.id]);

    useEffect(() => {
      let cancelled = false;
      setUrlNotice('');

      const loadImg = (useCors: boolean) => {
        const img = new Image();
        if (useCors) img.crossOrigin = 'anonymous';
        img.onload = () => {
          if (!cancelled) {
            loadedImageRef.current = img;
            setImageReadyTick((t) => t + 1);
          }
        };
        img.onerror = () => {
          if (cancelled) return;
          if (useCors && customImageUrl && /^https?:\/\//i.test(activeSrc)) {
            loadImg(false);
            return;
          }
          loadedImageRef.current = null;
          if (customImageUrl) {
            setUrlNotice(
              voiceLang === 'as-IN'
                ? 'ছবিখন লোড নহ’ল। আন এটা লিংক চেষ্টা কৰক বা ফটো আপলোড কৰক।'
                : voiceLang === 'hi-IN'
                  ? 'तस्वीर लोड नहीं हुई। दूसरा लिंक आज़माएं या फ़ोटो अपलोड करें।'
                  : 'Could not load that image URL. Try another direct scan link or upload a photo.'
            );
          }
          setImageReadyTick((t) => t + 1);
        };
        img.src = activeSrc;
      };

      loadImg(true);

      return () => {
        cancelled = true;
      };
    }, [activeSrc, customImageUrl, voiceLang]);

    const computeCaliperMm = (pts: CaliperPoint[]): number | null => {
      if (pts.length < 2) return null;
      const dx = pts[1].x - pts[0].x;
      const dy = pts[1].y - pts[0].y;
      const distPx = Math.hypot(dx, dy);
      const mmPerPx = (depthCm * 10) / 280;
      return Math.round(distPx * mmPerPx * 10) / 10;
    };

    const caliperMm = computeCaliperMm(caliperPoints);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let animId = 0;
      let tick = 0;

      const presText = translatePresentation(patient.presentation, voiceLang);
      const placText = translatePlacenta(patient.placenta, voiceLang);
      const fluidText = translateFluid(patient.fluid, voiceLang);

      const draw = () => {
        const w = canvas.width;
        const h = canvas.height;
        const bModeH = h - 62;

        if (!frozen) {
          tick += isScanning ? 0.055 : 0.024;
        }

        ctx.fillStyle = '#05080d';
        ctx.fillRect(0, 0, w, h);

        const img = loadedImageRef.current;
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, w, bModeH);
        ctx.clip();

        if (img && img.complete && img.naturalWidth > 0) {
          const zoomFactor = depthCm === 12 ? 1.16 : depthCm === 18 ? 0.92 : 1.02;
          const subtleBreath = frozen ? 0 : Math.sin(tick * 1.1) * 1.4;
          const imgAspect = img.naturalWidth / img.naturalHeight;
          const targetH = bModeH * zoomFactor;
          const targetW = targetH * imgAspect;
          const drawX = (w - targetW) / 2;
          const drawY = (bModeH - targetH) / 2 + 4 + subtleBreath;

          const contrastVal = Math.round(92 + (gain - 65) * 0.45);
          ctx.filter = `brightness(${gain}%) contrast(${contrastVal}%)`;
          ctx.drawImage(img, drawX, drawY, targetW, targetH);
          ctx.filter = 'none';
        }

        if (!frozen) {
          const speckleCount = isScanning ? 180 : 65;
          const seed = patient.id * 19 + Math.floor(tick * 12);
          for (let i = 0; i < speckleCount; i++) {
            const rx = (((Math.sin(i * 12.9898 + seed) * 43758.5453) % 1) + 1) % 1;
            const ry = (((Math.sin(i * 78.233 + seed * 1.7) * 19341.23) % 1) + 1) % 1;
            const x = 60 + rx * (w - 120);
            const y = 26 + ry * (bModeH - 42);
            ctx.fillStyle = `rgba(210, 232, 235, ${isScanning ? 0.1 : 0.045})`;
            ctx.fillRect(x, y, 1.8, 1.8);
          }
        }

        const cx = w / 2;
        const cy = 6;
        const maxR = bModeH - 6;
        const startAngle = Math.PI * 0.22;
        const endAngle = Math.PI * 0.78;

        if (isScanning && !frozen) {
          const sweepRatio = (Math.sin(tick * 2.1) + 1) / 2;
          const sweepAngle = startAngle + sweepRatio * (endAngle - startAngle);

          ctx.strokeStyle = 'rgba(94, 234, 212, 0.92)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(sweepAngle) * maxR, cy + Math.sin(sweepAngle) * maxR);
          ctx.stroke();

          ctx.fillStyle = 'rgba(45, 212, 191, 0.14)';
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.arc(cx, cy, maxR, Math.max(startAngle, sweepAngle - 0.11), sweepAngle);
          ctx.closePath();
          ctx.fill();
        }

        // Gentle center target guide brackets
        ctx.strokeStyle = 'rgba(94, 234, 212, 0.28)';
        ctx.lineWidth = 1.2;
        const gx = w / 2;
        const gy = bModeH / 2 + 6;
        const boxW = 140;
        const boxH = 104;
        const corner = 14;
        ctx.beginPath();
        ctx.moveTo(gx - boxW / 2, gy - boxH / 2 + corner);
        ctx.lineTo(gx - boxW / 2, gy - boxH / 2);
        ctx.lineTo(gx - boxW / 2 + corner, gy - boxH / 2);
        ctx.moveTo(gx + boxW / 2 - corner, gy - boxH / 2);
        ctx.lineTo(gx + boxW / 2, gy - boxH / 2);
        ctx.lineTo(gx + boxW / 2, gy - boxH / 2 + corner);
        ctx.moveTo(gx - boxW / 2, gy + boxH / 2 - corner);
        ctx.lineTo(gx - boxW / 2, gy + boxH / 2);
        ctx.lineTo(gx - boxW / 2 + corner, gy + boxH / 2);
        ctx.moveTo(gx + boxW / 2 - corner, gy + boxH / 2);
        ctx.lineTo(gx + boxW / 2, gy + boxH / 2);
        ctx.lineTo(gx + boxW / 2, gy + boxH / 2 - corner);
        ctx.stroke();

        // Depth Scale ruler
        ctx.strokeStyle = 'rgba(148, 224, 214, 0.55)';
        ctx.fillStyle = 'rgba(148, 224, 214, 0.78)';
        ctx.font = '10px monospace';
        ctx.textAlign = 'right';
        const cmMarks = 6;
        for (let i = 1; i <= cmMarks; i++) {
          const yPos = 24 + (i / cmMarks) * (bModeH - 36);
          const cmVal = Math.round((i / cmMarks) * depthCm);
          ctx.beginPath();
          ctx.moveTo(w - 12, yPos);
          ctx.lineTo(w - 4, yPos);
          ctx.stroke();
          ctx.fillText(`${cmVal}`, w - 16, yPos + 3);
        }
        ctx.textAlign = 'left';

        // Interactive Caliper Biometry Crosshairs
        if (caliperPoints.length > 0) {
          ctx.strokeStyle = '#38f2d8';
          ctx.fillStyle = '#38f2d8';
          ctx.lineWidth = 1.6;

          caliperPoints.forEach((pt, idx) => {
            ctx.beginPath();
            ctx.moveTo(pt.x - 7, pt.y);
            ctx.lineTo(pt.x + 7, pt.y);
            ctx.moveTo(pt.x, pt.y - 7);
            ctx.lineTo(pt.x, pt.y + 7);
            ctx.stroke();
            ctx.font = 'bold 10px monospace';
            ctx.fillText(idx === 0 ? '1' : '2', pt.x + 8, pt.y - 6);
          });

          if (caliperPoints.length === 2) {
            ctx.save();
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(caliperPoints[0].x, caliperPoints[0].y);
            ctx.lineTo(caliperPoints[1].x, caliperPoints[1].y);
            ctx.stroke();
            ctx.restore();

            if (caliperMm !== null) {
              const mx = (caliperPoints[0].x + caliperPoints[1].x) / 2;
              const my = (caliperPoints[0].y + caliperPoints[1].y) / 2 - 10;
              const tag = `${c.caliperDonePrefix} ${caliperMm.toFixed(1)}`;
              ctx.fillStyle = 'rgba(5, 8, 13, 0.84)';
              ctx.fillRect(mx - 54, my - 12, 108, 18);
              ctx.fillStyle = '#fde68a';
              ctx.font = 'bold 11px sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(tag, mx, my + 1);
              ctx.textAlign = 'left';
            }
          }
        }

        // Top Left / Right HUD Annotations (localized strictly in active language)
        ctx.fillStyle = 'rgba(5, 8, 13, 0.68)';
        ctx.fillRect(8, 8, 198, 52);
        ctx.fillRect(w - 216, 8, 208, 52);

        ctx.fillStyle = '#5eead4';
        ctx.font = 'bold 10.5px sans-serif';
        ctx.fillText(`${c.hudMother}: ${patient.name.slice(0, 15)}`, 14, 22);
        ctx.fillText(`${c.hudWeeks}: ${patient.weeks} ${strings.weeksShort}`, 14, 37);
        ctx.fillText(`${c.hudHeart}: ${patient.heart} · ${gain}%`, 14, 52);

        ctx.textAlign = 'right';
        ctx.fillText(`${c.hudProbe} · ${depthCm}`, w - 14, 22);
        ctx.fillText(`${presText.slice(0, 14)} · ${placText.slice(0, 10)}`, w - 14, 37);
        ctx.fillStyle = frozen ? '#fde68a' : isScanning ? '#5eead4' : '#a7f3d0';
        ctx.fillText(
          frozen
            ? c.hudFrozen
            : isScanning
              ? `${c.hudSweep} ${Math.round(progress)}%`
              : `${c.hudLive} · ${activeScanLocalized.shortLabel}`,
          w - 14,
          52
        );
        ctx.textAlign = 'left';

        ctx.restore();

        // Bottom Live M-Mode Fetal Cardiac Trace Strip
        ctx.fillStyle = '#071019';
        ctx.fillRect(0, bModeH, w, h - bModeH);
        ctx.strokeStyle = 'rgba(94, 234, 212, 0.25)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, bModeH);
        ctx.lineTo(w, bModeH);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(94, 234, 212, 0.1)';
        ctx.beginPath();
        ctx.moveTo(0, bModeH + 31);
        ctx.lineTo(w, bModeH + 31);
        ctx.stroke();

        const bpm = Math.max(70, Math.min(200, patient.heart || 140));
        const cyclesAcross = (bpm / 60) * 3.2;
        ctx.strokeStyle = frozen ? '#fde68a' : '#2dd4bf';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let x = 0; x < w; x += 2) {
          const phase = (x / w) * cyclesAcross * Math.PI * 2 - tick * 3.5;
          const beat = Math.pow(Math.max(0, Math.sin(phase)), 10);
          const secondary = Math.sin(phase * 2.0 + 0.6) * 0.18;
          const y = bModeH + 40 - beat * 26 - secondary * 6;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        ctx.fillStyle = '#94a3b8';
        ctx.font = 'bold 10px sans-serif';
        ctx.fillText(
          `${c.hudWave} · ${patient.heart} · ${c.hudFluid}: ${fluidText}`,
          12,
          bModeH + 15
        );
        ctx.textAlign = 'right';
        ctx.fillStyle = '#5eead4';
        ctx.fillText(
          customImageName
            ? `${c.uploadedPhoto}: ${customImageName.slice(0, 14)}`
            : `${c.hudStage}: ${activeScanLocalized.periodRange}`,
          w - 12,
          bModeH + 15
        );
        ctx.textAlign = 'left';

        if (!frozen) {
          animId = requestAnimationFrame(draw);
        }
      };

      draw();

      return () => {
        if (animId) cancelAnimationFrame(animId);
      };
    }, [
      patient,
      isScanning,
      progress,
      gain,
      depthCm,
      frozen,
      caliperPoints,
      caliperMm,
      activeScan,
      activeScanLocalized,
      customImageName,
      imageReadyTick,
      voiceLang,
      c,
      strings.weeksShort,
    ]);

    const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!caliperMode || !canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      const scaleX = canvasRef.current.width / rect.width;
      const scaleY = canvasRef.current.height / rect.height;
      const x = (e.clientX - rect.left) * scaleX;
      const y = (e.clientY - rect.top) * scaleY;
      const bModeH = canvasRef.current.height - 62;
      if (y > bModeH) return;

      setCaliperPoints((prev) => (prev.length >= 2 ? [{ x, y }] : [...prev, { x, y }]));
    };

    const handleUploadCustomScan = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setCustomImageUrl(reader.result);
          setCustomImageName(file.name);
          setCaliperPoints([]);
        }
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    };

    const handleApplyImageUrl = (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = urlDraft.trim();
      if (!trimmed) return;
      if (!/^https?:\/\//i.test(trimmed)) {
        setUrlNotice(
          voiceLang === 'as-IN'
            ? 'বৈধ লিংক দিয়ক।'
            : voiceLang === 'hi-IN'
              ? 'सही तस्वीर लिंक दर्ज करें।'
              : 'Please enter a valid http:// or https:// direct image URL.'
        );
        return;
      }
      setUrlNotice('');
      setCustomImageUrl(trimmed);
      setCustomImageName(c.uploadedPhoto);
      setCaliperPoints([]);
      setShowUrlInput(false);
    };

    const handleCaptureSnapshot = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      try {
        const url = canvas.toDataURL('image/png');
        const label = `${patient.name} · ${patient.weeks} ${strings.weeksShort} · ${activeScanLocalized.shortLabel}`;
        setLastSnapshot({ url, label });
        onManualCapture?.(url, label);
      } catch {
        setUrlNotice(
          voiceLang === 'as-IN'
            ? 'এই লিংকৰ ছবি ডাউনলোড কৰিব নোৱাৰি। ফটো আপলোড কৰক।'
            : voiceLang === 'hi-IN'
              ? 'इस लिंक की तस्वीर सेव नहीं हो सकी। कृपया फ़ोटो अपलोड करें।'
              : 'Snapshot export is blocked for cross-origin URLs. Upload a photo or use the scan library.'
        );
      }
    };

    return (
      <div className="bg-[#0b121c] rounded-2xl p-3.5 text-[#ccfbf1] border border-[#1e2d3d] space-y-3">
        <div className="relative rounded-xl overflow-hidden border border-[#1d3444] bg-black">
          <canvas
            ref={canvasRef}
            width={600}
            height={356}
            onClick={handleCanvasClick}
            className={`w-full h-auto block ${caliperMode ? 'cursor-crosshair' : 'cursor-default'}`}
          />
          {overlay}
          {caliperMode && (
            <div className="absolute bottom-[68px] left-1/2 -translate-x-1/2 bg-[#0b121c]/90 border border-[#2dd4bf]/60 text-[#fde68a] text-[11px] px-3 py-1 rounded-md pointer-events-none">
              {caliperPoints.length === 0
                ? c.caliperStep1
                : caliperPoints.length === 1
                  ? c.caliperStep2
                  : `${c.caliperDonePrefix} ${caliperMm?.toFixed(1)}`}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFrozen((f) => !f)}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-semibold cursor-pointer transition whitespace-nowrap ${
                frozen
                  ? 'bg-[#b6842c] text-[#0b121c]'
                  : 'bg-[#152230] text-[#e2e8f0] hover:bg-[#1e3144]'
              }`}
            >
              {frozen ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              {frozen ? c.resumeLive : c.freezeFrame}
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-semibold bg-[#152230] hover:bg-[#1e3144] text-[#e2e8f0] cursor-pointer transition whitespace-nowrap"
            >
              <Upload className="w-4 h-4 text-[#e7c582]" />
              {c.uploadPhoto}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleUploadCustomScan}
              className="hidden"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowFineTune((prev) => !prev)}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[12px] font-medium text-[#94a3b8] hover:text-white bg-[#101b27] border border-[#1e3144] cursor-pointer transition whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#5eead4]" />
            {showFineTune ? c.hideTools : c.moreTools}
            {showFineTune ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {showFineTune && (
          <div className="space-y-3 pt-2.5 border-t border-[#1e2d3d]">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#94a3b8]">
                <span>
                  {c.scanView}{' '}
                  <strong className="text-[#5eead4]">
                    {customImageUrl
                      ? `${c.uploadedPhoto} (${customImageName})`
                      : `${activeScanLocalized.label}${selectedScanOverride === 'auto' ? ` (${c.autoTag})` : ''}`}
                  </strong>
                </span>
                {customImageUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomImageUrl(null);
                      setCustomImageName('');
                    }}
                    className="inline-flex items-center gap-1 text-[#fde68a] hover:underline cursor-pointer"
                  >
                    <X className="w-3 h-3" /> {c.backToAuto}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedScanOverride('auto');
                    setCustomImageUrl(null);
                    setCustomImageName('');
                  }}
                  className={`rounded-lg p-1.5 text-left border cursor-pointer transition flex flex-col justify-between ${
                    selectedScanOverride === 'auto' && !customImageUrl
                      ? 'bg-[#0f6b63] border-[#2dd4bf] text-white'
                      : 'bg-[#111c29] border-[#1e3144] text-[#cbd5e1] hover:border-[#2dd4bf]/60'
                  }`}
                >
                  <div className="h-9 rounded overflow-hidden bg-black mb-1">
                    <img
                      src={autoScan.imageUrl}
                      alt={activeScanLocalized.shortLabel}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover opacity-90"
                    />
                  </div>
                  <div className="text-[10px] font-semibold leading-tight truncate">
                    {c.autoTag} ({patient.weeks})
                  </div>
                </button>

                {ULTRASOUND_SCAN_LIST.map((scan) => {
                  const isPicked = selectedScanOverride === scan.key && !customImageUrl;
                  const metaLoc = translateScanMeta(scan.key, voiceLang);
                  return (
                    <button
                      key={scan.key}
                      type="button"
                      onClick={() => {
                        setSelectedScanOverride(scan.key);
                        setCustomImageUrl(null);
                        setCustomImageName('');
                      }}
                      className={`rounded-lg p-1.5 text-left border cursor-pointer transition flex flex-col justify-between ${
                        isPicked
                          ? 'bg-[#b6842c] border-[#fde68a] text-[#0b121c]'
                          : 'bg-[#111c29] border-[#1e3144] text-[#cbd5e1] hover:border-[#e7c582]/60'
                      }`}
                    >
                      <div className="h-9 rounded overflow-hidden bg-black mb-1">
                        <img
                          src={scan.imageUrl}
                          alt={metaLoc.label}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="text-[10px] font-semibold leading-tight truncate">
                        {metaLoc.shortLabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 text-[12px]">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setCaliperMode((m) => !m);
                    if (caliperMode) setCaliperPoints([]);
                  }}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold cursor-pointer transition ${
                    caliperMode
                      ? 'bg-[#2dd4bf] text-[#0b121c]'
                      : 'bg-[#152230] text-[#e2e8f0] hover:bg-[#1e3144]'
                  }`}
                >
                  <Ruler className="w-3.5 h-3.5" />
                  {caliperMode ? c.measureOn : c.measure}
                </button>

                <button
                  type="button"
                  onClick={handleCaptureSnapshot}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold bg-[#152230] hover:bg-[#1e3144] text-[#e2e8f0] cursor-pointer transition"
                >
                  <Camera className="w-3.5 h-3.5 text-[#5eead4]" />
                  {c.savePng}
                </button>

                <button
                  type="button"
                  onClick={() => setShowUrlInput((s) => !s)}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold cursor-pointer transition ${
                    showUrlInput
                      ? 'bg-[#0f6b63] text-white'
                      : 'bg-[#152230] hover:bg-[#1e3144] text-[#e2e8f0]'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5 text-[#5eead4]" />
                  {c.imageUrl}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-[#94a3b8]">{c.brightness}</span>
                  <input
                    type="range"
                    aria-label={c.brightness}
                    min={65}
                    max={145}
                    value={gain}
                    onChange={(e) => setGain(Number(e.target.value))}
                    className="w-20 accent-[#2dd4bf]"
                  />
                </div>

                <div className="flex items-center gap-1">
                  {DEPTH_OPTIONS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDepthCm(d)}
                      className={`px-2 py-1 rounded text-[11px] font-mono font-semibold cursor-pointer ${
                        depthCm === d
                          ? 'bg-[#2dd4bf] text-[#0b121c]'
                          : 'bg-[#152230] text-[#94a3b8] hover:text-white'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {showUrlInput && (
              <form
                onSubmit={handleApplyImageUrl}
                className="flex flex-wrap items-center gap-2 bg-[#0f1a26] border border-[#1e3144] rounded-xl p-2.5"
              >
                <input
                  type="url"
                  value={urlDraft}
                  onChange={(e) => setUrlDraft(e.target.value)}
                  placeholder={c.urlPlaceholder}
                  className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg bg-[#05080d] border border-[#243b52] text-[12px] text-[#e2e8f0] placeholder:text-[#64748b]"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-lg bg-[#0f6b63] hover:bg-[#0c564f] text-white text-[12px] font-semibold cursor-pointer"
                >
                  {c.loadScan}
                </button>
              </form>
            )}
          </div>
        )}

        {urlNotice && (
          <div className="text-[11px] text-[#fde68a] bg-[#2a2210] border border-[#b6842c]/50 rounded-lg px-3 py-1.5">
            {urlNotice}
          </div>
        )}

        {lastSnapshot && (
          <div className="bg-[#0f1a26] border border-[#1e3144] rounded-xl p-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={lastSnapshot.url}
                alt={c.savedScanTitle}
                referrerPolicy="no-referrer"
                className="w-16 h-11 object-cover rounded border border-[#2dd4bf]/40 shrink-0"
              />
              <div className="truncate">
                <div className="text-[11px] font-semibold text-[#5eead4]">{c.savedScanTitle}</div>
                <div className="text-[11px] text-[#cbd5e1] truncate">{lastSnapshot.label}</div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href={lastSnapshot.url}
                download={`aaiscan-usg-${patient.name.toLowerCase().replace(/\s+/g, '-')}-${patient.weeks}w.png`}
                className="text-[11px] font-semibold bg-[#0f6b63] hover:bg-[#0c564f] text-white px-2.5 py-1.5 rounded-lg no-underline"
              >
                {c.downloadPng}
              </a>
              <button
                type="button"
                onClick={() => setLastSnapshot(null)}
                aria-label={c.hideTools}
                className="text-[#94a3b8] hover:text-white p-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }
);

UltrasoundCanvas.displayName = 'UltrasoundCanvas';
