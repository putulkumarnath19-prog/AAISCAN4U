import React, { useState } from 'react';
import { VoiceLangCode } from '../types';

interface ProbeDiagramProps {
  step: number; // 1..5
  weeks: number;
  voiceLang: VoiceLangCode;
}

interface DiagramCopy {
  kicker: (step: number) => string;
  stepHeadings: [string, string, string, string, string];
  verticalBtn: string;
  horizontalBtn: string;
  svgWarmGel: string;
  svgPillow: (weeks: number) => string;
  svgNotch: string;
  svgMotherHead: string;
  svgMotherRight: string;
  svgHold90: string;
  svgPinky: string;
  svgTowardHead: string;
  svgZones: string;
  svgBabyCentered: string;
  svgReadyDoctor: string;
  bulletsHeading: [string, string, string, string, string];
  step1Bullets: [string, string, string];
  step2Bullets: (isVertical: boolean) => [string, string, string];
  step3Bullets: [string, string, string];
  step4Bullets: [string, string, string];
  step5Bullets: [string, string, string];
}

const DIAGRAM_COPY: Record<VoiceLangCode, DiagramCopy> = {
  'as-IN': {
    kicker: (s) => `হাত আৰু প্ৰ’ব ধৰাৰ দৃশ্য গাইড — ধাপ ${s} / ৫`,
    stepHeadings: [
      'মাতৃৰ আৰাম আৰু পৰ্যাপ্ত গৰম জেল',
      'কলমৰ দৰে ধৰা · পোন ৯০° · ৰঙা চিনৰ দিশ',
      'লাহে লাহে ৩ অংশত পেটৰ স্কেন চুইপ',
      'শিশুটিক মাজত ৰাখি ২ ছেকেণ্ড স্থিৰ হৈ ক্লিক কৰক',
      'স্কেন সম্পূৰ্ণ — মাতৃৰ কাৰ্ড আৰু চিকিৎসকৰ বাবে সাজু',
    ],
    verticalBtn: 'ওপৰ–তল চুইপ',
    horizontalBtn: 'পথালি চুইপ',
    svgWarmGel: 'গৰম জেল (বায়ু নাথাকিব)',
    svgPillow: (w) => `সোঁ কঁকালত সৰু গাৰু (${w} সপ্তাহ)`,
    svgNotch: 'ৰঙা চিন →',
    svgMotherHead: 'মাতৃৰ মূৰ',
    svgMotherRight: 'মাতৃৰ সোঁফাল',
    svgHold90: '৯০° পোন ৰাখক',
    svgPinky: 'কনিষ্ঠা আঙুলি পেটত ৰাখক',
    svgTowardHead: 'মূৰৰ ফালে ↑',
    svgZones: '১: তলপেট · ২: মধ্যভাগ · ৩: হৃদস্পন্দন',
    svgBabyCentered: 'শিশু মাজত · ২ ছেকেণ্ড স্থিৰ',
    svgReadyDoctor: 'স্পষ্ট স্কেন সাজু',
    bulletsHeading: [
      'প্ৰ’ব স্পৰ্শ কৰাৰ আগতে:',
      'প্ৰ’বটো কেনেকৈ সঠিককৈ ধৰিব:',
      'খুব লাহে লাহে ঘূৰাওক — খৰখেদা নকৰিব:',
      'স্পষ্ট স্কেন ক্লিক কৰক:',
      'কাম শেষ — চাফা কৰি সংৰক্ষণ কৰক:',
    ],
    step1Bullets: [
      'মাতৃগৰাকীক আৰামকৈ শুবলৈ কওক আৰু সোঁ কঁকালৰ তলত সৰু কাপোৰ বা গাৰু দিয়ক।',
      'কেৱল পেটৰ অংশ মুকলি ৰাখি বাকী অংশ পৰিষ্কাৰ কাপোৰেৰে ঢাকি ৰাখক।',
      'তলপেটত পৰ্যাপ্ত গৰম জেল লগাওক যাতে বায়ু নাথাকে আৰু ছবি স্পষ্ট হয়।',
    ],
    step2Bullets: (isVert) => [
      'প্ৰ’বৰ তলৰ ফালে কলমৰ দৰে কোমলকৈ ধৰক আৰু কনিষ্ঠা আঙুলি পেটত ৰাখি হাত স্থিৰ কৰক।',
      'ছালৰ ওপৰত পোন ৯০° কোণত কোমল সমান স্পৰ্শ ৰাখক — জোৰকৈ নাচাপিব।',
      `ৰঙা চিনটো মন কৰক: এই চুইপত চিনটো ${isVert ? 'মাতৃৰ মূৰৰ ফালে' : 'মাতৃৰ সোঁফালে'} ৰাখক।`,
    ],
    step3Bullets: [
      'অংশ ১ (তলপেট): তলৰ পৰা আৰম্ভ কৰি শিশুৰ মূৰ বা তলভাগ চাওক।',
      'অংশ ২ (নাভিৰ ওচৰত): লাহে লাহে স্লাইড কৰি মেৰুদণ্ড আৰু পানীৰ অংশ চাওক।',
      'অংশ ৩ (হৃদস্পন্দন): শিশুৰ বুকুৰ ফালে কোমলকৈ হেলাই হৃদস্পন্দনৰ তৰংগ চাওক।',
    ],
    step4Bullets: [
      'শিশুৰ মূৰ বা দেহ পৰ্দাৰ মাজৰ সেউজীয়া চিনৰ ভিতৰত ৰাখক।',
      'ছবি নকঁপাকৈ ২ ছেকেণ্ড হাত সম্পূৰ্ণ স্থিৰ ৰাখক।',
      'তলৰ সেউজীয়া বুটাম টিপক — সহায়ক যন্ত্ৰই ছবিৰ মান তৎক্ষণাত পৰীক্ষা কৰিব।',
    ],
    step5Bullets: [
      'পৰিষ্কাৰ কোমল কাপোৰেৰে মাতৃৰ পেট আৰু প্ৰ’বৰ পৰা জেল মুচি দিয়ক।',
      'মাতৃৰ কাৰ্ডত স্কেন সংৰক্ষণ কৰক যাতে চিকিৎসকে লগে লগে চাব পাৰে।',
      'এটা ক্লিকতে নিৰ্ধাৰিত চিকিৎসকৰ ওচৰত আগতীয়া সময় বুক কৰক।',
    ],
  },
  'hi-IN': {
    kicker: (s) => `हाथ और प्रोब पकड़ने का दृश्य गाइड — चरण ${s} / 5`,
    stepHeadings: [
      'माँ का आराम और पर्याप्त गर्म जेल',
      'पेन की तरह पकड़ · सीधा 90° · लाल निशान की दिशा',
      'धीरे-धीरे 3 हिस्सों में पेट का स्वीप',
      'शिशु को बीच में रखकर 2 सेकंड स्थिर रहें और क्लिक करें',
      'स्कैन पूरा — माँ के कार्ड और डॉक्टर के लिए तैयार',
    ],
    verticalBtn: 'ऊपर–नीचे स्वीप',
    horizontalBtn: 'दाएँ–बाएँ स्वीप',
    svgWarmGel: 'गर्म जेल (हवा न रहे)',
    svgPillow: (w) => `दाईं कमर के नीचे तकिया (${w} सप्ताह)`,
    svgNotch: 'लाल निशान →',
    svgMotherHead: 'माँ का सिर',
    svgMotherRight: 'माँ की दाईं ओर',
    svgHold90: 'सीधा 90° रखें',
    svgPinky: 'छोटी उंगली पेट पर टिकाएं',
    svgTowardHead: 'सिर की ओर ↑',
    svgZones: '1: निचला पेट · 2: मध्य भाग · 3: धड़कन',
    svgBabyCentered: 'शिशु बीच में · 2 सेकंड स्थिर',
    svgReadyDoctor: 'साफ स्कैन तैयार',
    bulletsHeading: [
      'प्रोब छूने से पहले:',
      'प्रोब को सही तरीके से कैसे पकड़ें:',
      'बहुत धीरे सरकाएं — जल्दबाज़ी न करें:',
      'बिल्कुल साफ स्कैन क्लिक करें:',
      'जांच पूरी — सफाई करें और सेव करें:',
    ],
    step1Bullets: [
      'माँ को आराम से पीठ के बल लिटाएं और दाईं कमर के नीचे मुड़ा कपड़ा या छोटा तकिया रखें।',
      'केवल पेट का हिस्सा खुला रखें और बाकी शरीर साफ कपड़े से ढकें।',
      'निचले पेट पर पर्याप्त गर्म जेल लगाएं — जेल हवा हटाता है जिससे तस्वीर साफ आती है।',
    ],
    step2Bullets: (isVert) => [
      'प्रोब को नीचे के पास पेन की तरह पकड़ें और छोटी उंगली पेट पर टिकाएं ताकि हाथ न हिले।',
      'त्वचा पर सीधा 90° कोण और हल्का बराबर दबाव रखें — ज़्यादा ज़ोर न लगाएं।',
      `लाल निशान देखें: इस स्वीप के लिए निशान को ${isVert ? 'माँ के सिर की तरफ' : 'माँ की दाईं तरफ'} रखें।`,
    ],
    step3Bullets: [
      'भाग 1 (निचला पेट): नीचे से शुरू करके देखें कि शिशु का सिर नीचे है या ऊपर।',
      'भाग 2 (मध्य पेट): नाभि के पास धीरे सरकाकर रीढ़ और गर्भ का पानी देखें।',
      'भाग 3 (धड़कन): शिशु के सीने की ओर हल्का झुकाएं जब तक धड़कन की तरंग न दिखे।',
    ],
    step4Bullets: [
      'शिशु का सिर या शरीर स्क्रीन के हरे निशानों के बीच में रखें।',
      '2 सेकंड तक हाथ बिल्कुल स्थिर रखें ताकि तस्वीर धुंधली न हो।',
      'नीचे हरा बटन दबाएं — सहायक तुरंत तस्वीर की स्पष्टता की जांच करेगा।',
    ],
    step5Bullets: [
      'मुलायम साफ कपड़े से माँ के पेट और प्रोब से जेल पोंछ दें।',
      'स्कैन को माँ के कार्ड में सेव करें ताकि डॉक्टर तुरंत देख सकें।',
      'अपने निर्धारित डॉक्टर के पास पहले से अपॉइंटमेंट बुक करें।',
    ],
  },
  'en-IN': {
    kicker: (s) => `Visual Hand & Probe Guide — Step ${s} of 5`,
    stepHeadings: [
      'Mother Comfort & Plenty of Warm Gel',
      'Pen-Hold Grip · Straight 90° · Marker Notch Direction',
      'Slow 3-Zone Abdominal Sweep',
      'Center the Baby & Hold Still to Click Scan',
      'Scan Complete — Ready for Mother’s Card & Doctor',
    ],
    verticalBtn: 'Up–Down Sweep',
    horizontalBtn: 'Side-to-Side Sweep',
    svgWarmGel: 'Warm Gel (No Air Gap)',
    svgPillow: (w) => `Small pillow under right hip (${w}w)`,
    svgNotch: 'Notch →',
    svgMotherHead: 'Mother Head',
    svgMotherRight: 'Mother Right',
    svgHold90: 'Hold 90° Straight',
    svgPinky: 'Rest pinky finger lightly on belly',
    svgTowardHead: 'Toward Head ↑',
    svgZones: '1: Lower · 2: Mid Belly · 3: Heartbeat',
    svgBabyCentered: 'Baby Centered · Hold Still 2 Sec',
    svgReadyDoctor: 'Clear Scan Ready for Doctor',
    bulletsHeading: [
      'Before touching the probe:',
      'How to hold the probe properly:',
      'Move very slowly — never rush:',
      'Click a crystal-clear scan:',
      'All done — clean up & save:',
    ],
    step1Bullets: [
      'Ask the mother to lie comfortably on her back with a small folded cloth under her right hip.',
      'Keep her covered with a clean cloth for privacy, uncovering only the belly.',
      'Put plenty of warm gel on her lower belly — gel removes air so the screen stays bright.',
    ],
    step2Bullets: (isVert) => [
      'Hold like a pen near the bottom, and rest your little finger lightly on her belly so your hand never shakes.',
      'Keep it straight (90°) against the skin with gentle, even pressure — do not press hard.',
      `Watch the red notch: Point it toward the ${isVert ? 'mother’s head' : 'mother’s right side'} for this sweep.`,
    ],
    step3Bullets: [
      'Zone 1 (Lower belly): Start just above the pubic bone to see baby’s head or bottom.',
      'Zone 2 (Mid belly): Glide slowly near the belly button to see the curved spine and dark fluid.',
      'Zone 3 (Heartbeat): Tilt gently toward the baby’s chest until you see the steady heartbeat wave.',
    ],
    step4Bullets: [
      'Keep the baby’s head or body inside the soft green guide corners on the screen.',
      'Hold your hand still for 2 seconds so the image is sharp without blur.',
      'Tap the green Capture & Check button below — AI will confirm if the scan is clear.',
    ],
    step5Bullets: [
      'Gently wipe the gel off the mother’s belly with a clean soft cloth and wipe the probe.',
      'Tap Save Scan to Mother’s Card so her doctor can see it right away.',
      'Book her advance appointment with her assigned doctor in one tap.',
    ],
  },
};

