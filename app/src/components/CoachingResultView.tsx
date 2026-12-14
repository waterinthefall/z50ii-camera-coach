import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Aperture,
  BookmarkCheck,
  BookmarkPlus,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Focus,
  Palette,
  Sliders,
  Sparkles,
  Sun,
  Wand2,
} from 'lucide-react';
import { INTENT_OPTIONS, SCENE_OPTIONS } from '../data/z50ii';
import { enhanceWithVisionAi } from '../engine/visionAi';
import type {
  ImageAnalysisMetrics,
  NikonLens,
  SceneCategory,
  ShootingIntent,
  VisionApiSettings,
  Z50IIRecommendation,
} from '../types/camera';
import { CompositionOverlay } from './CompositionOverlay';
import { Z50IIDiagram } from './Z50IIDiagram';

interface CoachingResultViewProps {
  imageSrc: string;
  spotLabel: string;
  metrics: ImageAnalysisMetrics;
  recommendation: Z50IIRecommendation;
  selectedLens: NikonLens;
  selectedScene: SceneCategory;
  selectedIntent: ShootingIntent;
  visionSettings: VisionApiSettings;
  isSaved: boolean;
  onSceneChange: (scene: SceneCategory) => void;
  onIntentChange: (intent: ShootingIntent) => void;
  onOpenLensPicker: () => void;
  onOpenSettings: () => void;
  onReshoot: () => void;
  onSaveSpot: () => void;
}

