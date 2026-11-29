import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { ProbeIssueCode, VoiceLangCode } from '../types';

export type TrimesterId = 1 | 2 | 3;
export type ProbePlane = 'sagittal' | 'transverse';

export function getTrimesterFromWeeks(weeks: number): TrimesterId {
  if (weeks <= 13) return 1;
  if (weeks <= 27) return 2;
  return 3;
}

export function getTargetAngleForTrimester(trimester: TrimesterId): number {
  if (trimester === 1) return 70;
  if (trimester === 2) return 90;
  return 85;
}

interface OverlayLocaleStrings {
  headDir: string;
  rightMark: string;
  leftMark: string;
  pelvisSide: string;
  headSide: string;
  placementPrefix: Record<TrimesterId, string>;
  angleTitle: (deg: number, depthCm: number) => string;
  notchHeadFooter: string;
  notchRightFooter: string;
  reticleHead: string;
  reticleRight: string;
  sideFooter: Record<TrimesterId, string>;
}

const OVERLAY_LOCALE: Record<VoiceLangCode, OverlayLocaleStrings> = {
  'as-IN': {
    headDir: '↑ মূৰ',
    rightMark: 'সোঁ',
    leftMark: 'বাঁও',
    pelvisSide: '← তলপেট',
    headSide: 'মূৰ →',
    placementPrefix: {
      1: '১ম ত্ৰৈমাসিক · স্থান',
      2: '২য় ত্ৰৈমাসিক · স্থান',
      3: '৩য় ত্ৰৈমাসিক · স্থান',
    },
    angleTitle: (deg, depth) => `কোণ ${deg}° · গভীৰতা ${depth} চেমি`,
    notchHeadFooter: 'ৰঙা চিন ↑ মূৰৰ ফালে',
    notchRightFooter: 'ৰঙা চিন → সোঁফালে',
    reticleHead: 'চিন ↑ মূৰ',
    reticleRight: 'চিন → সোঁ',
    sideFooter: {
      1: '২০° তললৈ হেলাওক',
      2: '৯০° পোনকৈ ধৰক',
      3: '৮৫°–৯০° স্থিৰ ৰাখক',
    },
  },
  'hi-IN': {
    headDir: '↑ सिर',
    rightMark: 'दाएँ',
    leftMark: 'बाएँ',
    pelvisSide: '← निचला पेट',
    headSide: 'सिर →',
    placementPrefix: {
      1: 'पहली तिमाही · स्थान',
      2: 'दूसरी तिमाही · स्थान',
      3: 'तीसरी तिमाही · स्थान',
    },
    angleTitle: (deg, depth) => `कोण ${deg}° · गहराई ${depth} सेमी`,
    notchHeadFooter: 'लाल निशान ↑ सिर की ओर',
    notchRightFooter: 'लाल निशान → दाईं ओर',
    reticleHead: 'निशान ↑ सिर',
    reticleRight: 'निशान → दाएँ',
    sideFooter: {
      1: '20° नीचे झुकाएं',
      2: 'सीधा 90° रखें',
      3: '85°–90° स्थिर रखें',
    },
  },
  'en-IN': {
    headDir: '↑ HEAD',
    rightMark: 'R',
    leftMark: 'L',
    pelvisSide: '← Pelvis',
    headSide: 'Head →',
    placementPrefix: {
      1: 'T1 (≤13w) · PLACEMENT',
      2: 'T2 (14–27w) · PLACEMENT',
      3: 'T3 (28–42w) · PLACEMENT',
    },
    angleTitle: (deg, depth) => `ANGLE ${deg}° · DEPTH ${depth} cm`,
    notchHeadFooter: 'Notch ↑ Mother Head',
    notchRightFooter: 'Notch → Mother Right (R)',
    reticleHead: 'NOTCH ↑ HEAD',
    reticleRight: 'NOTCH → R',
    sideFooter: {
      1: 'Tilt 20° ↓ pelvis · Full bladder',
      2: 'Hold 90° straight · Mid-belly fan',
      3: 'Hold 85°–90° steady · 3-zone sweep',
    },
  },
};

