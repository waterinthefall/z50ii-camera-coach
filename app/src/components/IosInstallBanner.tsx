import React, { useMemo, useState } from 'react';
import { CheckCircle2, PlusSquare, Share, Smartphone, WifiOff, X } from 'lucide-react';

interface IosInstallBannerProps {
  onOpenDetails?: () => void;
}

export const IosInstallBanner: React.FC<IosInstallBannerProps> = () => {
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem('z50ii_ios_banner_dismissed') === '1';
    } catch {
      return false;
    }
  });
  const [expanded, setExpanded] = useState(false);

  const env = useMemo(() => {
    const ua = navigator.userAgent || '';
    const isIos = /iPhone|iPad|iPod/i.test(ua);
    const isStandalone =
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone) ||
      window.matchMedia('(display-mode: standalone)').matches;
    const isHttps = window.location.protocol === 'https:' || window.location.hostname === 'localhost';
    const isInAppBrowser = /MicroMessenger|QQ\/|Weibo|DingTalk/i.test(ua);
    return { isIos, isStandalone, isHttps, isInAppBrowser };
  }, []);

  if (dismissed || env.isStandalone) return null;

  return (
    <div className="mb-3 rounded-2xl border border-[#FFE100]/35 bg-gradient-to-r from-[#191E28] to-[#12161E] p-3 shadow-lg">
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFE100]/15 text-[#FFE100] border border-[#FFE100]/40">
            <Smartphone className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-white">
              {env.isInAppBrowser
                ? '请点右上角 ··· 选择「在 Safari 中打开」'
                : '把「Z50 II 导师」变成 iPhone 独立全屏 App'}
            </div>
            <div className="mt-0.5 text-[11px] text-zinc-400">
              {env.isHttps
                ? '点 Safari 底部「分享」→「添加到主屏幕」，断网也能用'
                : '点此查看 2 步安装到桌面方法（含脱机使用说明）'}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setDismissed(true);
            try {
              sessionStorage.setItem('z50ii_ios_banner_dismissed', '1');
            } catch {
              // ignore
            }
          }}
          className="rounded-lg p-1 text-zinc-500 hover:text-zinc-200"
          aria-label="关闭安装提示"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {expanded && (
        <div className="mt-3 space-y-2 border-t border-zinc-800 pt-2.5 text-[11px] text-zinc-300">
          {env.isInAppBrowser && (
            <div className="rounded-xl bg-amber-500/15 border border-amber-500/35 px-3 py-2 text-amber-200">
              微信/QQ 内置浏览器不支持添加到桌面！请先点右上角 <strong>···</strong> 选择 <strong>在 Safari 浏览器中打开</strong>。
            </div>
          )}

          <div className="flex items-center gap-2 rounded-xl bg-black/35 px-3 py-2">
            <Share className="h-4 w-4 shrink-0 text-sky-400" />
            <span>
              <strong>第 1 步</strong>：点击 Safari 底部中间的「分享」按钮（带向上箭头的方框）。
            </span>
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-black/35 px-3 py-2">
            <PlusSquare className="h-4 w-4 shrink-0 text-[#FFE100]" />
            <span>
              <strong>第 2 步</strong>：向上滑动菜单，点击「<strong>添加到主屏幕</strong>」→ 右上角「添加」。
            </span>
          </div>

          {env.isHttps ? (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-3 py-2 text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>当前已是 HTTPS 安全地址，已自动开启离线缓存，添加到桌面后没网、关电脑也能打开！</span>
            </div>
          ) : (
            <div className="flex items-start gap-2 rounded-xl bg-zinc-900/90 border border-zinc-700/70 px-3 py-2 text-zinc-300">
              <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span>
                提示：当前为局域网 HTTP 模式（需电脑开着服务）。如需<strong>关掉电脑/出门无网也能永久打开</strong>，将电脑里的 <code className="text-[#FFE100]">dist</code> 文件夹部署到免费 HTTPS 托管（如 Cloudflare Pages / Netlify / GitHub Pages）再添加到主屏幕即可。
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