export const CoachingResultView: React.FC<CoachingResultViewProps> = ({
  imageSrc,
  spotLabel,
  metrics,
  recommendation,
  selectedLens,
  selectedScene,
  selectedIntent,
  visionSettings,
  isSaved,
  onSceneChange,
  onIntentChange,
  onOpenLensPicker,
  onOpenSettings,
  onReshoot,
  onSaveSpot,
}) => {
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<Record<string, boolean>>({});
  const [diagramView, setDiagramView] = useState<'top' | 'rear'>('top');
  const [showAdvancedParams, setShowAdvancedParams] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<{ summary: string; extraTips: string[] } | null>(null);

  const steps = recommendation.operationSteps;
  const currentStep = steps[Math.min(activeStepIndex, steps.length - 1)] || steps[0];

  // Auto-switch Z50 II diagram to top/rear whenever user switches step
  useEffect(() => {
    if (!currentStep) return;
    setDiagramView(currentStep.view === 'rear' ? 'rear' : 'top');
  }, [currentStep]);

  // Reset AI enhancement when image changes
  useEffect(() => {
    setAiResult(null);
    setAiError(null);
    setActiveStepIndex(0);
    setCompletedSteps({});
  }, [imageSrc]);

  const completedCount = steps.filter((s) => completedSteps[s.id]).length;

  const toggleStepDone = (id: string) => {
    setCompletedSteps((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleRunVisionAi = async () => {
    if (!visionSettings.enabled || !visionSettings.apiKey.trim()) {
      onOpenSettings();
      return;
    }
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await enhanceWithVisionAi(imageSrc, metrics, recommendation, visionSettings);
      setAiResult(res);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI 分析请求失败');
    } finally {
      setAiLoading(false);
    }
  };

  const evText =
    recommendation.exposureCompEv === 0
      ? '0.0'
      : `${recommendation.exposureCompEv > 0 ? '+' : ''}${recommendation.exposureCompEv.toFixed(1)}`;

  return (
    <div className="space-y-4">
      {/* Top Action Strip */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onReshoot}
          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-zinc-800 bg-zinc-900 px-2.5 py-2 text-xs font-semibold text-zinc-200 hover:border-zinc-600"
        >
          <Camera className="h-3.5 w-3.5 text-[#FFE100]" />
          <span>重拍/换图</span>
        </button>

        <button
          type="button"
          onClick={onOpenLensPicker}
          className="inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#FFE100]/35 bg-[#FFE100]/10 px-2.5 py-2 text-xs font-semibold text-[#FFE100]"
        >
          <Aperture className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{selectedLens.shortName}</span>
        </button>

        <button
          type="button"
          onClick={onSaveSpot}
          className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl px-2.5 py-2 text-xs font-semibold border transition ${
            isSaved
              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
              : 'border-zinc-800 bg-zinc-900 text-zinc-200 hover:border-zinc-600'
          }`}
        >
          {isSaved ? <BookmarkCheck className="h-3.5 w-3.5" /> : <BookmarkPlus className="h-3.5 w-3.5" />}
          <span>{isSaved ? '已存机位' : '收藏'}</span>
        </button>
      </div>

      {/* Scene & Intent Quick Fine-Tune Strips */}
      <div className="space-y-2 rounded-2xl border border-zinc-800/80 bg-[#12161D] p-3">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px]">
          <span className="text-zinc-400">
            场景：<span className="text-zinc-100 font-semibold">{spotLabel}</span>
            <span className="mx-1 text-zinc-600">·</span>
            <span className="text-[#FFE100] font-semibold">{recommendation.sceneLabelZh.split(' ')[0]}</span>
          </span>
          <span className="shrink-0 whitespace-nowrap text-zinc-400">{metrics.lightingLabelZh}</span>
        </div>
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {SCENE_OPTIONS.map((opt) => {
            const active = selectedScene === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSceneChange(opt.id)}
                className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold transition border ${
                  active
                    ? 'border-[#FFE100] bg-[#FFE100] text-black'
                    : 'border-zinc-800 bg-zinc-900/90 text-zinc-300 hover:border-zinc-600'
                }`}
              >
                {opt.emoji} {opt.short}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
          <span className="shrink-0 text-[10px] font-semibold text-zinc-500">出片风格:</span>
          {INTENT_OPTIONS.map((opt) => {
            const active = selectedIntent === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onIntentChange(opt.id)}
                className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-medium transition border ${
                  active
                    ? 'border-sky-400/70 bg-sky-500/20 text-sky-200'
                    : 'border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* SECTION 1: Composition Overlay & Visual Analysis */}
      <section className="space-y-3 rounded-2xl border border-zinc-800/90 bg-[#12161D] p-3.5">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#FFE100]">
              STEP 1 · 构图与焦段取景指导
            </span>
            <h2 className="text-sm font-bold text-white">{recommendation.composition.guideNameZh}</h2>
          </div>
          <button
            type="button"
            onClick={handleRunVisionAi}
            disabled={aiLoading}
            className="inline-flex items-center gap-1 rounded-full border border-purple-400/40 bg-purple-500/15 px-2.5 py-1 text-[11px] font-semibold text-purple-200 hover:bg-purple-500/25 disabled:opacity-50"
          >
            <Wand2 className="h-3 w-3" />
            {aiLoading ? 'AI 识图中…' : visionSettings.enabled && visionSettings.apiKey ? 'AI 深度点评' : '接入 AI 识图'}
          </button>
        </div>

        <CompositionOverlay
          imageSrc={imageSrc}
          metrics={metrics}
          composition={recommendation.composition}
        />

        <div className="rounded-xl bg-[#FFE100]/10 border border-[#FFE100]/25 px-3 py-2.5">
          <p className="text-xs font-bold text-[#FFE100]">核心构图思路：{recommendation.composition.headlineZh}</p>
          <p className="mt-1 text-[11px] leading-relaxed text-zinc-300">{recommendation.focalNoteZh}</p>
        </div>

        {/* Optional Vision AI semantic enrichment card */}
        {aiError && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            {aiError}
          </div>
        )}
        {aiResult && (
          <div className="rounded-xl border border-purple-400/35 bg-purple-950/30 p-3 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-purple-200">
              <Sparkles className="h-3.5 w-3.5 text-purple-300" />
              <span>AI 视觉大模型现场深度建议</span>
            </div>
            {aiResult.summary && <p className="text-xs text-zinc-100 leading-relaxed">{aiResult.summary}</p>}
            {aiResult.extraTips.length > 0 && (
              <ul className="space-y-1 pt-1">
                {aiResult.extraTips.map((tip, idx) => (
                  <li key={idx} className="text-[11px] text-purple-100/90 flex gap-1.5">
                    <span className="text-purple-400 font-bold">•</span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Diagnostics from pixel analysis */}
        {recommendation.composition.diagnostics.length > 0 && (
          <div className="space-y-1.5 rounded-xl bg-amber-500/10 border border-amber-500/25 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>根据你的手机实拍图发现的优化点</span>
            </div>
            {recommendation.composition.diagnostics.map((d, i) => (
              <p key={i} className="text-[11px] leading-relaxed text-amber-100/90">
                • {d}
              </p>
            ))}
          </div>
        )}

        {/* Physical Stance Tips */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold text-zinc-300">现场站位与构图要领：</div>
          {recommendation.composition.stanceTips.map((tip, i) => (
            <div key={i} className="flex items-start gap-2 rounded-xl bg-zinc-900/70 px-3 py-2 text-xs text-zinc-200">
              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#FFE100]/20 text-[10px] font-bold text-[#FFE100]">
                {i + 1}
              </span>
              <span className="leading-relaxed">{tip}</span>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 2: Nikon Z50 II Recommended Parameters HUD */}
      <section className="space-y-3 rounded-2xl border border-zinc-800/90 bg-[#12161D] p-3.5">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#FFE100]">
              STEP 2 · 尼康 Z50 II 推荐参数总览
            </span>
            <h2 className="text-sm font-bold text-white">{recommendation.modeNameZh}</h2>
          </div>
          <span className="rounded-lg bg-[#FFE100] px-2.5 py-1 font-telemetry text-sm font-black text-black">
            {recommendation.mode} 档
          </span>
        </div>

        {/* Authentic Nikon EVF Exposure Telemetry Grid */}
        <div className="grid grid-cols-3 gap-2 rounded-2xl bg-[#090C10] p-3 border border-zinc-800">
          <div className="rounded-xl bg-zinc-900/90 p-2.5 text-center border border-zinc-800/80">
            <div className="text-[10px] text-zinc-400">镜头焦距 (DX)</div>
            <div className="mt-0.5 font-telemetry text-lg font-black text-[#FFE100]">
              {recommendation.focalLengthMm}mm
            </div>
            <div className="text-[10px] text-zinc-500">等效 {recommendation.equivFocalLengthMm}mm</div>
          </div>

          <div className="rounded-xl bg-zinc-900/90 p-2.5 text-center border border-zinc-800/80">
            <div className="text-[10px] text-zinc-400">光圈 F 值</div>
            <div className="mt-0.5 font-telemetry text-lg font-black text-white">
              f/{recommendation.aperture}
            </div>
            <div className="text-[10px] text-zinc-500">前拨盘调节</div>
          </div>

          <div className="rounded-xl bg-zinc-900/90 p-2.5 text-center border border-zinc-800/80">
            <div className="text-[10px] text-zinc-400">建议快门</div>
            <div className="mt-0.5 font-telemetry text-lg font-black text-sky-300">
              {recommendation.shutterLabel}
            </div>
            <div className="text-[10px] text-zinc-500">
              {recommendation.tripodRecommended ? '建议上架' : '手持安全'}
            </div>
          </div>

          <div className="rounded-xl bg-zinc-900/90 p-2.5 text-center border border-zinc-800/80">
            <div className="text-[10px] text-zinc-400">ISO 感光度</div>
            <div className="mt-0.5 font-telemetry text-base font-black text-emerald-300">
              {recommendation.iso}
            </div>
            <div className="text-[10px] text-zinc-500">
              {recommendation.autoIsoRecommended ? `可开自动≤${recommendation.autoIsoMax}` : '固定 ISO'}
            </div>
          </div>

          <div className="rounded-xl bg-zinc-900/90 p-2.5 text-center border border-zinc-800/80">
            <div className="text-[10px] text-zinc-400">曝光补偿</div>
            <div className="mt-0.5 font-telemetry text-base font-black text-amber-300">
              {evText} EV
            </div>
            <div className="text-[10px] text-zinc-500">+/- 键 + 后拨盘</div>
          </div>

          <div className="rounded-xl bg-zinc-900/90 p-2.5 text-center border border-zinc-800/80">
            <div className="text-[10px] text-zinc-400">对焦模式</div>
            <div className="mt-0.5 font-telemetry text-base font-black text-white">
              {recommendation.focusMode}
            </div>
            <div className="text-[10px] text-zinc-500 truncate">{recommendation.afAreaMode.split('（')[0]}</div>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-zinc-300">{recommendation.modeReasonZh}</p>

        {/* Detailed Nikon Z50 II Secondary Settings */}
        <button
          type="button"
          onClick={() => setShowAdvancedParams((v) => !v)}
          className="flex w-full items-center justify-between rounded-xl bg-zinc-900/80 px-3 py-2 text-xs font-semibold text-zinc-300 border border-zinc-800"
        >
          <span className="inline-flex items-center gap-1.5">
            <Sliders className="h-3.5 w-3.5 text-[#FFE100]" />
            Z50 II 对焦 / 色彩 / 测光 / 防抖详细参数
          </span>
          <span className="text-[11px] text-zinc-500">{showAdvancedParams ? '收起' : '展开'}</span>
        </button>

        {showAdvancedParams && (
          <div className="grid grid-cols-1 gap-2 text-xs">
            <div className="flex items-start gap-2.5 rounded-xl bg-zinc-950/70 p-2.5 border border-zinc-800/70">
              <Focus className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
              <div className="space-y-0.5">
                <div className="text-zinc-400 text-[11px]">EXPEED 7 对焦与主体侦测</div>
                <div className="font-semibold text-zinc-100">
                  {recommendation.focusMode} · {recommendation.afAreaMode}
                </div>
                <div className="text-[11px] text-sky-300">主体侦测：{recommendation.subjectDetection}</div>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl bg-zinc-950/70 p-2.5 border border-zinc-800/70">
              <Palette className="mt-0.5 h-4 w-4 shrink-0 text-[#FFE100]" />
              <div className="space-y-0.5">
                <div className="text-zinc-400 text-[11px]">机顶专属优化校准 & 白平衡</div>
                <div className="font-semibold text-zinc-100">
                  色彩：{recommendation.pictureControl} · 白平衡：{recommendation.whiteBalance}
                </div>
                <div className="text-[11px] text-zinc-400">{recommendation.pictureControlWhyZh}</div>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl bg-zinc-950/70 p-2.5 border border-zinc-800/70">
              <Sun className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div className="space-y-0.5">
                <div className="text-zinc-400 text-[11px]">测光 / 动态 D-Lighting / 驱动模式</div>
                <div className="font-semibold text-zinc-100">
                  {recommendation.meteringMode} · D-Lighting：{recommendation.activeDLighting}
                </div>
                <div className="text-[11px] text-zinc-300">释放驱动：{recommendation.driveMode}</div>
              </div>
            </div>

            <div className="rounded-xl bg-emerald-950/25 border border-emerald-500/25 p-2.5 space-y-1">
              {recommendation.proChecklist.map((item, idx) => (
                <p key={idx} className="text-[11px] leading-relaxed text-emerald-200/90">
                  ✓ {item}
                </p>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* SECTION 3: Step-by-Step Interactive Nikon Z50 II Operation Guide */}
      <section className="space-y-3 rounded-2xl border border-[#FFE100]/30 bg-gradient-to-b from-[#161B23] to-[#11151C] p-3.5">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#FFE100]">
              STEP 3 · 尼康 Z50 II 机身手把手调参
            </span>
            <h2 className="text-sm font-bold text-white">跟着点亮位置一步步拧相机</h2>
          </div>
          <span className="rounded-full bg-zinc-900 px-2.5 py-1 text-[11px] font-bold text-[#FFE100] border border-zinc-700 font-telemetry">
            {completedCount}/{steps.length} 完成
          </span>
        </div>

        {/* Progress Bar */}
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
          <div
            className="h-full rounded-full bg-[#FFE100] transition-all duration-300"
            style={{ width: `${Math.round(((activeStepIndex + 1) / steps.length) * 100)}%` }}
          />
        </div>

        {/* Live Highlighted Nikon Z50 II Top / Rear Diagram */}
        <Z50IIDiagram
          view={diagramView}
          onViewChange={setDiagramView}
          activeControlId={currentStep?.controlId}
          secondaryControlId={currentStep?.secondaryControlId}
          hudPreview={{
            mode: recommendation.mode,
            aperture: recommendation.aperture,
            shutterLabel: recommendation.shutterLabel,
            iso: recommendation.iso,
            focalLengthMm: recommendation.focalLengthMm,
            focusMode: recommendation.focusMode,
          }}
        />

        {/* Active Step Spotlight Card */}
        {currentStep && (
          <div className="rounded-2xl border border-[#FFE100]/50 bg-[#0D1016] p-4 space-y-2.5 shadow-lg">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FFE100] text-xs font-black text-black">
                  {currentStep.order}
                </span>
                <div>
                  <h3 className="text-sm font-bold text-white">{currentStep.titleZh}</h3>
                  <div className="text-xs font-bold text-[#FFE100] font-telemetry">{currentStep.targetValue}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => toggleStepDone(currentStep.id)}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                  completedSteps[currentStep.id]
                    ? 'bg-emerald-500 text-black'
                    : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {completedSteps[currentStep.id] ? '已调好' : '标记完成'}
              </button>
            </div>

            <p className="whitespace-pre-line text-xs leading-relaxed text-zinc-100 bg-zinc-900/90 rounded-xl p-3 border border-zinc-800">
              {currentStep.actionZh}
            </p>
            <p className="text-[11px] leading-relaxed text-zinc-400">
              💡 为什么这么调：{currentStep.whyZh}
            </p>

            {/* Prev / Next Step Navigation */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                disabled={activeStepIndex === 0}
                onClick={() => setActiveStepIndex((i) => Math.max(0, i - 1))}
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-200 disabled:opacity-35"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>上一步</span>
              </button>
              <span className="whitespace-nowrap text-xs text-zinc-500 font-telemetry">
                {activeStepIndex + 1} / {steps.length}
              </span>
              <button
                type="button"
                onClick={() => {
                  setCompletedSteps((prev) => ({ ...prev, [currentStep.id]: true }));
                  if (activeStepIndex < steps.length - 1) {
                    setActiveStepIndex((i) => i + 1);
                  }
                }}
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-[#FFE100] px-3.5 py-2 text-xs font-black text-black active:scale-95 transition"
              >
                {activeStepIndex < steps.length - 1 ? (
                  <>
                    <span>调好了，下一步</span>
                    <ChevronRight className="h-4 w-4" />
                  </>
                ) : (
                  <>
                    <span>全部就绪，按快门！</span>
                    <CheckCircle2 className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Full Clickable Step Checklist */}
        <div className="space-y-1.5">
          {steps.map((step, idx) => {
            const isActive = idx === activeStepIndex;
            const isDone = !!completedSteps[step.id];
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setActiveStepIndex(idx)}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition border ${
                  isActive
                    ? 'border-[#FFE100]/70 bg-[#FFE100]/10'
                    : 'border-zinc-800/80 bg-zinc-900/50 hover:bg-zinc-900'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-black ${
                      isDone
                        ? 'bg-emerald-500 text-black'
                        : isActive
                          ? 'bg-[#FFE100] text-black'
                          : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    {isDone ? '✓' : step.order}
                  </span>
                  <div className="min-w-0">
                    <div className={`truncate text-xs font-semibold ${isActive ? 'text-white' : 'text-zinc-300'}`}>
                      {step.titleZh}
                    </div>
                  </div>
                </div>
                <span className="shrink-0 font-telemetry text-[11px] font-bold text-[#FFE100]">
                  {step.targetValue.split(' ')[0]}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