interface TrimesterSpec {
  id: TrimesterId;
  angleDeg: number;
  probeTiltDeg: number;
  depthCm: number;
  uterusCenterY: number;
  uterusRx: number;
  uterusRy: number;
  probeMapX: number;
  probeMapY: number;
  sweepPath: [number, number][];
  skinCurve: [number, number][];
  contactX: number;
  contactY: number;
  fetusTarget: { x: number; y: number; rx: number; ry: number };
  beamInnerR: number;
  beamOuterR: number;
  beamHalfSpreadRad: number;
  guidanceLine: Record<VoiceLangCode, { sagittal: string; transverse: string }>;
}

const TRIMESTER_SPECS: Record<TrimesterId, TrimesterSpec> = {
  1: {
    id: 1,
    angleDeg: 70,
    probeTiltDeg: 20,
    depthCm: 12,
    uterusCenterY: 193,
    uterusRx: 18,
    uterusRy: 12,
    probeMapX: 93,
    probeMapY: 196,
    sweepPath: [
      [75, 196],
      [93, 192],
      [111, 196],
    ],
    skinCurve: [
      [438, 158],
      [468, 154],
      [507, 152],
      [548, 154],
      [576, 156],
    ],
    contactX: 500,
    contactY: 152,
    fetusTarget: { x: 482, y: 196, rx: 11, ry: 8 },
    beamInnerR: 8,
    beamOuterR: 60,
    beamHalfSpreadRad: 0.34,
    guidanceLine: {
      'as-IN': {
        sagittal: '১ম ত্ৰৈমাসিক (≤১৩ সপ্তাহ): তলপেটত ৰাখি ২০° তললৈ হেলাওক · ৰঙা চিন মূৰৰ ফালে (↑)',
        transverse: '১ম ত্ৰৈমাসিক (≤১৩ সপ্তাহ): তলপেটত পথালিকৈ ২০° তললৈ হেলাওক · ৰঙা চিন সোঁফালে (→)',
      },
      'hi-IN': {
        sagittal: 'पहली तिमाही (≤13 सप्ताह): निचले पेट पर रखकर 20° नीचे झुकाएं · लाल निशान सिर की ओर (↑)',
        transverse: 'पहली तिमाही (≤13 सप्ताह): निचले पेट पर आड़ा रखकर 20° नीचे झुकाएं · लाल निशान दाईं ओर (→)',
      },
      'en-IN': {
        sagittal: '1st Trimester (≤13w): Place low above pubic bone · Tilt 20° into pelvis · Notch ↑ Head',
        transverse: '1st Trimester (≤13w): Place transversely above pubic bone · Tilt 20° down · Notch → Right',
      },
    },
  },
  2: {
    id: 2,
    angleDeg: 90,
    probeTiltDeg: 0,
    depthCm: 15,
    uterusCenterY: 168,
    uterusRx: 29,
    uterusRy: 24,
    probeMapX: 93,
    probeMapY: 168,
    sweepPath: [
      [68, 184],
      [93, 174],
      [118, 166],
      [93, 154],
    ],
    skinCurve: [
      [438, 162],
      [468, 149],
      [507, 144],
      [548, 149],
      [576, 160],
    ],
    contactX: 507,
    contactY: 144,
    fetusTarget: { x: 507, y: 192, rx: 17, ry: 12 },
    beamInnerR: 8,
    beamOuterR: 66,
    beamHalfSpreadRad: 0.42,
    guidanceLine: {
      'as-IN': {
        sagittal: '২য় ত্ৰৈমাসিক (১৪–২৭ সপ্তাহ): নাভিৰ ওচৰত পোন ৯০° ৰাখক · ৰঙা চিন মূৰৰ ফালে (↑)',
        transverse: '২য় ত্ৰৈমাসিক (১৪–২৭ সপ্তাহ): নাভিৰ ওচৰত পথালিকৈ ৯০° ৰাখক · ৰঙা চিন সোঁফালে (→)',
      },
      'hi-IN': {
        sagittal: 'दूसरी तिमाही (14–27 सप्ताह): नाभि के पास सीधा 90° रखें · लाल निशान सिर की ओर (↑)',
        transverse: 'दूसरी तिमाही (14–27 सप्ताह): नाभि के पास आड़ा 90° रखें · लाल निशान दाईं ओर (→)',
      },
      'en-IN': {
        sagittal: '2nd Trimester (14–27w): Hold 90° perpendicular near navel · Fan slowly · Notch ↑ Head',
        transverse: '2nd Trimester (14–27w): Hold 90° across mid-belly for head/spine · Notch → Mother Right',
      },
    },
  },
  3: {
    id: 3,
    angleDeg: 85,
    probeTiltDeg: 5,
    depthCm: 18,
    uterusCenterY: 154,
    uterusRx: 38,
    uterusRy: 40,
    probeMapX: 93,
    probeMapY: 152,
    sweepPath: [
      [70, 190],
      [116, 184],
      [116, 156],
      [70, 152],
      [93, 124],
    ],
    skinCurve: [
      [438, 166],
      [468, 144],
      [507, 134],
      [548, 144],
      [576, 164],
    ],
    contactX: 507,
    contactY: 134,
    fetusTarget: { x: 504, y: 188, rx: 22, ry: 16 },
    beamInnerR: 8,
    beamOuterR: 72,
    beamHalfSpreadRad: 0.48,
    guidanceLine: {
      'as-IN': {
        sagittal: '৩য় ত্ৰৈমাসিক (২৮–৪২ সপ্তাহ): ৩ অংশত লাহে লাহে ঘূৰাওক (৮৫°–৯০°) · ৰঙা চিন মূৰৰ ফালে (↑)',
        transverse: '৩য় ত্ৰৈমাসিক (২৮–৪২ সপ্তাহ): তলপেটৰ পৰা ওপৰলৈ পথালিকৈ চাওক · ৰঙা চিন সোঁফালে (→)',
      },
      'hi-IN': {
        sagittal: 'तीसरी तिमाही (28–42 सप्ताह): नीचे से ऊपर 3 हिस्सों में धीरे सरकाएं (85°–90°) · निशान सिर की ओर (↑)',
        transverse: 'तीसरी तिमाही (28–42 सप्ताह): सिर और पानी देखने को आड़ा 90° रखें · लाल निशान दाईं ओर (→)',
      },
      'en-IN': {
        sagittal: '3rd Trimester (28–42w): 3-zone sweep (pelvis → navel → fundus) at 85°–90° · Notch ↑ Head',
        transverse: '3rd Trimester (28–42w): Cross-section at 90° for head, fluid & placenta · Notch → Right',
      },
    },
  },
};

