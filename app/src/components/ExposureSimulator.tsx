import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Gauge, SlidersHorizontal, Sparkles } from 'lucide-react';
import {
  formatShutterSpeed,
  getLensMaxApertureAtFocal,
  NIKON_Z50_II_SPECS,
  SHUTTER_SPEEDS,
  STANDARD_APERTURES,
  STANDARD_ISOS,
} from '../data/z50ii';
import type { NikonLens } from '../types/camera';

interface ExposureSimulatorProps {
  lens: NikonLens;
  onOpenLensPicker: () => void;
}

const LIGHT_PRESETS = [
  { id: 'sun', label: '正午烈日', ev: 14, desc: '户外强阳光' },
  { id: 'cloud', label: '阴天/日落', ev: 11, desc: '自然柔光' },
  { id: 'indoor', label: '室内窗边', ev: 7.5, desc: '咖啡馆/家居' },
  { id: 'night', label: '城市夜景', ev: 3.5, desc: '路灯/霓虹' },
];

export const ExposureSimulator: React.FC<ExposureSimulatorProps> = ({ lens, onOpenLensPicker }) => {
  const [sceneEv, setSceneEv] = useState(11);
  const [focalMm, setFocalMm] = useState(50);
  const [apertureIdx, setApertureIdx] = useState(0); // max aperture at current focal length
  const [shutterIdx, setShutterIdx] = useState(12); // 1/250s
  const [isoIdx, setIsoIdx] = useState(3); // ISO 200

  const clampedFocal = Math.max(lens.minFocalMm, Math.min(lens.maxFocalMm, focalMm));
  const maxAperture = getLensMaxApertureAtFocal(lens, clampedFocal);
  const availableApertures = useMemo(
    () => STANDARD_APERTURES.filter((a) => a >= maxAperture - 0.05 && a <= lens.minAperture),
    [maxAperture, lens.minAperture]
  );

  const safeApIdx = Math.min(apertureIdx, availableApertures.length - 1);
  const aperture = availableApertures[Math.max(0, safeApIdx)] || maxAperture;
  const shutter = SHUTTER_SPEEDS[shutterIdx] || 1 / 125;
  const iso = STANDARD_ISOS[isoIdx] || 200;

  // Compute exposure meter offset in stops:
  // Camera EV_effective = log2(N^2 / t) - log2(ISO / 100)
  // Exposure offset = sceneEv - CameraEV  (+ means brighter/overexposed, - means darker/underexposed)
  const cameraEv = Math.log2((aperture * aperture) / shutter) - Math.log2(iso / 100);
  const exposureOffset = Number((sceneEv - cameraEv).toFixed(1));
  const clampedMeter = Math.max(-3, Math.min(3, exposureOffset));

  // Handshake safety for Z50 II
  const equivMm = Math.round(clampedFocal * NIKON_Z50_II_SPECS.cropFactor);
  const baseSafeShutter = 1 / equivMm;
  const vrSafeShutter = lens.hasVR ? baseSafeShutter * 3.5 : baseSafeShutter;
  const shakeRisk = shutter > vrSafeShutter * 1.15;

  // Simulated blur & noise visual feedback
  const bokehStrength = Math.min(10, Math.max(0, ((clampedFocal / aperture) / 14) * 8));
  const noiseLevel = iso <= 400 ? '极纯净' : iso <= 1600 ? '轻微细噪' : iso <= 6400 ? '可用控噪区' : '明显高感噪点';
  const brightnessCss = Math.max(0.22, Math.min(2.1, Math.pow(2, exposureOffset * 0.45)));

  const handleAutoBalance = () => {
    // Solve shutter for current aperture & iso to hit 0.0 EV
    const idealShutter = (aperture * aperture) / Math.pow(2, sceneEv + Math.log2(iso / 100));
    let bestIdx = 0;
    let bestDiff = Infinity;
    SHUTTER_SPEEDS.forEach((s, idx) => {
      const diff = Math.abs(Math.log2(s) - Math.log2(idealShutter));
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = idx;
      }
    });
    setShutterIdx(bestIdx);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-1.5">
            <SlidersHorizontal className="h-4 w-4 text-[#FFE100]" />
            Z50 II 曝光三要素互动实验室
          </h2>
          <p className="text-[11px] text-zinc-400">拖动模拟前/后拨盘，实时看画面明暗、虚化与手抖警报</p>
        </div>
        <button
          type="button"
          onClick={onOpenLensPicker}
          className="rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-[11px] font-semibold text-[#FFE100]"
        >
          {lens.shortName}
        </button>
      </div>

      {/* Lighting Environment Switcher */}
      <div className="grid grid-cols-4 gap-1.5">
        {LIGHT_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setSceneEv(p.ev)}
            className={`rounded-xl px-2 py-2 text-center border transition ${
              sceneEv === p.ev
                ? 'border-[#FFE100] bg-[#FFE100]/15 text-[#FFE100]'
                : 'border-zinc-800 bg-zinc-900/70 text-zinc-400'
            }`}
          >
            <div className="text-xs font-bold">{p.label}</div>
            <div className="text-[10px] opacity-75">EV {p.ev}</div>
          </button>
        ))}
      </div>

      {/* Live Simulated Z50 II EVF Preview Window */}
      <div className="relative overflow-hidden rounded-2xl border border-zinc-800 bg-[#080B0F]">
        <div
          className="relative h-48 w-full overflow-hidden transition-all duration-200"
          style={{ filter: `brightness(${brightnessCss})` }}
        >
          {/* Blurred background city lights / hills */}
          <div
            className="absolute inset-0 bg-gradient-to-b from-sky-900 via-amber-700/60 to-zinc-900 transition-all duration-200"
            style={{ filter: `blur(${bokehStrength.toFixed(1)}px)` }}
          >
            <div className="absolute left-[14%] top-[24%] h-12 w-12 rounded-full bg-amber-300/60" />
            <div className="absolute left-[72%] top-[20%] h-16 w-16 rounded-full bg-sky-300/50" />
            <div className="absolute left-[82%] top-[52%] h-10 w-10 rounded-full bg-rose-400/60" />
            <div className="absolute left-[22%] top-[58%] h-10 w-10 rounded-full bg-yellow-200/50" />
            <div className="absolute bottom-0 left-0 right-0 h-16 bg-emerald-950/80" />
          </div>

          {/* Crisp Foreground Subject (blurred if handshake risk!) */}
          <div
            className="absolute inset-0 flex items-center justify-center transition-all duration-200"
            style={{ filter: shakeRisk ? 'blur(2.5px)' : 'none' }}
          >
            <div className="flex flex-col items-center">
              <div className="h-14 w-14 rounded-full bg-gradient-to-br from-amber-100 to-amber-300 border-2 border-white/70 shadow-lg" />
              <div className="mt-1 h-14 w-24 rounded-t-3xl bg-zinc-800 border border-zinc-600 shadow-lg" />
            </div>
          </div>

          {/* High ISO grain overlay */}
          {iso >= 3200 && (
            <div
              className="pointer-events-none absolute inset-0 mix-blend-overlay"
              style={{
                opacity: Math.min(0.45, (iso - 1600) / 16000),
                backgroundImage:
                  'radial-gradient(rgba(255,255,255,0.6) 1px, transparent 0), radial-gradient(rgba(0,0,0,0.6) 1px, transparent 0)',
                backgroundSize: '4px 4px',
                backgroundPosition: '0 0, 2px 2px',
              }}
            />
          )}
        </div>

        {/* Simulated Nikon EVF Exposure Scale Overlay */}
        <div className="bg-black/85 px-3.5 py-2.5 border-t border-zinc-800">
          <div className="flex items-center justify-between font-telemetry text-xs">
            <span className="font-bold text-white">{formatShutterSpeed(shutter)}</span>
            <span className="font-bold text-[#FFE100]">f/{aperture}</span>
            <span className="font-bold text-emerald-300">ISO {iso}</span>
            <span className="font-bold text-sky-300">
              {clampedFocal}mm <span className="text-[10px] text-zinc-500">({equivMm}eq)</span>
            </span>
          </div>

          {/* Nikon EV Meter (-3 .. 0 .. +3) */}
          <div className="mt-2 flex items-center gap-2">
            <span className="font-telemetry text-[10px] text-zinc-400">-3</span>
            <div className="relative h-2 flex-1 rounded-full bg-zinc-800">
              <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-zinc-400" />
              <div
                className={`absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 -translate-x-1/2 rounded-full border-2 border-black transition-all ${
                  Math.abs(exposureOffset) <= 0.5
                    ? 'bg-emerald-400'
                    : Math.abs(exposureOffset) <= 1.3
                      ? 'bg-[#FFE100]'
                      : 'bg-rose-500'
                }`}
                style={{ left: `${((clampedMeter + 3) / 6) * 100}%` }}
              />
            </div>
            <span className="font-telemetry text-[10px] text-zinc-400">+3</span>
            <button
              type="button"
              onClick={handleAutoBalance}
              className="rounded-md bg-[#FFE100] px-2 py-0.5 text-[10px] font-black text-black"
            >
              一键配平
            </button>
          </div>
        </div>
      </div>

      {/* Live Diagnostics Badges */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div
          className={`rounded-xl p-2 border text-[11px] ${
            Math.abs(exposureOffset) <= 0.5
              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
              : 'border-amber-500/35 bg-amber-500/10 text-amber-200'
          }`}
        >
          <div className="text-[10px] opacity-75">曝光状态</div>
          <div className="font-bold mt-0.5">
            {Math.abs(exposureOffset) <= 0.5
              ? '曝光精准'
              : exposureOffset > 0
                ? `过曝 +${exposureOffset}EV`
                : `偏暗 ${exposureOffset}EV`}
          </div>
        </div>

        <div
          className={`rounded-xl p-2 border text-[11px] ${
            shakeRisk
              ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
              : 'border-zinc-800 bg-zinc-900 text-zinc-200'
          }`}
        >
          <div className="text-[10px] opacity-75">手持防抖</div>
          <div className="font-bold mt-0.5 flex items-center justify-center gap-1">
            {shakeRisk ? <AlertCircle className="h-3 w-3 text-rose-400" /> : <CheckCircle2 className="h-3 w-3 text-emerald-400" />}
            {shakeRisk ? '易抖糊！' : '清晰安全'}
          </div>
        </div>

        <div className="rounded-xl p-2 border border-zinc-800 bg-zinc-900 text-[11px] text-zinc-200">
          <div className="text-[10px] text-zinc-400">画质控噪</div>
          <div className="font-bold mt-0.5">{noiseLevel}</div>
        </div>
      </div>

      {/* Interactive Sliders Mapped to Z50 II Physical Dials */}
      <div className="space-y-3.5 rounded-2xl border border-zinc-800 bg-[#12161D] p-4">
        {!lens.isPrime && (
          <div>
            <div className="mb-1 flex justify-between text-xs">
              <span className="font-semibold text-zinc-200">镜头变焦环 · 物理焦距</span>
              <span className="font-telemetry font-bold text-[#FFE100]">
                {clampedFocal}mm (等效 {equivMm}mm · 最大光圈 f/{maxAperture})
              </span>
            </div>
            <input
              type="range"
              min={lens.minFocalMm}
              max={lens.maxFocalMm}
              value={clampedFocal}
              onChange={(e) => setFocalMm(Number(e.target.value))}
              className="z-slider w-full"
            />
          </div>
        )}

        <div>
          <div className="mb-1 flex justify-between text-xs">
            <span className="font-semibold text-zinc-200">前拨盘 (副指令拨盘) · 光圈</span>
            <span className="font-telemetry font-bold text-[#FFE100]">
              f/{aperture} {aperture <= maxAperture + 0.2 ? '(最大光圈·虚化最强)' : aperture >= 8 ? '(小光圈·景深大)' : ''}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={Math.max(0, availableApertures.length - 1)}
            value={safeApIdx}
            onChange={(e) => setApertureIdx(Number(e.target.value))}
            className="z-slider w-full"
          />
        </div>

        <div>
          <div className="mb-1 flex justify-between text-xs">
            <span className="font-semibold text-zinc-200">后拨盘 (主指令拨盘) · 快门速度</span>
            <span className="font-telemetry font-bold text-sky-300">
              {formatShutterSpeed(shutter)} (安全参考 {formatShutterSpeed(vrSafeShutter)})
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={SHUTTER_SPEEDS.length - 1}
            value={shutterIdx}
            onChange={(e) => setShutterIdx(Number(e.target.value))}
            className="z-slider w-full"
          />
        </div>

        <div>
          <div className="mb-1 flex justify-between text-xs">
            <span className="font-semibold text-zinc-200">按住 ISO 键 + 后拨盘 · 感光度</span>
            <span className="font-telemetry font-bold text-emerald-300">ISO {iso}</span>
          </div>
          <input
            type="range"
            min={0}
            max={STANDARD_ISOS.length - 1}
            value={isoIdx}
            onChange={(e) => setIsoIdx(Number(e.target.value))}
            className="z-slider w-full"
          />
        </div>
      </div>

      {/* Beginner Mnemonic Card */}
      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-3.5 text-xs space-y-1.5 text-zinc-300">
        <div className="flex items-center gap-1.5 font-bold text-[#FFE100]">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Z50 II 曝光三要素秒懂口诀</span>
        </div>
        <p>• <strong className="text-white">光圈 (前拨盘)</strong>：数字越小（f/1.8）背景越虚、画面越亮；数字越大（f/8）前后都清晰。</p>
        <p>• <strong className="text-white">快门 (后拨盘)</strong>：分母越大（1/1000s）定格动作越稳；分母越小（1/15s）进光越多但要防手抖。</p>
        <p>• <strong className="text-white">ISO (ISO键+拨盘)</strong>：平时尽量 100～400，光线不够再往上加，Z50 II 在 6400 以内都很能打！</p>
        <div className="flex items-center gap-1.5 pt-1 text-[11px] text-sky-300">
          <Gauge className="h-3.5 w-3.5" />
          <span>安全快门公式：Z50 II 是 APS-C (1.5×)，无防抖时快门需快于 1/(焦距×1.5)</span>
        </div>
      </div>
    </div>
  );
};
