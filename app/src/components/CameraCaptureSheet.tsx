import React, { useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, RefreshCw, Sparkles, Video, X, Aperture, ChevronRight } from 'lucide-react';
import { DEMO_SCENES, renderDemoSceneToDataUrl } from '../engine/demoScenes';
import type { NikonLens, SceneCategory } from '../types/camera';

interface CameraCaptureSheetProps {
  selectedLens: NikonLens;
  onOpenLensPicker: () => void;
  onImageCaptured: (dataUrl: string, hintScene?: SceneCategory, spotLabel?: string) => void;
}

export const CameraCaptureSheet: React.FC<CameraCaptureSheetProps> = ({
  selectedLens,
  onOpenLensPicker,
  onImageCaptured,
}) => {
  const [liveCameraOpen, setLiveCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [demoThumbnails, setDemoThumbnails] = useState<Record<string, string>>({});

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);
  const albumInputRef = useRef<HTMLInputElement | null>(null);

  // Generate lightweight preview thumbnails for demo scenes once
  useEffect(() => {
    const thumbs: Record<string, string> = {};
    for (const s of DEMO_SCENES) {
      thumbs[s.id] = renderDemoSceneToDataUrl(s.id, 320, 220);
    }
    setDemoThumbnails(thumbs);
  }, []);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setLiveCameraOpen(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const startLiveCamera = async (mode: 'environment' | 'user' = facingMode) => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      // Fall back gracefully to native mobile camera input
      nativeCameraInputRef.current?.click();
      return;
    }
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: mode },
          width: { ideal: 1920 },
          height: { ideal: 1440 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setFacingMode(mode);
      setLiveCameraOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setCameraError('浏览器实时取景需要 HTTPS 或相机权限，已为你切换至「调用手机系统相机」直接拍摄。');
      nativeCameraInputRef.current?.click();
    }
  };

  const captureFromLiveStream = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    stopCamera();
    onImageCaptured(dataUrl, 'auto', '实时取景踩点');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, label: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImageCaptured(reader.result, 'auto', label);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  if (liveCameraOpen) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-black">
        <div className="safe-top flex items-center justify-between px-4 py-3 bg-gradient-to-b from-black/80 to-transparent z-10">
          <button
            type="button"
            onClick={stopCamera}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-900/80 text-white border border-zinc-700"
            aria-label="关闭取景器"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="rounded-full bg-black/70 px-3 py-1 text-xs font-semibold text-[#FFE100] border border-[#FFE100]/40">
            手机取景踩点 · 将生成 Z50 II 参数
          </div>
          <button
            type="button"
            onClick={() => startLiveCamera(facingMode === 'environment' ? 'user' : 'environment')}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-900/80 text-white border border-zinc-700"
            aria-label="切换前后摄像头"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>

        <div className="relative flex-1 overflow-hidden">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="h-full w-full object-cover"
          />
          {/* Live rule-of-thirds viewfinder grid */}
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/30" />
            <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/30" />
            <div className="absolute top-1/3 left-0 right-0 h-px bg-white/30" />
            <div className="absolute top-2/3 left-0 right-0 h-px bg-white/30" />
            <div className="absolute inset-6 rounded-2xl border border-[#FFE100]/40" />
          </div>
        </div>

        <div className="safe-bottom flex flex-col items-center gap-3 bg-black/90 px-6 py-6">
          <p className="text-xs text-zinc-400">对准你想用尼康 Z50 II 拍摄的场景按下快门</p>
          <button
            type="button"
            onClick={captureFromLiveStream}
            className="flex h-18 w-18 items-center justify-center rounded-full border-4 border-[#FFE100] bg-white/10 p-1.5 active:scale-95 transition"
            aria-label="拍摄现场参考图"
          >
            <span className="h-full w-full rounded-full bg-[#FFE100]" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Hidden native inputs for instant mobile OS camera & photo album */}
      <input
        ref={nativeCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => handleFileChange(e, '手机实拍现场')}
      />
      <input
        ref={albumInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleFileChange(e, '相册导入场景')}
      />

      {/* Active Camera Rig Card */}
      <button
        type="button"
        onClick={onOpenLensPicker}
        className="w-full rounded-2xl border border-zinc-800 bg-gradient-to-br from-[#161B23] to-[#10141A] p-4 text-left transition hover:border-[#FFE100]/40 active:scale-[0.99]"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFE100]/15 border border-[#FFE100]/40 text-[#FFE100]">
              <Aperture className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-white whitespace-nowrap">尼康 Z50 II</span>
                <span className="rounded bg-[#FFE100] px-1.5 py-0.5 text-[10px] font-black text-black whitespace-nowrap">
                  DX 1.5×
                </span>
              </div>
              <p className="mt-0.5 truncate text-xs text-zinc-400">
                <span className="text-zinc-200 font-medium">{selectedLens.shortName}</span>
                <span> · 等效 27-210mm · 5档VR</span>
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-0.5 whitespace-nowrap text-xs font-semibold text-[#FFE100]">
            <span>镜头档案</span>
            <ChevronRight className="h-4 w-4" />
          </div>
        </div>
      </button>

      {/* Main Hero Shutter Action Card */}
      <div className="relative overflow-hidden rounded-3xl border border-[#FFE100]/25 bg-gradient-to-b from-[#181E27] via-[#13171F] to-[#0E1117] p-5 shadow-2xl">
        <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[#FFE100]/10 blur-3xl" />

        <div className="mb-4 flex items-center gap-2">
          <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          <span className="text-xs font-semibold text-zinc-300">
            手机先拍一张踩点 → 立即教你 Z50 II 怎么构图、拧哪颗拨盘
          </span>
        </div>

        {/* Primary Capture Buttons */}
        <div className="grid grid-cols-1 gap-3">
          <button
            type="button"
            onClick={() => nativeCameraInputRef.current?.click()}
            className="group flex items-center justify-center gap-3 rounded-2xl bg-[#FFE100] px-5 py-4 text-base font-black text-black shadow-[0_8px_28px_rgba(255,225,0,0.28)] transition hover:bg-[#ffea42] active:scale-[0.98]"
          >
            <Camera className="h-5 w-5" />
            <span>立即用手机拍照分析</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => startLiveCamera('environment')}
              className="flex items-center justify-center gap-2 rounded-xl border border-zinc-700/80 bg-zinc-900/90 px-3 py-3 text-xs font-semibold text-zinc-100 transition hover:border-zinc-500 active:scale-[0.98]"
            >
              <Video className="h-4 w-4 text-[#FFE100]" />
              <span>实时取景器拍摄</span>
            </button>
            <button
              type="button"
              onClick={() => albumInputRef.current?.click()}
              className="flex items-center justify-center gap-2 rounded-xl border border-zinc-700/80 bg-zinc-900/90 px-3 py-3 text-xs font-semibold text-zinc-100 transition hover:border-zinc-500 active:scale-[0.98]"
            >
              <ImagePlus className="h-4 w-4 text-sky-400" />
              <span>从手机相册选图</span>
            </button>
          </div>
        </div>

        {cameraError && (
          <p className="mt-3 rounded-lg bg-amber-500/15 px-3 py-2 text-[11px] text-amber-200 border border-amber-500/30">
            {cameraError}
          </p>
        )}

        {/* Quick 3-step explanation */}
        <div className="mt-5 grid grid-cols-3 gap-2 border-t border-zinc-800/80 pt-4 text-center">
          <div className="rounded-xl bg-black/30 p-2">
            <div className="text-[11px] font-bold text-[#FFE100]">1. 手机踩点</div>
            <div className="mt-0.5 text-[10px] text-zinc-400">识别光线与主体</div>
          </div>
          <div className="rounded-xl bg-black/30 p-2">
            <div className="text-[11px] font-bold text-[#FFE100]">2. 焦段构图框</div>
            <div className="mt-0.5 text-[10px] text-zinc-400">标出最佳取景</div>
          </div>
          <div className="rounded-xl bg-black/30 p-2">
            <div className="text-[11px] font-bold text-[#FFE100]">3. Z50 II 调参</div>
            <div className="mt-0.5 text-[10px] text-zinc-400">高亮机身拨盘</div>
          </div>
        </div>
      </div>

      {/* Offline Demo Scene Practice Gallery */}
      <div>
        <div className="mb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-[#FFE100]" />
            <h2 className="text-sm font-bold text-zinc-100">室内练习 · 精选实战场景样片</h2>
          </div>
          <span className="text-[11px] text-zinc-500">点击即刻体验教学</span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {DEMO_SCENES.map((scene) => (
            <button
              key={scene.id}
              type="button"
              onClick={() => {
                const fullUrl = renderDemoSceneToDataUrl(scene.id, 720, 540);
                onImageCaptured(fullUrl, scene.hintScene, scene.title);
              }}
              className="group overflow-hidden rounded-2xl border border-zinc-800 bg-[#13171E] text-left transition hover:border-[#FFE100]/60 active:scale-[0.98]"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-zinc-900">
                {demoThumbnails[scene.id] && (
                  <img
                    src={demoThumbnails[scene.id]}
                    alt={scene.title}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                <div className="absolute bottom-2 left-2.5 right-2">
                  <div className="text-xs font-bold text-white">{scene.title}</div>
                  <div className="text-[10px] text-zinc-300">{scene.subtitle}</div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
