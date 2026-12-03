import React, { useState } from 'react';
import { 
  Search, 
  MapPin, 
  Bell, 
  PiggyBank, 
  SlidersHorizontal,
  X,
  Store as StoreIcon,
  Gift, 
  Bookmark, 
  Sparkles, 
  Flame, 
  MoreVertical, 
  Calculator, 
  Camera, 
  ScanBarcode, 
  Puzzle, 
  Settings, 
  ShieldAlert, 
  Globe,
  Tag,
  EyeOff,
  ArrowUpDown,
  TreePine
} from 'lucide-react';
import { NaturalSearchIntent, SupportedCurrency } from '../types';
import { SnagzLogo } from './SnagzLogo';
import { ZigAvatar } from './ZigMascot';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit: (q: string) => void;
  naturalIntent: NaturalSearchIntent | null;
  onClearNaturalIntent: () => void;
  currentLocation: { zip: string; city: string; state: string };
  onOpenLocationPicker: () => void;
  onOpenCalculator: () => void;
  onOpenReceiptScanner: () => void;
  onOpenBarcodeScanner: () => void;
  onOpenExtensionModal: () => void;
  onOpenAiAssistant: () => void;
  onOpenAdmin: () => void;
  isAdminActive: boolean;
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  categories: { name: string; count: number }[];
  sortOption: string;
  onSortChange: (sort: string) => void;
  freeOnly: boolean;
  onToggleFreeOnly: () => void;
  expiringOnly: boolean;
  onToggleExpiringOnly: () => void;
  onOpenAlertsDrawer: () => void;
  alertsCount?: number;
  onOpenSavingsTracker: () => void;
  onOpenPrivacySettings: () => void;
  channelFilter: string;
  onChannelFilterChange: (channel: string) => void;
  currency: SupportedCurrency;
  activeNavTab?: string;
  onNavigateTab?: (tab: any) => void;
  hiddenDealsCount?: number;
}

