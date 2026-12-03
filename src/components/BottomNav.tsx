import React, { useState } from 'react';
import {
  Flame,
  Store,
  Tag,
  Bookmark,
  MoreHorizontal,
  Gift,
  Settings,
  PiggyBank,
  X,
  ArrowUpDown,
  TreePine
} from 'lucide-react';

interface BottomNavProps {
  activeTab: string;
  onTabChange: (tab: any) => void;
  savedCount: number;
  onOpenPrivacySettings?: () => void;
  onOpenSavingsTracker?: () => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onTabChange,
  savedCount,
  onOpenPrivacySettings,
  onOpenSavingsTracker
}) => {
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  return (
    <>
      {/* More Options Sheet */}
      {showMoreMenu && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs md:hidden"
          onClick={() => setShowMoreMenu(false)}
        >
          <div
            className="absolute bottom-[70px] inset-x-3 bg-[#101625] border border-[#263452] rounded-2xl p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-1 pb-2.5 mb-3 border-b border-[#1e283e]">
              <span className="text-sm font-bold text-white">More Destinations</span>
              <button
                type="button"
                aria-label="Close more menu"
                onClick={() => setShowMoreMenu(false)}
                className="text-slate-400 hover:text-white p-1.5 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setShowMoreMenu(false);
                  onTabChange('christmas');
                }}
                className={`min-h-[56px] p-3 rounded-xl border flex items-center gap-2.5 text-left transition-colors ${
                  activeTab === 'christmas'
                    ? 'bg-red-500/20 text-red-100 border-red-400/50 font-bold'
                    : 'bg-[#151d30] text-slate-200 border-[#25324e] hover:bg-[#1c2640]'
                }`}
              >
                <TreePine className="w-5 h-5 text-red-300 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-bold">Christmas</div>
                  <div className="text-xs text-slate-400 truncate">25 Days til Xmas</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowMoreMenu(false);
                  onTabChange('saved');
                }}
                className={`min-h-[56px] p-3 rounded-xl border flex items-center gap-2.5 text-left transition-colors ${
                  activeTab === 'saved'
                    ? 'bg-blue-600/20 text-blue-200 border-blue-400/50 font-bold'
                    : 'bg-[#151d30] text-slate-200 border-[#25324e] hover:bg-[#1c2640]'
                }`}
              >
                <Bookmark className="w-5 h-5 text-blue-400 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold flex items-center justify-between gap-1">
                    <span className="truncate">Saved</span>
                    {savedCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-blue-600 text-white text-xs font-bold">
                        {savedCount}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-400 truncate">Lists &amp; Alerts</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowMoreMenu(false);
                  onTabChange('free');
                }}
                className={`min-h-[56px] p-3 rounded-xl border flex items-center gap-2.5 text-left transition-colors ${
                  activeTab === 'free'
                    ? 'bg-blue-600/20 text-blue-200 border-blue-400/50 font-bold'
                    : 'bg-[#151d30] text-slate-200 border-[#25324e] hover:bg-[#1c2640]'
                }`}
              >
                <Gift className="w-5 h-5 text-sky-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-bold">Freebies</div>
                  <div className="text-xs text-slate-400 truncate">$0 Offers</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowMoreMenu(false);
                  onTabChange('penny');
                }}
                className={`min-h-[56px] p-3 rounded-xl border flex items-center gap-2.5 text-left transition-colors ${
                  activeTab === 'penny'
                    ? 'bg-amber-500/20 text-amber-200 border-amber-400/50 font-bold'
                    : 'bg-[#151d30] text-slate-200 border-[#25324e] hover:bg-[#1c2640]'
                }`}
              >
                <span className="w-5 h-5 rounded-full border border-amber-400/60 font-black text-xs flex items-center justify-center font-mono text-amber-300 shrink-0">
                  1¢
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-bold">Penny List</div>
                  <div className="text-xs text-slate-400 truncate">1¢ Clearance</div>
                </div>
              </button>

              {onOpenSavingsTracker && (
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    onOpenSavingsTracker();
                  }}
                  className={`min-h-[56px] p-3 rounded-xl border flex items-center gap-2.5 text-left transition-colors ${
                    activeTab === 'savings'
                      ? 'bg-blue-600/20 text-blue-200 border-blue-400/50 font-bold'
                      : 'bg-[#151d30] text-slate-200 border-[#25324e] hover:bg-[#1c2640]'
                  }`}
                >
                  <PiggyBank className="w-5 h-5 text-sky-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-bold">Savings</div>
                    <div className="text-xs text-slate-400 truncate">Your Tracker</div>
                  </div>
                </button>
              )}

              {onOpenPrivacySettings && (
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    onOpenPrivacySettings();
                  }}
                  className="col-span-2 min-h-[48px] p-3 rounded-xl border bg-[#151d30] text-slate-200 border-[#25324e] hover:bg-[#1c2640] flex items-center justify-center gap-2 text-sm font-bold transition-colors"
                >
                  <Settings className="w-4 h-4 text-slate-400" />
                  <span>Settings &amp; Hidden Deals</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 5-Item Thumb-Friendly Mobile Bottom Navigation */}
      <nav
        id="mobile-bottom-navigation"
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0b101d]/95 backdrop-blur-lg border-t border-[#1e283e] px-1.5 pt-1.5 flex items-center justify-around safe-area-bottom shadow-2xl"
      >
        <button
          id="nav-tab-deals"
          type="button"
          onClick={() => onTabChange('deals')}
          className={`min-h-[48px] min-w-[58px] flex flex-col items-center justify-center gap-1 py-1 px-2 rounded-xl transition-colors ${
            activeTab === 'deals' || activeTab === 'home'
              ? 'text-blue-400 font-bold'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Flame className="w-5 h-5" />
          <span className="text-xs leading-none">Deals</span>
        </button>

        <button
          id="nav-tab-promocodes"
          type="button"
          onClick={() => onTabChange('promocodes')}
          className={`min-h-[48px] min-w-[58px] flex flex-col items-center justify-center gap-1 py-1 px-2 rounded-xl transition-colors ${
            activeTab === 'promocodes' ? 'text-blue-400 font-bold' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Tag className="w-5 h-5" />
          <span className="text-xs leading-none">Codes</span>
        </button>

        <button
          id="nav-tab-pricefinder"
          type="button"
          onClick={() => onTabChange('pricefinder')}
          className={`min-h-[48px] min-w-[58px] flex flex-col items-center justify-center gap-1 py-1 px-2 rounded-xl transition-colors ${
            activeTab === 'pricefinder' ? 'text-blue-400 font-bold' : 'text-slate-400 hover:text-white'
          }`}
        >
          <ArrowUpDown className="w-5 h-5" />
          <span className="text-xs leading-none">Prices</span>
        </button>

        <button
          id="nav-tab-stores"
          type="button"
          onClick={() => onTabChange('stores')}
          className={`min-h-[48px] min-w-[58px] flex flex-col items-center justify-center gap-1 py-1 px-2 rounded-xl transition-colors ${
            activeTab === 'stores' ? 'text-blue-400 font-bold' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Store className="w-5 h-5" />
          <span className="text-xs leading-none">Stores</span>
        </button>

        <button
          id="nav-tab-more"
          type="button"
          onClick={() => setShowMoreMenu(!showMoreMenu)}
          className={`min-h-[48px] min-w-[58px] flex flex-col items-center justify-center gap-1 py-1 px-2 rounded-xl transition-colors ${
            activeTab === 'free' || activeTab === 'penny' || activeTab === 'saved' || activeTab === 'savings' || activeTab === 'christmas' || showMoreMenu
              ? 'text-blue-400 font-bold'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <MoreHorizontal className="w-5 h-5" />
          <span className="text-xs leading-none">More</span>
        </button>
      </nav>
    </>
  );
};
