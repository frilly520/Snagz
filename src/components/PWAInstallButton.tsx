import React, { useState } from 'react';
import { Download, Share, PlusSquare, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { SnagzSymbol } from './SnagzLogo';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // If already running as an installed PWA, hide the button
  if (isInstalled) {
    return null;
  }

  // Chromium / Android / Desktop flow
  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        id="snagz-install-app-btn"
        className={`flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold transition shadow-sm ${
          compact ? 'px-3 py-2 text-xs' : 'px-3.5 py-2 text-sm'
        }`}
        title="Install SNAGZ App to your device"
      >
        <Download className="w-3.5 h-3.5" />
        <span>Install SNAGZ</span>
      </button>
    );
  }

  // iOS Safari flow (beforeinstallprompt is not supported by WebKit)
  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          id="snagz-install-ios-btn"
          className="flex items-center gap-1.5 rounded-xl border border-blue-500/40 bg-blue-950/40 hover:bg-blue-900/50 px-3 py-2 text-xs font-bold text-sky-200 transition"
          title="Install SNAGZ on iPhone/iPad"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Get App</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl bg-[#111726] border border-[#263452] p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <SnagzSymbol size={40} />
                  <div>
                    <h3 className="text-base font-bold text-white">Install SNAGZ</h3>
                    <p className="text-xs text-slate-400">Find it. Save it. Snag it.</p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Close install guide"
                  onClick={() => setShowIOSGuide(false)}
                  className="text-slate-400 hover:text-white p-1.5 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3 text-sm text-slate-200 bg-[#0b101d] p-4 rounded-xl border border-[#222d44]">
                <div className="flex items-center gap-2.5">
                  <div className="w-6 h-6 rounded-md bg-[#1a243b] flex items-center justify-center font-bold text-white shrink-0">1</div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span>Tap the Safari</span>
                    <Share className="w-4 h-4 text-sky-400 inline shrink-0" />
                    <span><strong>Share</strong> button below.</span>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="w-6 h-6 rounded-md bg-[#1a243b] flex items-center justify-center font-bold text-white shrink-0">2</div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span>Scroll and choose</span>
                    <PlusSquare className="w-4 h-4 text-sky-400 inline shrink-0" />
                    <span><strong>Add to Home Screen</strong>.</span>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="w-6 h-6 rounded-md bg-[#1a243b] flex items-center justify-center font-bold text-white shrink-0">3</div>
                  <span>Launch directly from your home screen for instant deals.</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-500 py-2.5 text-sm font-bold text-white transition"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