export const Header: React.FC<HeaderProps> = ({
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  naturalIntent,
  onClearNaturalIntent,
  currentLocation,
  onOpenLocationPicker,
  onOpenCalculator,
  onOpenReceiptScanner,
  onOpenBarcodeScanner,
  onOpenExtensionModal,
  onOpenAiAssistant,
  onOpenAdmin,
  isAdminActive,
  sortOption,
  onSortChange,
  onOpenAlertsDrawer,
  alertsCount = 0,
  onOpenSavingsTracker,
  onOpenPrivacySettings,
  channelFilter,
  onChannelFilterChange,
  activeNavTab = 'home',
  onNavigateTab,
  hiddenDealsCount = 0
}) => {
  const [showToolsMenu, setShowToolsMenu] = useState(false);
  const toolsRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!showToolsMenu) return;
    const handleOutside = (e: MouseEvent) => {
      if (toolsRef.current && !toolsRef.current.contains(e.target as Node)) {
        setShowToolsMenu(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowToolsMenu(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [showToolsMenu]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      onSearchSubmit(searchQuery);
    }
  };

  // Core Destinations
  const primaryNavDestinations: {
    id: 'deals' | 'promocodes' | 'pricefinder' | 'stores' | 'free' | 'penny' | 'saved' | 'christmas';
    label: string;
    icon: React.ReactNode;
    isPenny?: boolean;
    isChristmas?: boolean;
  }[] = [
    { id: 'deals', label: 'Deals', icon: <Flame className="w-4 h-4" /> },
    { id: 'christmas', label: 'Christmas', icon: <TreePine className="w-4 h-4" />, isChristmas: true },
    { id: 'promocodes', label: 'Promo Codes', icon: <Tag className="w-4 h-4" /> },
    { id: 'pricefinder', label: 'Price Finder', icon: <ArrowUpDown className="w-4 h-4" /> },
    { id: 'stores', label: 'Stores', icon: <StoreIcon className="w-4 h-4" /> },
    { id: 'free', label: 'Freebies', icon: <Gift className="w-4 h-4" /> },
    { id: 'penny', label: 'Penny List', icon: <span className="w-4 h-4 rounded-full bg-amber-400/20 text-amber-300 font-bold text-[10px] flex items-center justify-center font-mono border border-amber-400/50">1¢</span>, isPenny: true },
    { id: 'saved', label: 'Saved', icon: <Bookmark className="w-4 h-4" /> },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#0b101d]/95 backdrop-blur-md border-b border-[#1e283e] transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Top Header Row: Logo, Responsive Search, Clean Right Actions */}
        <div className="flex flex-wrap md:flex-nowrap items-center justify-between gap-x-3 gap-y-2.5 md:gap-5 py-2.5 md:py-3">
          {/* Brand Logo -> Navigates to Home */}
          <div className="order-1 shrink-0">
            <SnagzLogo
              onClick={() => onNavigateTab?.('home')}
              showTagline={false}
              size="md"
            />
          </div>

          {/* Search Bar: Inline on Desktop, Full-Width Row 2 on Mobile (non-home tabs) */}
          <div
            className={`order-3 md:order-2 w-full md:w-auto md:flex-1 md:max-w-xl ${
              activeNavTab === 'home' ? 'hidden md:block' : 'block'
            }`}
          >
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
              <input
                id="main-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Search deals, stores, or promo codes..."
                className="w-full min-h-[42px] pl-10 pr-24 py-2 rounded-xl bg-[#121829] border border-[#24304a] hover:border-[#34466b] focus:border-blue-500 text-sm sm:text-base text-slate-100 placeholder-slate-400 focus:outline-none transition-colors"
              />
              {searchQuery ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    onSearchChange('');
                    onClearNaturalIntent();
                  }}
                  className="absolute right-[74px] text-slate-400 hover:text-white p-1.5"
                >
                  <X className="w-4 h-4" />
                </button>
              ) : null}
              <button
                id="btn-search-ai"
                type="button"
                onClick={() => onSearchSubmit(searchQuery)}
                className="absolute right-1.5 min-h-[34px] px-3.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-bold transition-all active:scale-95"
              >
                Search
              </button>
            </div>
          </div>

          {/* Right Action Icons */}
          <div className="order-2 md:order-3 flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              id="btn-open-assistant-secondary"
              type="button"
              onClick={onOpenAiAssistant}
              title="Ask ZIG AI Deal Assistant"
              className="hidden sm:inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl bg-[#121829] hover:bg-[#1a243d] border border-blue-500/35 text-xs sm:text-sm font-bold text-slate-200 hover:text-white transition-colors"
            >
              <ZigAvatar size={20} expression="confident" />
              <span className="text-sky-300">Ask ZIG</span>
            </button>

            <button
              id="btn-open-location"
              type="button"
              onClick={onOpenLocationPicker}
              title={`Location: ${currentLocation.city}, ${currentLocation.state} (${currentLocation.zip})`}
              className="hidden lg:flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl bg-[#121829] hover:bg-[#1a243d] border border-[#24304a] text-xs sm:text-sm text-slate-200 hover:text-white transition-colors"
            >
              <MapPin className="w-4 h-4 text-sky-400" />
              <span>{currentLocation.city}, {currentLocation.state}</span>
            </button>

            <button
              id="btn-open-price-alerts-header"
              type="button"
              onClick={onOpenAlertsDrawer}
              title="Price Drop Alerts"
              aria-label="Price Drop Alerts"
              className="relative min-w-[40px] min-h-[40px] p-2 rounded-xl bg-[#121829] hover:bg-[#1a243d] border border-[#24304a] text-slate-200 hover:text-white flex items-center justify-center transition-colors"
            >
              <Bell className="w-4 h-4" />
              {alertsCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center">
                  {alertsCount}
                </span>
              )}
            </button>

            <button
              id="btn-open-settings-header"
              type="button"
              onClick={onOpenPrivacySettings}
              title="Settings & Hidden Deals"
              aria-label="Settings and Hidden Deals"
              className="hidden sm:flex relative min-w-[40px] min-h-[40px] p-2 rounded-xl bg-[#121829] hover:bg-[#1a243d] border border-[#24304a] text-slate-200 hover:text-white items-center justify-center transition-colors"
            >
              <Settings className="w-4 h-4" />
              {hiddenDealsCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-slate-950 text-[11px] font-black flex items-center justify-center">
                  {hiddenDealsCount}
                </span>
              )}
            </button>

            {/* Tools Menu */}
            <div className="relative" ref={toolsRef}>
              <button
                type="button"
                onClick={() => setShowToolsMenu(!showToolsMenu)}
                title="More Tools"
                aria-label="More Tools"
                aria-expanded={showToolsMenu}
                className="min-w-[40px] min-h-[40px] p-2 rounded-xl bg-[#121829] hover:bg-[#1a243d] border border-[#24304a] text-slate-200 hover:text-white flex items-center justify-center transition-colors"
              >
                <MoreVertical className="w-4 h-4" />
              </button>

              {showToolsMenu && (
                <div
                  className="absolute right-0 mt-2 w-60 rounded-2xl bg-[#0f1525] border border-[#263452] shadow-2xl py-1.5 z-50 text-sm text-slate-200"
                  onClick={() => setShowToolsMenu(false)}
                >
                  <button
                    type="button"
                    onClick={onOpenSavingsTracker}
                    className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-[#19233b] text-left transition-colors font-medium"
                  >
                    <PiggyBank className="w-4 h-4 text-sky-400" />
                    <span>Savings Tracker</span>
                  </button>

                  <button
                    type="button"
                    onClick={onOpenCalculator}
                    className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-[#19233b] text-left transition-colors font-medium"
                  >
                    <Calculator className="w-4 h-4 text-blue-400" />
                    <span>Stacking Calculator</span>
                  </button>

                  <button
                    type="button"
                    onClick={onOpenReceiptScanner}
                    className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-[#19233b] text-left transition-colors font-medium"
                  >
                    <Camera className="w-4 h-4 text-sky-400" />
                    <span>AI Receipt Scanner</span>
                  </button>

                  <button
                    type="button"
                    onClick={onOpenBarcodeScanner}
                    className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-[#19233b] text-left transition-colors font-medium"
                  >
                    <ScanBarcode className="w-4 h-4 text-amber-400" />
                    <span>Barcode Scanner</span>
                  </button>

                  <button
                    type="button"
                    onClick={onOpenExtensionModal}
                    className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-[#19233b] text-left transition-colors font-medium"
                  >
                    <Puzzle className="w-4 h-4 text-blue-300" />
                    <span>Browser Extension</span>
                  </button>

                  <div className="my-1.5 border-t border-[#1f2940]" />

                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-[#19233b] text-left transition-colors font-medium"
                  >
                    <ShieldAlert className="w-4 h-4 text-rose-400" />
                    <span>{isAdminActive ? 'Exit Admin Mode' : 'Admin Operations'}</span>
                  </button>
                </div>
              )}
            </div>

            <PWAInstallButton compact={true} />
          </div>
        </div>

        {/* Natural Search Intent Feedback */}
        {naturalIntent && (
          <div className="mb-2.5 px-3.5 py-2 rounded-xl bg-blue-950/50 border border-blue-500/35 flex items-center justify-between text-xs sm:text-sm text-blue-200">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-sky-400 shrink-0" />
              <span>Interpreted: <strong className="text-white">"{naturalIntent.understoodQuery}"</strong></span>
            </div>
            <button
              type="button"
              aria-label="Clear search interpretation"
              onClick={onClearNaturalIntent}
              className="text-slate-400 hover:text-white p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Primary Desktop Navigation Bar */}
        <div className="hidden md:flex items-center justify-between py-2.5 border-t border-[#1a2236]">
          <nav className="flex items-center gap-1.5" aria-label="Primary navigation">
            {primaryNavDestinations.map((item) => {
              const isActive = activeNavTab === item.id || (item.id === 'deals' && activeNavTab === 'home');
              return (
                <button
                  key={item.id}
                  id={`nav-link-${item.id}`}
                  type="button"
                  onClick={() => onNavigateTab?.(item.id)}
                  className={`min-h-[38px] flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-sm font-bold transition-all active:scale-95 ${
                    isActive
                      ? item.isPenny
                        ? 'bg-amber-400/15 text-amber-200 border border-amber-400/35'
                        : item.isChristmas
                          ? 'bg-red-500/20 text-red-100 border border-red-400/40 shadow-sm'
                          : 'bg-blue-600 text-white shadow-sm shadow-blue-950/50'
                      : 'text-slate-300 hover:text-white hover:bg-[#131a2c]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Quick Filters (shown on deals & home tabs) */}
          {(activeNavTab === 'deals' || activeNavTab === 'home') && (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 bg-[#121829] border border-[#24304a] rounded-xl px-3 py-1.5 text-sm">
                <Globe className="w-4 h-4 text-slate-400" />
                <select
                  id="select-channel-filter"
                  aria-label="Filter by shopping channel"
                  value={channelFilter}
                  onChange={(e) => onChannelFilterChange(e.target.value)}
                  className="bg-transparent text-slate-200 focus:outline-none text-sm cursor-pointer font-semibold"
                >
                  <option value="ALL" className="bg-[#121829]">All Channels</option>
                  <option value="ONLINE" className="bg-[#121829]">Online</option>
                  <option value="IN_STORE" className="bg-[#121829]">In-Store</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5 bg-[#121829] border border-[#24304a] rounded-xl px-3 py-1.5 text-sm">
                <SlidersHorizontal className="w-4 h-4 text-slate-400" />
                <select
                  id="select-sort-deals"
                  aria-label="Sort deals"
                  value={sortOption}
                  onChange={(e) => onSortChange(e.target.value)}
                  className="bg-transparent text-slate-200 focus:outline-none text-sm cursor-pointer font-semibold"
                >
                  <option value="best_deal" className="bg-[#121829]">Best Deals</option>
                  <option value="lowest_net" className="bg-[#121829]">Lowest Price</option>
                  <option value="biggest_savings" className="bg-[#121829]">Biggest Savings ($)</option>
                  <option value="highest_discount" className="bg-[#121829]">Highest % Off</option>
                  <option value="newest" className="bg-[#121829]">Newest</option>
                </select>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
