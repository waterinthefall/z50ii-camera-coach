import React from 'react';
import { Z50II_CONTROLS } from '../data/z50ii';
import type { ControlId, ControlView, ShootingMode } from '../types/camera';

interface Z50IIDiagramProps {
  view: 'top' | 'rear';
  onViewChange?: (view: 'top' | 'rear') => void;
  activeControlId?: ControlId | null;
  secondaryControlId?: ControlId | null;
  onSelectControl?: (id: ControlId) => void;
  interactive?: boolean;
  /** Optional live camera HUD preview values shown on rear LCD */
  hudPreview?: {
    mode: ShootingMode;
    aperture: number;
    shutterLabel: string;
    iso: number;
    focalLengthMm: number;
    focusMode: string;
  };
  compact?: boolean;
}

export const Z50IIDiagram: React.FC<Z50IIDiagramProps> = ({
  view,
  onViewChange,
  activeControlId,
  secondaryControlId,
  onSelectControl,
  interactive = true,
  hudPreview,
  compact = false,
}) => {
  const controlsInView = Object.values(Z50II_CONTROLS).filter((c) => {
    const v: ControlView = c.view;
    if (view === 'top') return v === 'top';
    return v === 'rear' && c.id !== 'vr_switch';
  });

  const activeSpec = activeControlId ? Z50II_CONTROLS[activeControlId] : null;
  const secondarySpec = secondaryControlId ? Z50II_CONTROLS[secondaryControlId] : null;

  return (
    <div className="w-full rounded-2xl border border-zinc-800/90 bg-[#10141A] p-3">
      {/* View toggle header */}
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center rounded-md bg-[#FFE100] px-1.5 py-0.5 text-[10px] font-black tracking-wider text-black">
            Z50 II
          </span>
          <span className="text-xs font-semibold text-zinc-200">
            {view === 'top' ? '机顶拨盘与镜头俯视图' : '机背按键与屏幕视图'}
          </span>
        </div>

        {onViewChange && (
          <div className="flex rounded-lg bg-zinc-900 p-0.5 border border-zinc-800">
            <button
              type="button"
              onClick={() => onViewChange('top')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                view === 'top' ? 'bg-[#FFE100] text-black' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              机顶
            </button>
            <button
              type="button"
              onClick={() => onViewChange('rear')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                view === 'rear' ? 'bg-[#FFE100] text-black' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              机背
            </button>
          </div>
        )}
      </div>

      {/* Interactive SVG Camera Illustration */}
      <div className="relative overflow-hidden rounded-xl bg-[#090C10] border border-zinc-800/70">
        {view === 'top' ? (
          <svg
            viewBox="0 0 400 240"
            className={`w-full ${compact ? 'max-h-[195px]' : 'max-h-[240px]'} select-none`}
            role="img"
            aria-label="尼康 Z50 II 机顶物理按键与拨盘示意图"
          >
            {/* Subtle blueprint grid */}
            <defs>
              <pattern id="zGridTop" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1E2530" strokeWidth="0.6" />
              </pattern>
            </defs>
            <rect width="400" height="240" fill="url(#zGridTop)" />

            {/* Lens barrel protruding downwards (front of camera is bottom in top-down view) */}
            <g>
              <rect x="132" y="138" width="128" height="86" rx="10" fill="#181E27" stroke="#3B4657" strokeWidth="2" />
              {/* Zoom ring ribbed texture */}
              <rect x="136" y="162" width="120" height="44" rx="4" fill="#12171F" stroke="#525F73" strokeWidth="1.5" />
              {Array.from({ length: 15 }).map((_, i) => (
                <line
                  key={i}
                  x1={144 + i * 7.5}
                  y1="164"
                  x2={144 + i * 7.5}
                  y2="204"
                  stroke="#2C3544"
                  strokeWidth="1.5"
                />
              ))}
              {/* Focal length scale */}
              <text x="196" y="156" textAnchor="middle" fill="#CBD5E1" fontSize="8.5" fontFamily="monospace">
                18 · 35 · 70 · 140
              </text>
              <circle cx="196" cy="145" r="2.2" fill="#FFE100" />
              <text x="196" y="218" textAnchor="middle" fill="#64748B" fontSize="8" fontWeight="600">
                Z DX 18-140mm VR 变焦环
              </text>
            </g>

            {/* Camera Body Top Chassis */}
            <path
              d="M 42 54 L 352 54 C 370 54 380 66 380 84 L 380 154 C 380 174 368 188 346 188 L 314 188 C 304 188 296 178 292 164 L 270 150 L 58 150 C 42 150 32 140 32 124 L 32 70 C 32 60 36 54 42 54 Z"
              fill="#1E242E"
              stroke="#475569"
              strokeWidth="2"
            />

            {/* Grip ergonomic ridge + signature red/yellow line */}
            <path
              d="M 314 152 C 330 164 352 168 370 160"
              fill="none"
              stroke="#E11D48"
              strokeWidth="3.5"
              strokeLinecap="round"
            />

            {/* Built-in flash / EVF top hump & hot shoe */}
            <rect x="148" y="42" width="96" height="92" rx="12" fill="#171C24" stroke="#475569" strokeWidth="1.8" />
            {/* Hot shoe rails */}
            <rect x="174" y="64" width="44" height="36" rx="4" fill="#0F1319" stroke="#64748B" strokeWidth="1.5" />
            <rect x="182" y="72" width="28" height="20" rx="2" fill="#27303F" />
            <text x="196" y="122" textAnchor="middle" fill="#E2E8F0" fontSize="11" fontWeight="800" letterSpacing="1">
              Nikon
            </text>

            {/* Left shoulder badge */}
            <rect x="52" y="74" width="64" height="22" rx="4" fill="#13171F" stroke="#334155" />
            <text x="84" y="89" textAnchor="middle" fill="#FFE100" fontSize="10" fontWeight="800">
              Z50 II
            </text>
            <text x="84" y="114" textAnchor="middle" fill="#64748B" fontSize="8">
              闪光灯弹出
            </text>

            {/* Photo / Video switch collar */}
            <path d="M 244 102 L 266 102 L 256 122 L 240 116 Z" fill="#334155" stroke="#94A3B8" strokeWidth="1.2" />
            <text x="242" y="132" textAnchor="middle" fill="#94A3B8" fontSize="7.5">
              📷/🎥
            </text>

            {/* Mode Dial (PASM + AUTO + U1-U3) */}
            <circle cx="274" cy="88" r="24" fill="#13171E" stroke="#94A3B8" strokeWidth="2" />
            <circle cx="274" cy="88" r="18" fill="#1E2530" stroke="#475569" strokeWidth="1" />
            <text x="274" y="77" textAnchor="middle" fill="#FFE100" fontSize="8" fontWeight="800">
              {hudPreview?.mode || 'A'}
            </text>
            <text x="274" y="92" textAnchor="middle" fill="#CBD5E1" fontSize="7.5" fontFamily="monospace">
              P·S·A·M
            </text>
            <text x="274" y="102" textAnchor="middle" fill="#64748B" fontSize="6.5">
              U1 U2 U3
            </text>

            {/* Dedicated Picture Control Button (Signature Z50 II!) */}
            <rect x="282" y="128" width="24" height="14" rx="4" fill="#2B3442" stroke="#FFE100" strokeWidth="1.2" />
            <text x="294" y="138" textAnchor="middle" fill="#FFE100" fontSize="6.5" fontWeight="700">
              色彩
            </text>

            {/* Movie Rec / ISO / +/- Cluster */}
            <circle cx="302" cy="112" r="7" fill="#27303F" stroke="#64748B" strokeWidth="1.2" />
            <circle cx="302" cy="112" r="3" fill="#EF4444" />

            <circle cx="325" cy="112" r="9" fill="#27303F" stroke="#94A3B8" strokeWidth="1.2" />
            <text x="325" y="115" textAnchor="middle" fill="#F8FAFC" fontSize="7" fontWeight="700">
              ISO
            </text>

            <circle cx="352" cy="112" r="9" fill="#27303F" stroke="#94A3B8" strokeWidth="1.2" />
            <text x="352" y="115" textAnchor="middle" fill="#F8FAFC" fontSize="8" fontWeight="700">
              +/-
            </text>

            {/* Shutter + Power Switch */}
            <circle cx="334" cy="146" r="15" fill="#11161D" stroke="#94A3B8" strokeWidth="1.8" />
            <circle cx="334" cy="146" r="9" fill="#CBD5E1" stroke="#475569" strokeWidth="1" />
            <text x="334" y="149" textAnchor="middle" fill="#0F172A" fontSize="6.5" fontWeight="800">
              快门
            </text>

            {/* Front Sub-Command Dial (Grip front) */}
            <rect x="338" y="175" width="36" height="10" rx="4" fill="#334155" stroke="#94A3B8" strokeWidth="1.4" />
            <text x="356" y="198" textAnchor="middle" fill="#94A3B8" fontSize="8" fontWeight="600">
              前拨盘(光圈)
            </text>

            {/* Rear Main Command Dial (Top right rear edge) */}
            <rect x="334" y="50" width="38" height="12" rx="4" fill="#334155" stroke="#94A3B8" strokeWidth="1.4" />
            <text x="353" y="42" textAnchor="middle" fill="#94A3B8" fontSize="8" fontWeight="600">
              后拨盘(快门)
            </text>

            {/* Orientation hint */}
            <text x="14" y="228" fill="#475569" fontSize="8">
              ↑ 摄影师方向（握持） · ↓ 镜头朝向被摄体
            </text>

            {/* Interactive Hotspots & Highlights */}
            {controlsInView.map((ctrl) => {
              const isPrimary = ctrl.id === activeControlId;
              const isSecondary = ctrl.id === secondaryControlId;
              return (
                <g
                  key={ctrl.id}
                  onClick={() => interactive && onSelectControl?.(ctrl.id)}
                  className={interactive ? 'cursor-pointer' : ''}
                >
                  {isPrimary && (
                    <>
                      <circle
                        cx={ctrl.x}
                        cy={ctrl.y}
                        r={ctrl.highlightRadius + 6}
                        fill="rgba(255, 225, 0, 0.16)"
                        stroke="#FFE100"
                        strokeWidth="2"
                        strokeDasharray="4 3"
                      />
                      <circle cx={ctrl.x} cy={ctrl.y} r={ctrl.highlightRadius} fill="rgba(255, 225, 0, 0.24)" stroke="#FFE100" strokeWidth="2.5" />
                    </>
                  )}
                  {isSecondary && !isPrimary && (
                    <circle
                      cx={ctrl.x}
                      cy={ctrl.y}
                      r={ctrl.highlightRadius}
                      fill="rgba(56, 189, 248, 0.18)"
                      stroke="#38BDF8"
                      strokeWidth="2"
                      strokeDasharray="3 2"
                    />
                  )}
                  {/* Transparent click hit target */}
                  <circle cx={ctrl.x} cy={ctrl.y} r={Math.max(16, ctrl.highlightRadius)} fill="transparent" />
                </g>
              );
            })}
          </svg>
        ) : (
          /* REAR PANEL VIEW */
          <svg
            viewBox="0 0 400 240"
            className={`w-full ${compact ? 'max-h-[195px]' : 'max-h-[240px]'} select-none`}
            role="img"
            aria-label="尼康 Z50 II 机背按键与取景屏示意图"
          >
            <defs>
              <pattern id="zGridRear" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1E2530" strokeWidth="0.6" />
              </pattern>
            </defs>
            <rect width="400" height="240" fill="url(#zGridRear)" />

            {/* EVF Hump Top */}
            <path d="M 142 54 L 158 20 L 236 20 L 252 54 Z" fill="#181E27" stroke="#475569" strokeWidth="2" />
            <rect x="172" y="28" width="50" height="22" rx="6" fill="#0A0D12" stroke="#64748B" strokeWidth="1.5" />
            <text x="197" y="42" textAnchor="middle" fill="#64748B" fontSize="7.5">
              EVF 取景器
            </text>

            {/* Main Rear Body */}
            <rect x="30" y="52" width="346" height="170" rx="16" fill="#1E242E" stroke="#475569" strokeWidth="2" />

            {/* Left/Center Vari-Angle LCD Touchscreen */}
            <rect x="48" y="72" width="224" height="134" rx="6" fill="#0B111A" stroke="#64748B" strokeWidth="2" />
            {/* Simulated Live Nikon Z50 II Screen HUD */}
            <line x1="122" y1="72" x2="122" y2="206" stroke="#334155" strokeWidth="0.7" strokeDasharray="3 3" />
            <line x1="198" y1="72" x2="198" y2="206" stroke="#334155" strokeWidth="0.7" strokeDasharray="3 3" />
            <line x1="48" y1="116" x2="272" y2="116" stroke="#334155" strokeWidth="0.7" strokeDasharray="3 3" />
            <line x1="48" y1="161" x2="272" y2="161" stroke="#334155" strokeWidth="0.7" strokeDasharray="3 3" />
            {/* Virtual horizon green line */}
            <line x1="128" y1="139" x2="192" y2="139" stroke="#22C55E" strokeWidth="1.6" />
            {/* AF box */}
            <rect x="148" y="106" width="24" height="20" fill="none" stroke="#FFE100" strokeWidth="1.5" />
            {/* Top HUD strip */}
            <text x="56" y="86" fill="#FFE100" fontSize="8.5" fontWeight="800" fontFamily="monospace">
              {hudPreview?.mode || 'A'}
            </text>
            <text x="74" y="86" fill="#94A3B8" fontSize="8" fontFamily="monospace">
              {hudPreview?.focusMode || 'AF-C'} · VR ON
            </text>
            <text x="264" y="86" textAnchor="end" fill="#38BDF8" fontSize="8" fontFamily="monospace">
              {hudPreview ? `${hudPreview.focalLengthMm}mm` : '50mm'}
            </text>
            {/* Bottom HUD bar */}
            <rect x="49" y="186" width="222" height="19" fill="rgba(0,0,0,0.75)" />
            <text x="60" y="199" fill="#F8FAFC" fontSize="9" fontWeight="700" fontFamily="monospace">
              {hudPreview ? hudPreview.shutterLabel : '1/250s'}
            </text>
            <text x="128" y="199" fill="#FFE100" fontSize="9" fontWeight="700" fontFamily="monospace">
              {hudPreview ? `f/${hudPreview.aperture}` : 'f/4.5'}
            </text>
            <text x="258" y="199" textAnchor="end" fill="#E2E8F0" fontSize="9" fontWeight="700" fontFamily="monospace">
              {hudPreview ? `ISO ${hudPreview.iso}` : 'ISO 200'}
            </text>

            {/* Rear Right Control Column */}
            {/* AE-L / AF-L */}
            <circle cx="316" cy="66" r="10" fill="#27303F" stroke="#94A3B8" strokeWidth="1.2" />
            <text x="316" y="69" textAnchor="middle" fill="#E2E8F0" fontSize="6" fontWeight="700">
              AE-L
            </text>

            {/* DISP */}
            <circle cx="356" cy="86" r="10" fill="#27303F" stroke="#94A3B8" strokeWidth="1.2" />
            <text x="356" y="89" textAnchor="middle" fill="#E2E8F0" fontSize="6.5" fontWeight="700">
              DISP
            </text>

            {/* i-Menu Button */}
            <circle cx="332" cy="118" r="12" fill="#27303F" stroke="#FFE100" strokeWidth="1.5" />
            <text x="332" y="122" textAnchor="middle" fill="#FFE100" fontSize="11" fontWeight="900" fontStyle="italic">
              i
            </text>

            {/* MENU button */}
            <circle cx="312" cy="152" r="10" fill="#27303F" stroke="#94A3B8" strokeWidth="1.2" />
            <text x="312" y="155" textAnchor="middle" fill="#E2E8F0" fontSize="6" fontWeight="700">
              MENU
            </text>

            {/* Multi-selector D-pad + OK */}
            <circle cx="350" cy="154" r="18" fill="#141921" stroke="#94A3B8" strokeWidth="1.4" />
            <circle cx="350" cy="154" r="7" fill="#334155" stroke="#CBD5E1" strokeWidth="1" />
            <text x="350" y="156.5" textAnchor="middle" fill="#F8FAFC" fontSize="6" fontWeight="700">
              OK
            </text>

            {/* Drive mode / Continuous / Timer button */}
            <circle cx="312" cy="186" r="10" fill="#27303F" stroke="#94A3B8" strokeWidth="1.2" />
            <text x="312" y="189" textAnchor="middle" fill="#E2E8F0" fontSize="6" fontWeight="700">
              连拍
            </text>

            {/* Playback & Trash decorative */}
            <circle cx="62" cy="61" r="7" fill="#27303F" stroke="#64748B" strokeWidth="1" />
            <text x="62" y="63.5" textAnchor="middle" fill="#94A3B8" fontSize="6">
              ▶
            </text>

            {/* Interactive Hotspots & Highlights */}
            {controlsInView.map((ctrl) => {
              const isPrimary = ctrl.id === activeControlId || (activeControlId === 'vr_switch' && ctrl.id === 'i_button');
              const isSecondary = ctrl.id === secondaryControlId;
              return (
                <g
                  key={ctrl.id}
                  onClick={() => interactive && onSelectControl?.(ctrl.id)}
                  className={interactive ? 'cursor-pointer' : ''}
                >
                  {isPrimary && (
                    <>
                      <circle
                        cx={ctrl.x}
                        cy={ctrl.y}
                        r={ctrl.highlightRadius + 6}
                        fill="rgba(255, 225, 0, 0.16)"
                        stroke="#FFE100"
                        strokeWidth="2"
                        strokeDasharray="4 3"
                      />
                      <circle cx={ctrl.x} cy={ctrl.y} r={ctrl.highlightRadius} fill="rgba(255, 225, 0, 0.25)" stroke="#FFE100" strokeWidth="2.5" />
                    </>
                  )}
                  {isSecondary && !isPrimary && (
                    <circle
                      cx={ctrl.x}
                      cy={ctrl.y}
                      r={ctrl.highlightRadius}
                      fill="rgba(56, 189, 248, 0.18)"
                      stroke="#38BDF8"
                      strokeWidth="2"
                      strokeDasharray="3 2"
                    />
                  )}
                  <circle cx={ctrl.x} cy={ctrl.y} r={Math.max(16, ctrl.highlightRadius)} fill="transparent" />
                </g>
              );
            })}
          </svg>
        )}
      </div>

      {/* Active Control Callout Footer */}
      {activeSpec && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl bg-zinc-900/90 px-3 py-2 border border-[#FFE100]/30">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#FFE100] shadow-[0_0_8px_#FFE100]" />
          <div className="min-w-0 flex-1 text-xs">
            <span className="font-bold text-[#FFE100]">{activeSpec.nameZh}</span>
            <span className="mx-1.5 text-zinc-600">|</span>
            <span className="text-zinc-300">{activeSpec.locationZh}</span>
            {secondarySpec && (
              <span className="ml-2 inline-flex items-center gap-1 rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-medium text-sky-300">
                配合：{secondarySpec.labelShort}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