interface ProbeOrientationOverlayProps {
  trimester: TrimesterId;
  plane: ProbePlane;
  voiceLang: VoiceLangCode;
  isScanning?: boolean;
  probeIssue?: ProbeIssueCode;
}

export const ProbeOrientationOverlay: React.FC<ProbeOrientationOverlayProps> = ({
  trimester,
  plane,
  voiceLang,
  isScanning = false,
  probeIssue = 'aligned',
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const initializedRef = useRef<boolean>(false);

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const spec = TRIMESTER_SPECS[trimester];
    const loc = OVERLAY_LOCALE[voiceLang] || OVERLAY_LOCALE['en-IN'];
    const isTransverse = plane === 'transverse';
    const isMisaligned = probeIssue !== 'aligned';
    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = initializedRef.current && !reduceMotion ? 320 : 0;

    const svg = d3.select(svgEl);

    if (!initializedRef.current) {
      svg.selectAll('*').remove();

      const defs = svg.append('defs');
      const beamGrad = defs
        .append('linearGradient')
        .attr('id', 'd3BeamGrad')
        .attr('x1', '0%')
        .attr('y1', '0%')
        .attr('x2', '0%')
        .attr('y2', '100%');
      beamGrad.append('stop').attr('offset', '0%').attr('stop-color', '#2dd4bf').attr('stop-opacity', 0.42);
      beamGrad.append('stop').attr('offset', '100%').attr('stop-color', '#2dd4bf').attr('stop-opacity', 0.06);

      // 1. LEFT PANEL: Top-Down Abdomen Placement & Notch Orientation
      const leftPanel = svg.append('g').attr('class', 'd3-left-panel');
      leftPanel
        .append('rect')
        .attr('class', 'left-panel-box')
        .attr('x', 10)
        .attr('y', 68)
        .attr('width', 164)
        .attr('height', 176)
        .attr('rx', 10)
        .attr('fill', 'rgba(5, 11, 18, 0.78)')
        .attr('stroke', 'rgba(94, 234, 212, 0.34)')
        .attr('stroke-width', 1);

      leftPanel
        .append('text')
        .attr('class', 'left-title')
        .attr('x', 92)
        .attr('y', 84)
        .attr('text-anchor', 'middle')
        .attr('fill', '#5eead4')
        .attr('font-size', 9.2)
        .attr('font-weight', 700)
        .attr('font-family', 'Plus Jakarta Sans, Noto Sans Bengali, Noto Sans Devanagari, sans-serif');

      leftPanel
        .append('text')
        .attr('class', 'dir-head')
        .attr('x', 92)
        .attr('y', 99)
        .attr('text-anchor', 'middle')
        .attr('fill', '#94a3b8')
        .attr('font-size', 8.2)
        .attr('font-weight', 600);

      leftPanel
        .append('text')
        .attr('class', 'dir-right')
        .attr('x', 26)
        .attr('y', 162)
        .attr('text-anchor', 'middle')
        .attr('fill', '#94a3b8')
        .attr('font-size', 8.2)
        .attr('font-weight', 700);

      leftPanel
        .append('text')
        .attr('class', 'dir-left')
        .attr('x', 158)
        .attr('y', 162)
        .attr('text-anchor', 'middle')
        .attr('fill', '#64748b')
        .attr('font-size', 8.2)
        .attr('font-weight', 600);

      leftPanel
        .append('ellipse')
        .attr('cx', 92)
        .attr('cy', 158)
        .attr('rx', 47)
        .attr('ry', 53)
        .attr('fill', 'rgba(15, 107, 99, 0.16)')
        .attr('stroke', 'rgba(94, 234, 212, 0.45)')
        .attr('stroke-width', 1.4);

      const pubicArc = d3
        .arc<unknown>()
        .innerRadius(22)
        .outerRadius(24)
        .startAngle(Math.PI * 0.72)
        .endAngle(Math.PI * 1.28);
      leftPanel
        .append('path')
        .attr('transform', 'translate(92, 187)')
        .attr('d', pubicArc({}) || '')
        .attr('fill', 'rgba(231, 197, 130, 0.55)');

      const navel = leftPanel.append('g').attr('stroke', 'rgba(148, 163, 184, 0.55)').attr('stroke-width', 1);
      navel.append('line').attr('x1', 89).attr('y1', 152).attr('x2', 95).attr('y2', 152);
      navel.append('line').attr('x1', 92).attr('y1', 149).attr('x2', 92).attr('y2', 155);

      leftPanel
        .append('ellipse')
        .attr('class', 'uterus-zone')
        .attr('cx', 92)
        .attr('fill', 'rgba(45, 212, 191, 0.2)')
        .attr('stroke', '#2dd4bf')
        .attr('stroke-width', 1.4)
        .attr('stroke-dasharray', '3 2');

      leftPanel
        .append('path')
        .attr('class', 'sweep-path')
        .attr('fill', 'none')
        .attr('stroke', '#e7c582')
        .attr('stroke-width', 2)
        .attr('stroke-linecap', 'round')
        .attr('stroke-dasharray', '4 3');

      const probeFoot = leftPanel.append('g').attr('class', 'probe-footprint');
      probeFoot
        .append('rect')
        .attr('x', -9)
        .attr('y', -18)
        .attr('width', 18)
        .attr('height', 36)
        .attr('rx', 7)
        .attr('fill', 'rgba(45, 212, 191, 0.22)');
      probeFoot
        .append('rect')
        .attr('x', -5.5)
        .attr('y', -14)
        .attr('width', 11)
        .attr('height', 28)
        .attr('rx', 5)
        .attr('fill', '#172a28')
        .attr('stroke', '#5eead4')
        .attr('stroke-width', 1.6);
      probeFoot
        .append('circle')
        .attr('cx', 0)
        .attr('cy', -11)
        .attr('r', 3.6)
        .attr('fill', '#f43f5e')
        .attr('stroke', '#ffffff')
        .attr('stroke-width', 1.2);
      const triPath = d3.symbol().type(d3.symbolTriangle).size(26)();
      probeFoot
        .append('path')
        .attr('d', triPath || '')
        .attr('transform', 'translate(0, -22)')
        .attr('fill', '#f43f5e');

      leftPanel
        .append('text')
        .attr('class', 'left-footer')
        .attr('x', 92)
        .attr('y', 233)
        .attr('text-anchor', 'middle')
        .attr('fill', '#fde68a')
        .attr('font-size', 8.8)
        .attr('font-weight', 600);

      // 2. RIGHT PANEL: Side-Profile Probe Tilt Angle & Acoustic Beam
      const rightPanel = svg.append('g').attr('class', 'd3-right-panel');
      rightPanel
        .append('rect')
        .attr('class', 'right-panel-box')
        .attr('x', 426)
        .attr('y', 68)
        .attr('width', 164)
        .attr('height', 176)
        .attr('rx', 10)
        .attr('fill', 'rgba(5, 11, 18, 0.78)')
        .attr('stroke', 'rgba(94, 234, 212, 0.34)')
        .attr('stroke-width', 1);

      rightPanel
        .append('text')
        .attr('class', 'right-title')
        .attr('x', 508)
        .attr('y', 84)
        .attr('text-anchor', 'middle')
        .attr('fill', '#5eead4')
        .attr('font-size', 9.0)
        .attr('font-weight', 700);

      rightPanel
        .append('text')
        .attr('class', 'side-pelvis')
        .attr('x', 436)
        .attr('y', 178)
        .attr('text-anchor', 'start')
        .attr('fill', '#94a3b8')
        .attr('font-size', 7.8)
        .attr('font-weight', 600);

      rightPanel
        .append('text')
        .attr('class', 'side-head')
        .attr('x', 580)
        .attr('y', 178)
        .attr('text-anchor', 'end')
        .attr('fill', '#94a3b8')
        .attr('font-size', 7.8)
        .attr('font-weight', 600);

      const targetGroup = rightPanel.append('g').attr('class', 'fetus-target');
      targetGroup
        .append('ellipse')
        .attr('class', 'fetus-body')
        .attr('fill', 'rgba(231, 197, 130, 0.25)')
        .attr('stroke', '#e7c582')
        .attr('stroke-width', 1.3);
      targetGroup
        .append('circle')
        .attr('class', 'fetus-head')
        .attr('fill', 'rgba(253, 230, 138, 0.55)');

      rightPanel
        .append('path')
        .attr('class', 'skin-curve')
        .attr('fill', 'none')
        .attr('stroke', '#e2e8f0')
        .attr('stroke-width', 2)
        .attr('stroke-linecap', 'round');

      rightPanel
        .append('line')
        .attr('class', 'ref-plumb')
        .attr('stroke', 'rgba(148, 163, 184, 0.48)')
        .attr('stroke-width', 1)
        .attr('stroke-dasharray', '3 3');

      rightPanel
        .append('path')
        .attr('class', 'angle-arc')
        .attr('fill', 'rgba(231, 197, 130, 0.2)')
        .attr('stroke', '#e7c582')
        .attr('stroke-width', 1.2);

      rightPanel
        .append('text')
        .attr('class', 'angle-label')
        .attr('fill', '#fde68a')
        .attr('font-size', 9.5)
        .attr('font-weight', 700)
        .attr('font-family', 'JetBrains Mono, monospace');

      const sideProbePivot = rightPanel.append('g').attr('class', 'side-probe-pivot');

      sideProbePivot
        .append('path')
        .attr('class', 'acoustic-beam')
        .attr('fill', 'url(#d3BeamGrad)')
        .attr('stroke', 'rgba(94, 234, 212, 0.55)')
        .attr('stroke-width', 1)
        .attr('stroke-dasharray', '3 2');

      sideProbePivot
        .append('ellipse')
        .attr('class', 'gel-cushion')
        .attr('cx', 0)
        .attr('cy', 0)
        .attr('rx', 13)
        .attr('ry', 3.5)
        .attr('fill', '#5eead4')
        .attr('opacity', 0.65);

      sideProbePivot
        .append('path')
        .attr('d', 'M -11 -4 Q 0 3 11 -4 L 7 -11 L -7 -11 Z')
        .attr('fill', '#0f6b63')
        .attr('stroke', '#5eead4')
        .attr('stroke-width', 1.2);
      sideProbePivot
        .append('rect')
        .attr('x', -7)
        .attr('y', -37)
        .attr('width', 14)
        .attr('height', 27)
        .attr('rx', 5)
        .attr('fill', '#172a28')
        .attr('stroke', '#e2e8f0')
        .attr('stroke-width', 1.3);
      sideProbePivot
        .append('circle')
        .attr('cx', 7)
        .attr('cy', -13)
        .attr('r', 3.2)
        .attr('fill', '#f43f5e')
        .attr('stroke', '#ffffff')
        .attr('stroke-width', 1);

      rightPanel
        .append('text')
        .attr('class', 'right-footer')
        .attr('x', 508)
        .attr('y', 233)
        .attr('text-anchor', 'middle')
        .attr('fill', '#cbd5e1')
        .attr('font-size', 8.5)
        .attr('font-weight', 600);

      // 3. CENTER SCREEN NOTCH-AXIS RETICLE
      const centerReticle = svg.append('g').attr('class', 'center-reticle');
      centerReticle
        .append('line')
        .attr('class', 'reticle-axis')
        .attr('stroke', 'rgba(244, 63, 94, 0.42)')
        .attr('stroke-width', 1.2)
        .attr('stroke-dasharray', '4 4');

      const notchBadge = centerReticle.append('g').attr('class', 'reticle-notch');
      notchBadge
        .append('circle')
        .attr('r', 4)
        .attr('fill', '#f43f5e')
        .attr('stroke', '#ffffff')
        .attr('stroke-width', 1.2);
      notchBadge
        .append('text')
        .attr('class', 'reticle-notch-text')
        .attr('fill', '#fda4af')
        .attr('font-size', 8.5)
        .attr('font-weight', 700);

      // 4. BOTTOM GUIDANCE RIBBON
      const bottomBar = svg.append('g').attr('class', 'd3-bottom-bar');
      bottomBar
        .append('rect')
        .attr('class', 'bottom-bar-box')
        .attr('x', 10)
        .attr('y', 252)
        .attr('width', 580)
        .attr('height', 32)
        .attr('rx', 8)
        .attr('fill', 'rgba(5, 11, 18, 0.86)')
        .attr('stroke', 'rgba(94, 234, 212, 0.3)');

      bottomBar
        .append('text')
        .attr('class', 'bottom-guidance-text')
        .attr('x', 300)
        .attr('y', 272)
        .attr('text-anchor', 'middle')
        .attr('fill', '#f8fafc')
        .attr('font-size', 11)
        .attr('font-weight', 600);

      initializedRef.current = true;
    }

    const t = d3.transition().duration(duration).ease(d3.easeCubicOut);

    // Highlight border tone if probe is misaligned
    svg
      .select('.left-panel-box')
      .attr(
        'stroke',
        probeIssue === 'notch_flipped' || probeIssue === 'off_center'
          ? '#f43f5e'
          : 'rgba(94, 234, 212, 0.34)'
      );
    svg
      .select('.right-panel-box')
      .attr(
        'stroke',
        probeIssue === 'tilt_wrong' || probeIssue === 'air_gap'
          ? '#f43f5e'
          : 'rgba(94, 234, 212, 0.34)'
      );
    svg
      .select('.bottom-bar-box')
      .attr('stroke', isMisaligned ? 'rgba(244, 63, 94, 0.65)' : 'rgba(94, 234, 212, 0.3)');

    // 1. Update Left Panel
    svg.select('.left-title').text(loc.placementPrefix[trimester]);
    svg.select('.dir-head').text(loc.headDir);
    svg.select('.dir-right').text(loc.rightMark);
    svg.select('.dir-left').text(loc.leftMark);

    svg
      .select('.uterus-zone')
      .transition(t)
      .attr('cy', spec.uterusCenterY)
      .attr('rx', spec.uterusRx)
      .attr('ry', spec.uterusRy);

    const sweepGen = d3.line<[number, number]>().curve(d3.curveCatmullRom.alpha(0.5));
    svg
      .select('.sweep-path')
      .transition(t)
      .attr('d', sweepGen(spec.sweepPath) || '')
      .attr('stroke-opacity', isScanning ? 1 : 0.78);

    const baseRotate = isTransverse ? -90 : 0;
    const footprintRotateDeg = probeIssue === 'notch_flipped' ? baseRotate + 180 : baseRotate;
    const footprintX = probeIssue === 'off_center' ? spec.probeMapX + 20 : spec.probeMapX;
    svg
      .select('.probe-footprint')
      .transition(t)
      .attr(
        'transform',
        `translate(${footprintX}, ${spec.probeMapY}) rotate(${footprintRotateDeg})`
      );

    svg
      .select('.left-footer')
      .text(isTransverse ? loc.notchRightFooter : loc.notchHeadFooter);

    // 2. Update Right Panel
    svg.select('.right-title').text(loc.angleTitle(spec.angleDeg, spec.depthCm));
    svg.select('.side-pelvis').text(loc.pelvisSide);
    svg.select('.side-head').text(loc.headSide);

    const skinGen = d3.line<[number, number]>().curve(d3.curveBasis);
    svg
      .select('.skin-curve')
      .transition(t)
      .attr('d', skinGen(spec.skinCurve) || '');

    svg
      .select('.ref-plumb')
      .transition(t)
      .attr('x1', spec.contactX)
      .attr('y1', spec.contactY)
      .attr('x2', spec.contactX)
      .attr('y2', spec.contactY - 48);

    const effectiveTiltDeg =
      probeIssue === 'tilt_wrong' ? spec.probeTiltDeg - 26 : spec.probeTiltDeg;
    const tiltRad = (spec.probeTiltDeg * Math.PI) / 180;
    const protractorArc = d3
      .arc<unknown>()
      .innerRadius(18)
      .outerRadius(24)
      .startAngle(tiltRad)
      .endAngle(Math.PI / 2);

    svg
      .select('.angle-arc')
      .transition(t)
      .attr('transform', `translate(${spec.contactX}, ${spec.contactY})`)
      .attr('d', protractorArc({}) || '');

    svg
      .select('.angle-label')
      .transition(t)
      .attr('x', spec.contactX + 26)
      .attr('y', spec.contactY - 14)
      .text(`${spec.angleDeg}°`);

    const beamArc = d3
      .arc<unknown>()
      .innerRadius(spec.beamInnerR)
      .outerRadius(spec.beamOuterR)
      .startAngle(Math.PI - spec.beamHalfSpreadRad)
      .endAngle(Math.PI + spec.beamHalfSpreadRad);

    svg
      .select('.acoustic-beam')
      .transition(t)
      .attr('d', beamArc({}) || '')
      .attr('opacity', probeIssue === 'air_gap' ? 0.25 : 1);

    svg
      .select('.gel-cushion')
      .transition(t)
      .attr('fill', probeIssue === 'air_gap' ? '#f43f5e' : '#5eead4')
      .attr('opacity', probeIssue === 'air_gap' ? 0.9 : 0.65);

    const contactLiftY = probeIssue === 'air_gap' ? spec.contactY - 6 : spec.contactY;
    svg
      .select('.side-probe-pivot')
      .transition(t)
      .attr(
        'transform',
        `translate(${spec.contactX}, ${contactLiftY}) rotate(${effectiveTiltDeg})`
      );

    svg
      .select('.fetus-body')
      .transition(t)
      .attr('cx', spec.fetusTarget.x)
      .attr('cy', spec.fetusTarget.y)
      .attr('rx', spec.fetusTarget.rx)
      .attr('ry', spec.fetusTarget.ry);

    svg
      .select('.fetus-head')
      .transition(t)
      .attr('cx', spec.fetusTarget.x - spec.fetusTarget.rx * 0.45)
      .attr('cy', spec.fetusTarget.y)
      .attr('r', Math.max(4.5, spec.fetusTarget.ry * 0.55));

    svg.select('.right-footer').text(loc.sideFooter[trimester]);

    // 3. Center Reticle
    if (isTransverse) {
      svg
        .select('.reticle-axis')
        .transition(t)
        .attr('x1', 210)
        .attr('y1', 156)
        .attr('x2', 390)
        .attr('y2', 156);
      svg.select('.reticle-notch').transition(t).attr('transform', 'translate(206, 156)');
      svg
        .select('.reticle-notch-text')
        .attr('x', 0)
        .attr('y', -10)
        .attr('text-anchor', 'middle')
        .text(loc.reticleRight);
    } else {
      svg
        .select('.reticle-axis')
        .transition(t)
        .attr('x1', 300)
        .attr('y1', 84)
        .attr('x2', 300)
        .attr('y2', 228);
      svg.select('.reticle-notch').transition(t).attr('transform', 'translate(300, 82)');
      svg
        .select('.reticle-notch-text')
        .attr('x', 10)
        .attr('y', 3)
        .attr('text-anchor', 'start')
        .text(loc.reticleHead);
    }

    // 4. Bottom Guidance Ribbon
    const textForLang = spec.guidanceLine[voiceLang] || spec.guidanceLine['en-IN'];
    svg
      .select('.bottom-guidance-text')
      .text(isTransverse ? textForLang.transverse : textForLang.sagittal);
  }, [trimester, plane, voiceLang, isScanning, probeIssue]);

  return (
    <div
      className="pointer-events-none absolute top-0 left-0 right-0"
      style={{ bottom: '17.4%' }}
    >
      <svg
        ref={svgRef}
        viewBox="0 0 600 294"
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-full block"
      />
    </div>
  );
};