export const ProbeDiagram: React.FC<ProbeDiagramProps> = ({ step, weeks, voiceLang }) => {
  const [orientation, setOrientation] = useState<'vertical' | 'horizontal'>('vertical');
  const copy = DIAGRAM_COPY[voiceLang] || DIAGRAM_COPY['en-IN'];
  const idx = Math.min(4, Math.max(0, step - 1));
  const bullets =
    step === 1
      ? copy.step1Bullets
      : step === 2
        ? copy.step2Bullets(orientation === 'vertical')
        : step === 3
          ? copy.step3Bullets
          : step === 4
            ? copy.step4Bullets
            : copy.step5Bullets;

  return (
    <div className="bg-[#faf6ee] border border-[#e5dccd] rounded-2xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <div className="text-[12px] font-semibold text-[#0f6b63]">{copy.kicker(step)}</div>
          <div className="text-[14px] font-semibold text-[#172a28]">{copy.stepHeadings[idx]}</div>
        </div>

        {step === 2 && (
          <div className="flex items-center gap-1 bg-[#f0e7d8] p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setOrientation('vertical')}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold cursor-pointer transition whitespace-nowrap ${
                orientation === 'vertical'
                  ? 'bg-[#172a28] text-white'
                  : 'text-[#445956] hover:text-[#172a28]'
              }`}
            >
              {copy.verticalBtn}
            </button>
            <button
              type="button"
              onClick={() => setOrientation('horizontal')}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold cursor-pointer transition whitespace-nowrap ${
                orientation === 'horizontal'
                  ? 'bg-[#172a28] text-white'
                  : 'text-[#445956] hover:text-[#172a28]'
              }`}
            >
              {copy.horizontalBtn}
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
        <div className="sm:col-span-5 bg-white border border-[#e5dccd] rounded-xl p-3 flex items-center justify-center">
          {step === 1 && (
            <svg viewBox="0 0 220 130" className="w-full max-w-[220px] h-[116px]">
              <rect x="14" y="96" width="192" height="14" rx="5" fill="#e5dccd" />
              <ellipse cx="42" cy="88" rx="18" ry="8" fill="#f4ece0" stroke="#b6842c" strokeWidth="1.5" />
              <circle cx="42" cy="74" r="11" fill="#f3d4b8" stroke="#172a28" strokeWidth="1.5" />
              <path
                d="M54 84 Q88 82 106 60 Q124 44 146 66 Q162 84 196 86 L196 96 L54 96 Z"
                fill="#0f6b63"
                opacity="0.18"
                stroke="#0f6b63"
                strokeWidth="2"
              />
              {weeks >= 20 && (
                <path d="M112 96 L138 86 L138 96 Z" fill="#b6842c" opacity="0.8" />
              )}
              <ellipse cx="122" cy="52" rx="14" ry="5" fill="#5eead4" stroke="#0f6b63" strokeWidth="1.5" />
              <circle cx="120" cy="34" r="4" fill="#2dd4bf" />
              <circle cx="126" cy="24" r="3" fill="#2dd4bf" />
              <text x="122" y="18" textAnchor="middle" fontSize="9" fontWeight="700" fill="#0f6b63">
                {copy.svgWarmGel}
              </text>
              {weeks >= 20 && (
                <text x="125" y="122" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#7a4d0c">
                  {copy.svgPillow(weeks)}
                </text>
              )}
            </svg>
          )}

          {step === 2 && (
            <svg viewBox="0 0 220 130" className="w-full max-w-[220px] h-[116px]">
              <path d="M22 108 Q110 80 198 108" fill="none" stroke="#172a28" strokeWidth="2.5" />
              <ellipse cx="110" cy="91" rx="28" ry="6" fill="#99f6e4" />
              <line x1="110" y1="14" x2="110" y2="94" stroke="#0f6b63" strokeWidth="1.2" strokeDasharray="3 3" />
              <rect x="97" y="26" width="26" height="44" rx="8" fill="#172a28" />
              <path d="M90 70 Q110 88 130 70 L123 64 L97 64 Z" fill="#0f6b63" />
              <circle
                cx={orientation === 'vertical' ? 97 : 123}
                cy={58}
                r="5"
                fill="#a82436"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <line
                x1={orientation === 'vertical' ? 88 : 132}
                y1="58"
                x2={orientation === 'vertical' ? 54 : 170}
                y2="58"
                stroke="#a82436"
                strokeWidth="2"
              />
              <text
                x={orientation === 'vertical' ? 48 : 172}
                y="48"
                textAnchor="middle"
                fontSize="8.5"
                fontWeight="700"
                fill="#a82436"
              >
                {copy.svgNotch}
              </text>
              <text
                x={orientation === 'vertical' ? 48 : 172}
                y="60"
                textAnchor="middle"
                fontSize="8"
                fontWeight="700"
                fill="#a82436"
              >
                {orientation === 'vertical' ? copy.svgMotherHead : copy.svgMotherRight}
              </text>
              <text x="150" y="24" fontSize="8.8" fontWeight="700" fill="#0f6b63">
                {copy.svgHold90}
              </text>
              <circle cx="136" cy="90" r="4.5" fill="#b6842c" />
              <text x="160" y="122" textAnchor="middle" fontSize="8" fontWeight="600" fill="#7a4d0c">
                {copy.svgPinky}
              </text>
            </svg>
          )}

          {step === 3 && (
            <svg viewBox="0 0 220 130" className="w-full max-w-[220px] h-[116px]">
              <ellipse cx="110" cy="66" rx="56" ry="50" fill="#ebf7f5" stroke="#0f6b63" strokeWidth="2" />
              <circle cx="110" cy="56" r="3" fill="#445956" />
              <text x="110" y="13" textAnchor="middle" fontSize="8.8" fontWeight="700" fill="#445956">
                {copy.svgTowardHead}
              </text>
              <path
                d="M78 92 L142 92 C148 92 148 68 140 68 L80 68 C72 68 72 42 82 42 L138 42"
                fill="none"
                stroke="#a82436"
                strokeWidth="2.5"
                strokeDasharray="5 3"
              />
              <circle cx="80" cy="92" r="9" fill="#0f6b63" />
              <text x="80" y="95" textAnchor="middle" fontSize="9" fontWeight="700" fill="#fff">
                1
              </text>
              <circle cx="140" cy="68" r="9" fill="#b6842c" />
              <text x="140" y="71" textAnchor="middle" fontSize="9" fontWeight="700" fill="#fff">
                2
              </text>
              <circle cx="110" cy="42" r="9" fill="#a82436" />
              <text x="110" y="45" textAnchor="middle" fontSize="9" fontWeight="700" fill="#fff">
                3
              </text>
              <text x="110" y="125" textAnchor="middle" fontSize="8.2" fontWeight="600" fill="#172a28">
                {copy.svgZones}
              </text>
            </svg>
          )}

          {step === 4 && (
            <svg viewBox="0 0 220 130" className="w-full max-w-[220px] h-[116px]">
              <rect x="24" y="14" width="172" height="102" rx="10" fill="#0b121c" />
              <path d="M110 22 L48 106 Q110 116 172 106 Z" fill="#132333" stroke="#2dd4bf" strokeWidth="1" />
              <rect x="78" y="44" width="64" height="46" rx="4" fill="none" stroke="#5eead4" strokeWidth="1.8" strokeDasharray="4 3" />
              <ellipse cx="110" cy="67" rx="22" ry="15" fill="#94a3b8" opacity="0.7" />
              <circle cx="96" cy="67" r="9" fill="#e2e8f0" opacity="0.9" />
              <text x="110" y="106" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#5eead4">
                {copy.svgBabyCentered}
              </text>
            </svg>
          )}

          {step === 5 && (
            <svg viewBox="0 0 220 130" className="w-full max-w-[220px] h-[116px]">
              <rect x="34" y="18" width="152" height="94" rx="12" fill="#ebf7f5" stroke="#0f6b63" strokeWidth="2" />
              <circle cx="110" cy="54" r="20" fill="#0f6b63" />
              <path d="M100 54 L107 61 L122 46" fill="none" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
              <text x="110" y="92" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#172a28">
                {copy.svgReadyDoctor}
              </text>
            </svg>
          )}
        </div>

        <div className="sm:col-span-7 space-y-2 text-[13.5px] text-[#283c39]">
          <p className="m-0 font-semibold text-[#172a28]">{copy.bulletsHeading[idx]}</p>
          <ul className="m-0 pl-5 space-y-1.5">
            {bullets.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
