import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Bookmark, Camera, Settings, SlidersHorizontal } from 'lucide-react';
import { BodyExplorer } from './components/BodyExplorer';
import { CameraCaptureSheet } from './components/CameraCaptureSheet';
import { CoachingResultView } from './components/CoachingResultView';
import { ExposureSimulator } from './components/ExposureSimulator';
import { IosInstallBanner } from './components/IosInstallBanner';
import { SettingsModal } from './components/SettingsModal';
import { SpotHistoryView } from './components/SpotHistoryView';
import { USER_PRIMARY_LENS } from './data/z50ii';
import { analyzeImageFromUrl, compressImageDataUrl } from './engine/imageAnalyzer';
import { generateZ50IIRecommendation } from './engine/photoCoach';
import type {
  ImageAnalysisMetrics,
  NikonLens,
  SavedSpotRecord,
  SceneCategory,
  ShootingIntent,
  VisionApiSettings,
} from './types/camera';

type AppTab = 'coach' | 'simulator' | 'body' | 'history';

const STORAGE_KEYS = {
  lensId: 'z50ii_coach_lens_id',
  history: 'z50ii_coach_history_v1',
  vision: 'z50ii_coach_vision_v1',
};

const DEFAULT_VISION_SETTINGS: VisionApiSettings = {
  enabled: false,
  provider: 'openai_compat',
  baseUrl: 'https://api.openai.com/v1',
  apiKey: '',
  model: 'gpt-4o-mini',
};

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('coach');

  // Dedicated Nikon Z50 II + NIKKOR Z DX 18-140mm f/3.5-6.3 VR lens
  const selectedLens: NikonLens = USER_PRIMARY_LENS;

  // Captured image & CV metrics
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [spotLabel, setSpotLabel] = useState<string>('手机现场踩点');
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<ImageAnalysisMetrics | null>(null);

  // User scene & creative intent
  const [selectedScene, setSelectedScene] = useState<SceneCategory>('auto');
  const [selectedIntent, setSelectedIntent] = useState<ShootingIntent>('balanced');
  const [currentSavedId, setCurrentSavedId] = useState<string | null>(null);

  // Saved spot history
  const [history, setHistory] = useState<SavedSpotRecord[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.history);
      return raw ? (JSON.parse(raw) as SavedSpotRecord[]) : [];
    } catch {
      return [];
    }
  });

  // Optional Vision AI settings
  const [visionSettings, setVisionSettings] = useState<VisionApiSettings>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.vision);
      return raw ? { ...DEFAULT_VISION_SETTINGS, ...JSON.parse(raw) } : DEFAULT_VISION_SETTINGS;
    } catch {
      return DEFAULT_VISION_SETTINGS;
    }
  });

  // Settings / Lens modal
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'lens' | 'ai'>('lens');

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.lensId, selectedLens.id);
  }, [selectedLens]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history.slice(0, 24)));
    } catch {
      // Ignore quota exceeded on very small storage
    }
  }, [history]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.vision, JSON.stringify(visionSettings));
  }, [visionSettings]);

  const recommendation = useMemo(() => {
    if (!metrics) return null;
    return generateZ50IIRecommendation(metrics, selectedLens, selectedScene, selectedIntent);
  }, [metrics, selectedLens, selectedScene, selectedIntent]);

  const handleImageCaptured = async (
    dataUrl: string,
    hintScene: SceneCategory = 'auto',
    label = '手机实拍现场'
  ) => {
    setCapturedImage(dataUrl);
    setSpotLabel(label);
    setSelectedScene(hintScene);
    setSelectedIntent('balanced');
    setCurrentSavedId(null);
    setAnalyzeError(null);
    setAnalyzing(true);
    setActiveTab('coach');

    try {
      const analyzed = await analyzeImageFromUrl(dataUrl);
      setMetrics(analyzed);
    } catch (err) {
      setAnalyzeError(err instanceof Error ? err.message : '分析失败，请换一张图片重试');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveSpot = async () => {
    if (!capturedImage || !recommendation) return;
    if (currentSavedId) return;
    try {
      const thumb = await compressImageDataUrl(capturedImage, 360, 0.72);
      const id = `spot-${Date.now()}`;
      const record: SavedSpotRecord = {
        id,
        timestamp: Date.now(),
        spotTitle: `${spotLabel} · ${recommendation.sceneLabelZh.split(' ')[0]}`,
        thumbnailDataUrl: thumb,
        sceneLabelZh: recommendation.sceneLabelZh,
        lensShortName: recommendation.lens.shortName,
        mode: recommendation.mode,
        focalLengthMm: recommendation.focalLengthMm,
        aperture: recommendation.aperture,
        shutterLabel: recommendation.shutterLabel,
        iso: recommendation.iso,
        pictureControl: recommendation.pictureControl,
        headlineZh: recommendation.composition.headlineZh,
      };
      setHistory((prev) => [record, ...prev]);
      setCurrentSavedId(id);
    } catch {
      // ignore
    }
  };

  const handleDeleteHistory = (id: string) => {
    setHistory((prev) => prev.filter((r) => r.id !== id));
    if (currentSavedId === id) setCurrentSavedId(null);
  };

  const handleLoadRecord = (record: SavedSpotRecord) => {
    handleImageCaptured(record.thumbnailDataUrl, 'auto', record.spotTitle);
  };

  return (
    <div className="min-h-dvh bg-[#0B0D10] text-zinc-100 flex justify-center">
      {/* Mobile-first app shell (max-w-md centered cleanly on desktop, edge-to-edge on phone) */}
      <div className="relative flex min-h-dvh w-full max-w-md flex-col bg-[#0B0D10] sm:border-x sm:border-zinc-900">
        {/* Top App Bar */}
        <header className="safe-top sticky top-0 z-30 flex items-center justify-between border-b border-zinc-800/80 bg-[#0B0D10]/90 px-4 py-3 backdrop-blur-xl">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFE100] font-telemetry text-xs font-black text-black shadow-[0_0_16px_rgba(255,225,0,0.3)]">
              Z50II
            </div>
            <div>
              <h1 className="text-sm font-black tracking-tight text-white">Z50 II 拍景导师</h1>
              <p className="text-[10px] text-zinc-400">手机踩点 · 构图焦段与调参教学</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setSettingsTab('lens');
              setSettingsOpen(true);
            }}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/90 text-zinc-300 hover:border-[#FFE100]/50 hover:text-[#FFE100] transition"
            aria-label="镜头与 AI 设置"
          >
            <Settings className="h-4 w-4" />
          </button>
        </header>

        {/* Main Scrollable Viewport */}
        <main className="flex-1 px-4 pt-4 pb-24">
          {activeTab === 'coach' && (
            <>
              <IosInstallBanner />
              {!capturedImage ? (
                <CameraCaptureSheet
                  selectedLens={selectedLens}
                  onOpenLensPicker={() => {
                    setSettingsTab('lens');
                    setSettingsOpen(true);
                  }}
                  onImageCaptured={handleImageCaptured}
                />
              ) : analyzing ? (
                <div className="flex flex-col items-center justify-center rounded-3xl border border-zinc-800 bg-[#12161D] px-6 py-16 text-center">
                  <div className="h-12 w-12 animate-spin rounded-full border-4 border-zinc-800 border-t-[#FFE100]" />
                  <h3 className="mt-4 text-sm font-bold text-white">正在分析现场光线、构图与主体…</h3>
                  <p className="mt-1 text-xs text-zinc-400">
                    计算尼康 Z50 II + {selectedLens.shortName} 最佳参数中
                  </p>
                </div>
              ) : analyzeError || !metrics || !recommendation ? (
                <div className="rounded-2xl border border-rose-500/30 bg-rose-950/20 p-5 text-center space-y-3">
                  <p className="text-xs text-rose-200">{analyzeError || '分析异常'}</p>
                  <button
                    type="button"
                    onClick={() => setCapturedImage(null)}
                    className="rounded-xl bg-[#FFE100] px-4 py-2 text-xs font-black text-black"
                  >
                    返回重新拍摄
                  </button>
                </div>
              ) : (
                <CoachingResultView
                  imageSrc={capturedImage}
                  spotLabel={spotLabel}
                  metrics={metrics}
                  recommendation={recommendation}
                  selectedLens={selectedLens}
                  selectedScene={selectedScene}
                  selectedIntent={selectedIntent}
                  visionSettings={visionSettings}
                  isSaved={Boolean(currentSavedId)}
                  onSceneChange={setSelectedScene}
                  onIntentChange={setSelectedIntent}
                  onOpenLensPicker={() => {
                    setSettingsTab('lens');
                    setSettingsOpen(true);
                  }}
                  onOpenSettings={() => {
                    setSettingsTab('ai');
                    setSettingsOpen(true);
                  }}
                  onReshoot={() => {
                    setCapturedImage(null);
                    setMetrics(null);
                  }}
                  onSaveSpot={handleSaveSpot}
                />
              )}
            </>
          )}

          {activeTab === 'simulator' && (
            <ExposureSimulator
              lens={selectedLens}
              onOpenLensPicker={() => {
                setSettingsTab('lens');
                setSettingsOpen(true);
              }}
            />
          )}

          {activeTab === 'body' && <BodyExplorer />}

          {activeTab === 'history' && (
            <SpotHistoryView
              records={history}
              onDelete={handleDeleteHistory}
              onLoadRecord={handleLoadRecord}
              onGoCapture={() => {
                setCapturedImage(null);
                setActiveTab('coach');
              }}
            />
          )}
        </main>

        {/* Bottom Mobile Tab Bar */}
        <nav className="safe-bottom fixed bottom-0 left-1/2 z-30 w-full max-w-md -translate-x-1/2 border-t border-zinc-800/90 bg-[#0D1016]/95 px-2 pt-2 backdrop-blur-xl">
          <div className="grid grid-cols-4 gap-1">
            {[
              { id: 'coach' as const, label: '拍景指导', icon: Camera },
              { id: 'simulator' as const, label: '调参实验', icon: SlidersHorizontal },
              { id: 'body' as const, label: 'Z50 II机身', icon: BookOpen },
              { id: 'history' as const, label: '机位记录', icon: Bookmark, badge: history.length },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 transition ${
                    active ? 'text-[#FFE100]' : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  <Icon className={`h-5 w-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
                  <span className="text-[10px] font-bold">{item.label}</span>
                  {item.badge ? (
                    <span className="absolute right-3 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FFE100] px-1 text-[9px] font-black text-black">
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Lens & Vision AI Settings Modal */}
        <SettingsModal
          open={settingsOpen}
          initialTab={settingsTab}
          selectedLens={selectedLens}
          visionSettings={visionSettings}
          onSaveVisionSettings={setVisionSettings}
          onClose={() => setSettingsOpen(false)}
        />
      </div>
    </div>
  );
}

export default App;
