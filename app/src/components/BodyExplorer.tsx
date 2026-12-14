import React, { useState } from 'react';
import { BookOpen, Cpu, Palette, Sparkles } from 'lucide-react';
import { NIKON_Z50_II_SPECS, PICTURE_CONTROLS_Z50II, Z50II_CONTROLS } from '../data/z50ii';
import type { ControlId } from '../types/camera';
import { Z50IIDiagram } from './Z50IIDiagram';

export const BodyExplorer: React.FC = () => {
  const [view, setView] = useState<'top' | 'rear'>('top');
  const [selectedControl, setSelectedControl] = useState<ControlId>('mode_dial');

  const controlsForView = Object.values(Z50II_CONTROLS).filter(
    (c) => (view === 'top' ? c.view === 'top' : c.view === 'rear' && c.id !== 'vr_switch')
  );

  const spec = Z50II_CONTROLS[selectedControl];

  const handleViewChange = (next: 'top' | 'rear') => {
    setView(next);
    const first = Object.values(Z50II_CONTROLS).find((c) => c.view === next);
    if (first) setSelectedControl(first.id);
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-base font-bold text-white flex items-center gap-1.5">
          <BookOpen className="h-4 w-4 text-[#FFE100]" />
          尼康 Z50 II 机身按键图解手册
        </h2>
        <p className="text-[11px] text-zinc-400">直接点击机身图上的任意拨盘或按键，秒懂怎么用</p>
      </div>

      <Z50IIDiagram
        view={view}
        onViewChange={handleViewChange}
        activeControlId={selectedControl}
        onSelectControl={setSelectedControl}
      />

      {/* Quick Control Chips */}
      <div className="flex flex-wrap gap-1.5">
        {controlsForView.map((ctrl) => (
          <button
            key={ctrl.id}
            type="button"
            onClick={() => setSelectedControl(ctrl.id)}
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold border transition ${
              selectedControl === ctrl.id
                ? 'border-[#FFE100] bg-[#FFE100] text-black'
                : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600'
            }`}
          >
            {ctrl.labelShort}
          </button>
        ))}
      </div>

      {/* Selected Control Detail Card */}
      {spec && (
        <div className="rounded-2xl border border-[#FFE100]/35 bg-[#12161D] p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#FFE100]">{spec.nameZh}</h3>
            <span className="rounded-md bg-zinc-900 px-2 py-0.5 text-[10px] text-zinc-400 border border-zinc-800">
              {spec.locationZh}
            </span>
          </div>
          <p className="text-xs leading-relaxed text-zinc-200">{spec.summaryZh}</p>
          <div className="rounded-xl bg-[#FFE100]/10 border border-[#FFE100]/20 px-3 py-2 text-[11px] leading-relaxed text-amber-100">
            <span className="font-bold text-[#FFE100]">实战技巧：</span>
            {spec.proTipZh}
          </div>
        </div>
      )}

      {/* Z50 II Signature Picture Control Cheat Sheet */}
      <div className="rounded-2xl border border-zinc-800 bg-[#12161D] p-4 space-y-2.5">
        <div className="flex items-center gap-1.5 text-sm font-bold text-white">
          <Palette className="h-4 w-4 text-[#FFE100]" />
          <span>Z50 II 专属优化校准（直出色彩）速查</span>
        </div>
        <p className="text-[11px] text-zinc-400">
          按机顶专属【优化校准按键】即可一键实时预览以下色彩风格，并支持连接「尼康云创」下载摄影师色彩方案：
        </p>
        <div className="space-y-1.5">
          {PICTURE_CONTROLS_Z50II.map((pc) => (
            <div key={pc.code} className="flex items-start gap-2.5 rounded-xl bg-zinc-900/70 px-3 py-2 border border-zinc-800/70">
              <span className="mt-0.5 rounded bg-[#FFE100]/15 px-1.5 py-0.5 font-telemetry text-[10px] font-black text-[#FFE100]">
                {pc.code}
              </span>
              <div className="text-xs">
                <div className="font-semibold text-zinc-100">{pc.name}</div>
                <div className="text-[11px] text-zinc-400">{pc.use}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Z50 II Core Hardware Specs Card */}
      <div className="rounded-2xl border border-zinc-800 bg-[#12161D] p-4 space-y-2">
        <div className="flex items-center gap-1.5 text-sm font-bold text-white">
          <Cpu className="h-4 w-4 text-sky-400" />
          <span>尼康 Z50 II 核心硬件档案</span>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-xl bg-zinc-900/80 p-2.5 border border-zinc-800">
            <div className="text-[10px] text-zinc-500">传感器 / 等效系数</div>
            <div className="font-bold text-zinc-100 mt-0.5">APS-C DX · 20.9MP · 1.5×</div>
          </div>
          <div className="rounded-xl bg-zinc-900/80 p-2.5 border border-zinc-800">
            <div className="text-[10px] text-zinc-500">图像处理器</div>
            <div className="font-bold text-zinc-100 mt-0.5">EXPEED 7（9种主体侦测）</div>
          </div>
          <div className="rounded-xl bg-zinc-900/80 p-2.5 border border-zinc-800">
            <div className="text-[10px] text-zinc-500">快门 / ISO 范围</div>
            <div className="font-bold text-zinc-100 mt-0.5">1/4000s~30s · ISO 100-51200</div>
          </div>
          <div className="rounded-xl bg-zinc-900/80 p-2.5 border border-zinc-800">
            <div className="text-[10px] text-zinc-500">防抖特性</div>
            <div className="font-bold text-amber-300 mt-0.5">无机身防抖 · 依赖镜头 VR</div>
          </div>
        </div>
        <div className="pt-1 space-y-1">
          {NIKON_Z50_II_SPECS.highlights.map((h, i) => (
            <div key={i} className="flex items-start gap-1.5 text-[11px] text-zinc-400">
              <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-[#FFE100]" />
              <span>{h}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
