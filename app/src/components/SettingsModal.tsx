import React, { useState } from 'react';
import { Aperture, Check, KeyRound, ShieldCheck, Sparkles, X } from 'lucide-react';
import type { NikonLens, VisionApiSettings } from '../types/camera';

interface SettingsModalProps {
  open: boolean;
  initialTab: 'lens' | 'ai';
  selectedLens: NikonLens;
  visionSettings: VisionApiSettings;
  onSaveVisionSettings: (settings: VisionApiSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  initialTab,
  selectedLens,
  visionSettings,
  onSaveVisionSettings,
  onClose,
}) => {
  const [tab, setTab] = useState<'lens' | 'ai'>(initialTab);
  const [draft, setDraft] = useState<VisionApiSettings>(visionSettings);

  React.useEffect(() => {
    setTab(initialTab);
  }, [initialTab, open]);

  React.useEffect(() => {
    setDraft(visionSettings);
  }, [visionSettings]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4">
      <div className="flex max-h-[88vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl border border-zinc-800 bg-[#12161D] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3.5">
          <div className="flex gap-1.5 rounded-xl bg-zinc-950 p-1 border border-zinc-800">
            <button
              type="button"
              onClick={() => setTab('lens')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                tab === 'lens' ? 'bg-[#FFE100] text-black' : 'text-zinc-400'
              }`}
            >
              <Aperture className="h-3.5 w-3.5" />
              18-140mm 专属档案
            </button>
            <button
              type="button"
              onClick={() => setTab('ai')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                tab === 'ai' ? 'bg-[#FFE100] text-black' : 'text-zinc-400'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              可选 AI 识图增强
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-900 text-zinc-400 hover:text-white"
            aria-label="关闭设置"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {tab === 'lens' ? (
            <div className="space-y-3">
              <div className="rounded-2xl border border-[#FFE100]/40 bg-[#FFE100]/10 p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-black text-white">{selectedLens.name}</div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5 text-[10px]">
                      <span className="rounded bg-[#FFE100] px-1.5 py-0.5 font-black text-black">已锁定专属镜头</span>
                      <span className="rounded bg-zinc-900 px-1.5 py-0.5 text-zinc-200 font-telemetry">
                        等效 27-210mm
                      </span>
                      <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-emerald-300 font-semibold">
                        5.0 档光学 VR 防抖
                      </span>
                      <span className="rounded bg-zinc-900 px-1.5 py-0.5 text-zinc-300">315g · 62mm滤镜</span>
                    </div>
                  </div>
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FFE100] text-black">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-zinc-300">{selectedLens.bestForZh}</p>
              </div>

              {/* Exact Variable Max Aperture Chart */}
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3.5 space-y-2">
                <div className="text-xs font-bold text-white">各焦段真实最大光圈对照表（App 已精准适配）</div>
                <div className="grid grid-cols-3 gap-1.5 font-telemetry text-[11px]">
                  {selectedLens.apertureCurve.map((stop) => (
                    <div
                      key={stop.focalMm}
                      className="rounded-xl border border-zinc-800 bg-zinc-950/80 px-2.5 py-2 text-center"
                    >
                      <div className="text-zinc-400 text-[10px]">
                        {stop.focalMm}mm <span className="text-zinc-600">({Math.round(stop.focalMm * 1.5)}eq)</span>
                      </div>
                      <div className="mt-0.5 font-black text-[#FFE100]">f/{stop.maxAperture}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 18-140mm Exclusive Pro Tips */}
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-3.5 space-y-1.5 text-[11px] text-zinc-300 leading-relaxed">
                <div className="text-xs font-bold text-[#FFE100]">18-140mm 一镜走天下三大出片秘籍</div>
                <p>• <strong className="text-white">夜景回拧 18mm</strong>：18mm 端光圈最大（f/3.5），进光比 70-140mm 多 1.7 档，且手持快门更稳、ISO 噪点低得多。</p>
                <p>• <strong className="text-white">人像虚化用长焦</strong>：不要停在 35mm 嫌光圈小，人往后退几步把镜筒拧到 <strong>70–120mm</strong>，靠长焦物理压缩感照样拍出奶油虚化！</p>
                <p>• <strong className="text-white">微距特写 1:3</strong>：这支镜头在 140mm 端支持 0.33× 准微距放大，拍花朵、咖啡拉花、宠物眼睛极其震撼。</p>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-950/20 p-3 text-[11px] text-emerald-200/90 leading-relaxed">
                <div className="flex items-center gap-1.5 font-bold text-emerald-300 mb-1">
                  <ShieldCheck className="h-4 w-4" />
                  离线默认可用 · 接入 AI 可进一步识别画面具体物体
                </div>
                不填 API Key 也能 100% 离线进行像素级光线/构图/Z50 II 调参分析；填写自己的多模态模型 Key 后，可解锁针对画面杂物与人物姿势的深度点评（Key 仅保存在你的手机本地浏览器）。
              </div>

              <label className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/70 px-3.5 py-2.5">
                <span className="text-xs font-semibold text-zinc-100">启用云端多模态视觉 AI 点评</span>
                <input
                  type="checkbox"
                  checked={draft.enabled}
                  onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
                  className="h-4 w-4 accent-[#FFE100]"
                />
              </label>

              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-zinc-400">接口协议类型</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        provider: 'openai_compat',
                        baseUrl: draft.baseUrl.includes('googleapis') ? 'https://api.openai.com/v1' : draft.baseUrl,
                        model: draft.model.includes('gemini') ? 'gpt-4o-mini' : draft.model,
                      })
                    }
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                      draft.provider === 'openai_compat'
                        ? 'border-[#FFE100] bg-[#FFE100]/15 text-[#FFE100]'
                        : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                    }`}
                  >
                    OpenAI 兼容 (千问/硅基等)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        provider: 'gemini',
                        baseUrl: 'https://generativelanguage.googleapis.com',
                        model: 'gemini-2.0-flash',
                      })
                    }
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                      draft.provider === 'gemini'
                        ? 'border-[#FFE100] bg-[#FFE100]/15 text-[#FFE100]'
                        : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                    }`}
                  >
                    Google Gemini API
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-zinc-400">API Base URL</label>
                <input
                  type="url"
                  value={draft.baseUrl}
                  onChange={(e) => setDraft({ ...draft, baseUrl: e.target.value })}
                  placeholder="https://api.openai.com/v1"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs text-white outline-none focus:border-[#FFE100]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-zinc-400">视觉模型名称 (Model)</label>
                <input
                  type="text"
                  value={draft.model}
                  onChange={(e) => setDraft({ ...draft, model: e.target.value })}
                  placeholder="gpt-4o-mini / Qwen/Qwen2.5-VL-72B-Instruct"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs text-white outline-none focus:border-[#FFE100]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-zinc-400 flex items-center gap-1">
                  <KeyRound className="h-3 w-3" /> API Key（仅存本机）
                </label>
                <input
                  type="password"
                  value={draft.apiKey}
                  onChange={(e) => setDraft({ ...draft, apiKey: e.target.value })}
                  placeholder="sk-..."
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs text-white outline-none focus:border-[#FFE100]"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  onSaveVisionSettings(draft);
                  onClose();
                }}
                className="w-full rounded-xl bg-[#FFE100] py-3 text-xs font-black text-black"
              >
                保存 AI 设置
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
