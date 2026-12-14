import React, { useState } from 'react';
import { Eye, Grid3X3, Maximize2, Compass } from 'lucide-react';
import type { CompositionPlan, ImageAnalysisMetrics } from '../types/camera';

interface CompositionOverlayProps {
  imageSrc: string;
  metrics: ImageAnalysisMetrics;
  composition: CompositionPlan;
}

export const CompositionOverlay: React.FC<CompositionOverlayProps> = ({
  imageSrc,
  metrics,
  composition,
}) => {
  const [showCropBox, setShowCropBox] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [showSubjectHint, setShowSubjectHint] = useState(true);

  const { cropFrame, targetAnchor, guideType } = composition;
  const subj = metrics.subjectPoint;

  // Convert normalized 0..1 coords to SVG 1000x750 coordinate space
  const W = 1000;
  const H = 750;
  const cx = cropFrame.x * W;
  const cy = cropFrame.y * H;
  const cw = cropFrame.w * W;
  const ch = cropFrame.h * H;

  const isCropped = cropFrame.w < 0.96;

  return (
    <div className="space-y-2.5">
      <div className="relative overflow-hidden rounded-2xl border border-zinc-800 bg-black shadow-xl">
        <img
          src={imageSrc}
          alt="手机现场取景分析"
          className="block w-full max-h-[340px] object-cover select-none"
        />

        {/* SVG Interactive Composition & Z50 II Focal Framing Overlay */}
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          {/* Dim area outside Z50 II focal length crop box */}
          {showCropBox && isCropped && (
            <defs>
              <mask id="z50CropMask">
                <rect width={W} height={H} fill="white" />
                <rect x={cx} y={cy} width={cw} height={ch} fill="black" rx="10" />
              </mask>
            </defs>
          )}

          {showCropBox && isCropped && (
            <rect width={W} height={H} fill="rgba(0,0,0,0.52)" mask="url(#z50CropMask)" />
          )}

          {/* Composition Guide Lines (inside the recommended Z50 II crop box) */}
          {showGrid && (
            <g opacity="0.88">
              {/* Rule of thirds grid */}
              {(guideType === 'rule_of_thirds' ||
                guideType === 'center_portrait' ||
                guideType === 'golden_spiral') && (
                <>
                  <line x1={cx + cw / 3} y1={cy} x2={cx + cw / 3} y2={cy + ch} stroke="rgba(255,255,255,0.65)" strokeWidth="2" />
                  <line x1={cx + (cw * 2) / 3} y1={cy} x2={cx + (cw * 2) / 3} y2={cy + ch} stroke="rgba(255,255,255,0.65)" strokeWidth="2" />
                  <line x1={cx} y1={cy + ch / 3} x2={cx + cw} y2={cy + ch / 3} stroke="rgba(255,255,255,0.65)" strokeWidth="2" />
                  <line x1={cx} y1={cy + (ch * 2) / 3} x2={cx + cw} y2={cy + (ch * 2) / 3} stroke="rgba(255,255,255,0.65)" strokeWidth="2" />
                </>
              )}

              {/* Horizon Low or High emphasis */}
              {(guideType === 'horizon_low' || guideType === 'horizon_high') && (
                <>
                  <line x1={cx + cw / 3} y1={cy} x2={cx + cw / 3} y2={cy + ch} stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" strokeDasharray="8 8" />
                  <line x1={cx + (cw * 2) / 3} y1={cy} x2={cx + (cw * 2) / 3} y2={cy + ch} stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" strokeDasharray="8 8" />
                  <line
                    x1={cx}
                    y1={cy + (guideType === 'horizon_low' ? ch * 0.667 : ch * 0.333)}
                    x2={cx + cw}
                    y2={cy + (guideType === 'horizon_low' ? ch * 0.667 : ch * 0.333)}
                    stroke="#FFE100"
                    strokeWidth="4"
                    strokeDasharray="14 8"
                  />
                </>
              )}

              {/* Leading lines guide */}
              {guideType === 'leading_lines' && (
                <>
                  <line x1={cx} y1={cy + ch} x2={cx + cw * targetAnchor.x} y2={cy + ch * targetAnchor.y} stroke="#FFE100" strokeWidth="3" strokeDasharray="12 8" />
                  <line x1={cx + cw} y1={cy + ch} x2={cx + cw * targetAnchor.x} y2={cy + ch * targetAnchor.y} stroke="#FFE100" strokeWidth="3" strokeDasharray="12 8" />
                  <line x1={cx} y1={cy + ch * 0.68} x2={cx + cw * targetAnchor.x} y2={cy + ch * targetAnchor.y} stroke="rgba(255,225,0,0.45)" strokeWidth="2" strokeDasharray="8 8" />
                  <line x1={cx + cw} y1={cy + ch * 0.68} x2={cx + cw * targetAnchor.x} y2={cy + ch * targetAnchor.y} stroke="rgba(255,225,0,0.45)" strokeWidth="2" strokeDasharray="8 8" />
                </>
              )}

              {/* Symmetry axis */}
              {guideType === 'symmetry' && (
                <>
                  <line x1={cx + cw / 2} y1={cy} x2={cx + cw / 2} y2={cy + ch} stroke="#FFE100" strokeWidth="3.5" strokeDasharray="12 8" />
                  <line x1={cx} y1={cy + ch / 2} x2={cx + cw} y2={cy + ch / 2} stroke="rgba(255,255,255,0.55)" strokeWidth="2" strokeDasharray="10 8" />
                </>
              )}
            </g>
          )}

          {/* Nikon Z50 II Recommended Focal Framing Box */}
          {showCropBox && (
            <g>
              <rect
                x={cx + 3}
                y={cy + 3}
                width={Math.max(40, cw - 6)}
                height={Math.max(40, ch - 6)}
                fill="none"
                stroke="#FFE100"
                strokeWidth="4"
                strokeDasharray={isCropped ? '14 8' : 'none'}
                rx="8"
              />
              {/* Corner viewfinder brackets */}
              <path
                d={`M ${cx + 3} ${cy + 36} L ${cx + 3} ${cy + 3} L ${cx + 36} ${cy + 3}`}
                fill="none"
                stroke="#FFE100"
                strokeWidth="7"
              />
              <path
                d={`M ${cx + cw - 36} ${cy + 3} L ${cx + cw - 3} ${cy + 3} L ${cx + cw - 3} ${cy + 36}`}
                fill="none"
                stroke="#FFE100"
                strokeWidth="7"
              />
              <path
                d={`M ${cx + 3} ${cy + ch - 36} L ${cx + 3} ${cy + ch - 3} L ${cx + 36} ${cy + ch - 3}`}
                fill="none"
                stroke="#FFE100"
                strokeWidth="7"
              />
              <path
                d={`M ${cx + cw - 36} ${cy + ch - 3} L ${cx + cw - 3} ${cy + ch - 3} L ${cx + cw - 3} ${cy + ch - 36}`}
                fill="none"
                stroke="#FFE100"
                strokeWidth="7"
              />
            </g>
          )}

          {/* Detected Subject vs Recommended Target Anchor */}
          {showSubjectHint && (
            <g>
              {/* Current detected visual center (cyan) */}
              <circle cx={subj.x * W} cy={subj.y * H} r="14" fill="rgba(56,189,248,0.22)" stroke="#38BDF8" strokeWidth="3" />
              <circle cx={subj.x * W} cy={subj.y * H} r="4" fill="#38BDF8" />

              {/* Recommended placement anchor (Nikon yellow) */}
              <circle
                cx={cx + cw * targetAnchor.x}
                cy={cy + ch * targetAnchor.y}
                r="22"
                fill="rgba(255,225,0,0.22)"
                stroke="#FFE100"
                strokeWidth="3.5"
              />
              <circle cx={cx + cw * targetAnchor.x} cy={cy + ch * targetAnchor.y} r="6" fill="#FFE100" />

              {/* Guidance connector if noticeably offset */}
              {Math.hypot(subj.x * W - (cx + cw * targetAnchor.x), subj.y * H - (cy + ch * targetAnchor.y)) > 55 && (
                <line
                  x1={subj.x * W}
                  y1={subj.y * H}
                  x2={cx + cw * targetAnchor.x}
                  y2={cy + ch * targetAnchor.y}
                  stroke="#FFE100"
                  strokeWidth="3"
                  strokeDasharray="8 6"
                />
              )}
            </g>
          )}
        </svg>

        {/* Top-left Z50 II focal framing pill */}
        <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5 rounded-full bg-black/75 px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md border border-[#FFE100]/40">
          <span className="h-2 w-2 rounded-full bg-[#FFE100]" />
          <span className="text-[#FFE100] font-telemetry">
            Z50 II {cropFrame.z50DxFocalMm}mm
          </span>
          <span className="text-zinc-300">
            (等效 {cropFrame.z50EquivMm}mm 框)
          </span>
        </div>

        {/* Top-right lighting badge */}
        <div className="absolute right-2.5 top-2.5 rounded-full bg-black/75 px-2.5 py-1 text-[10px] font-medium text-zinc-200 backdrop-blur-md border border-zinc-700/70">
          EV {metrics.estimatedEv.toFixed(1)} · {metrics.colorTempKelvin}K
        </div>

        {/* Bottom-left mini luminance histogram */}
        <div className="absolute bottom-2.5 left-2.5 rounded-lg bg-black/70 px-2 py-1.5 backdrop-blur-md border border-zinc-800/80">
          <div className="flex h-7 items-end gap-[2px]">
            {metrics.histogram.map((val, i) => {
              const maxH = Math.max(...metrics.histogram, 0.08);
              const pct = Math.max(8, Math.round((val / maxH) * 100));
              const isClip = i === 15 && metrics.highlightClipRatio > 0.06;
              return (
                <div
                  key={i}
                  className={`w-[5px] rounded-t-[1px] ${isClip ? 'bg-rose-400' : 'bg-zinc-200/80'}`}
                  style={{ height: `${pct}%` }}
                />
              );
            })}
          </div>
          <div className="mt-0.5 flex justify-between text-[8px] text-zinc-400 font-telemetry">
            <span>暗部</span>
            <span>直方图</span>
            <span>高光</span>
          </div>
        </div>

        {/* Bottom-right horizon warning if tilted */}
        {Math.abs(metrics.horizonTiltDeg) >= 2.2 && (
          <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1 rounded-full bg-amber-500/90 px-2.5 py-1 text-[10px] font-bold text-black shadow">
            <Compass className="h-3 w-3" />
            偏斜 {Math.abs(metrics.horizonTiltDeg).toFixed(1)}°
          </div>
        )}
      </div>

      {/* Overlay Layer Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowCropBox((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium border transition ${
              showCropBox
                ? 'border-[#FFE100]/60 bg-[#FFE100]/15 text-[#FFE100]'
                : 'border-zinc-800 bg-zinc-900 text-zinc-400'
            }`}
          >
            <Maximize2 className="h-3 w-3" />
            焦段取景框
          </button>
          <button
            type="button"
            onClick={() => setShowGrid((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium border transition ${
              showGrid
                ? 'border-zinc-500 bg-zinc-800 text-zinc-100'
                : 'border-zinc-800 bg-zinc-900 text-zinc-400'
            }`}
          >
            <Grid3X3 className="h-3 w-3" />
            构图线
          </button>
          <button
            type="button"
            onClick={() => setShowSubjectHint((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium border transition ${
              showSubjectHint
                ? 'border-sky-500/50 bg-sky-500/15 text-sky-300'
                : 'border-zinc-800 bg-zinc-900 text-zinc-400'
            }`}
          >
            <Eye className="h-3 w-3" />
            主体落点
          </button>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-zinc-400">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-sky-400" />
            当前重心
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#FFE100]" />
            建议落点
          </span>
        </div>
      </div>
    </div>
  );
};
