import React from 'react';
import { Bookmark, Trash2, Clock, Camera } from 'lucide-react';
import type { SavedSpotRecord } from '../types/camera';

interface SpotHistoryViewProps {
  records: SavedSpotRecord[];
  onDelete: (id: string) => void;
  onLoadRecord: (record: SavedSpotRecord) => void;
  onGoCapture: () => void;
}

export const SpotHistoryView: React.FC<SpotHistoryViewProps> = ({
  records,
  onDelete,
  onLoadRecord,
  onGoCapture,
}) => {
  if (records.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-zinc-800 bg-[#12161D] px-6 py-14 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-900 text-zinc-500 border border-zinc-800">
          <Bookmark className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-sm font-bold text-zinc-200">还没有收藏的机位记录</h3>
        <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-zinc-500">
          每次用手机拍完场景并生成尼康 Z50 II 参数后，点右上角「收藏」，就能把机位构图和参数配方永久保存在手机里。
        </p>
        <button
          type="button"
          onClick={onGoCapture}
          className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-[#FFE100] px-4 py-2.5 text-xs font-black text-black"
        >
          <Camera className="h-4 w-4" />
          去拍第一个机位
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-white">我的机位与参数记录本</h2>
          <p className="text-[11px] text-zinc-400">共收藏 {records.length} 个 Z50 II 实拍机位方案（离线保存在本机）</p>
        </div>
      </div>

      <div className="space-y-2.5">
        {records.map((rec) => (
          <div
            key={rec.id}
            className="overflow-hidden rounded-2xl border border-zinc-800 bg-[#12161D] transition hover:border-zinc-700"
          >
            <div className="flex gap-3 p-3">
              <button
                type="button"
                onClick={() => onLoadRecord(rec)}
                className="h-22 w-24 shrink-0 overflow-hidden rounded-xl bg-zinc-900 border border-zinc-800"
              >
                <img src={rec.thumbnailDataUrl} alt={rec.spotTitle} className="h-full w-full object-cover" />
              </button>

              <div className="min-w-0 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onLoadRecord(rec)}
                      className="truncate text-left text-sm font-bold text-white hover:text-[#FFE100]"
                    >
                      {rec.spotTitle}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(rec.id)}
                      className="shrink-0 rounded-lg p-1 text-zinc-500 hover:bg-rose-500/15 hover:text-rose-400"
                      aria-label="删除记录"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-[11px] text-zinc-400">{rec.headlineZh}</p>
                </div>

                <div className="mt-2 space-y-1">
                  <div className="flex flex-wrap gap-1 font-telemetry text-[10px]">
                    <span className="rounded bg-[#FFE100] px-1.5 py-0.5 font-black text-black">{rec.mode}档</span>
                    <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-200">{rec.focalLengthMm}mm</span>
                    <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-200">f/{rec.aperture}</span>
                    <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-sky-300">{rec.shutterLabel}</span>
                    <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-emerald-300">ISO {rec.iso}</span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-zinc-500">
                    <span className="truncate">{rec.lensShortName} · {rec.pictureControl}</span>
                    <span className="inline-flex shrink-0 items-center gap-0.5">
                      <Clock className="h-2.5 w-2.5" />
                      {new Date(rec.timestamp).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
