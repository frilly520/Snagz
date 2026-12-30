import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { 
  Sparkles, 
  Layers, 
  TrendingDown, 
  Gift, 
  ShieldCheck, 
  ArrowRight, 
  Filter, 
  Compass, 
  ExternalLink,
  Flame,
  CheckCircle2,
  RefreshCw,
  Trophy,
  Bell,
  PiggyBank,
  Tag
} from 'lucide-react';
import { api } from './services/api';
import { 
  Deal, 
  Store, 
  UserList, 
  DealAlert, 
  ProductWatchlistItem, 
  NaturalSearchIntent,
  BestDealEvaluation,
  PriceDropCombinationAlert,
  SupportedCurrency,
  HideDealReason
} from './types';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { CouponCard } from './components/CouponCard';
import { CleanHomeView } from './components/CleanHomeView';
import { PromoCodesView } from './components/PromoCodesView';
import { DealHiddenToast } from './components/DealHiddenToast';
import { BestDealBanner } from './components/BestDealBanner';
import { PriceDropAlertsDrawer } from './components/PriceDropAlertsDrawer';
import { WhyNotFreeModal } from './components/WhyNotFreeModal';
import { PrivacyAndSettingsModal } from './components/PrivacyAndSettingsModal';
import { SavingsTrackerView } from './components/SavingsTrackerView';
import { DealDetailsModal } from './components/DealDetailsModal';
import { DealComparisonModal } from './components/DealComparisonModal';
import { AddToListModal } from './components/AddToListModal';
import { FinalPriceCalculatorModal } from './components/FinalPriceCalculatorModal';
import { ReceiptScannerModal } from './components/ReceiptScannerModal';
import { BarcodeScannerModal } from './components/BarcodeScannerModal';
import { ExtensionSimulator } from './components/ExtensionSimulator';
import { AiShoppingAssistant } from './components/AiShoppingAssistant';
import { LocationPickerModal } from './components/LocationPickerModal';
import { ZigAvatar } from './components/ZigMascot';
import { FreeDealsHub } from './components/FreeDealsHub';
import { ChristmasAdvent, useCountdown } from './components/ChristmasAdvent';
import { CHRISTMAS_2026 } from './data/christmasAdvent';
import { StoreDirectory } from './components/StoreDirectory';
import { SavedAndLists } from './components/SavedAndLists';
import { AdminDashboard } from './components/AdminDashboard';
import { SnagzSplashScreen } from './components/SnagzSplashScreen';
import { DealCardSkeleton } from './components/DealCardSkeleton';
import { PennyListView } from './components/PennyListView';
import { MoneyBatchMount } from './components/money/MoneyBatchMount';
import { PriceFinderView } from './components/PriceFinderView';
import { hiddenDealsManager } from './services/hiddenDealsManager';
import { installOutboundClickBeacon } from './services/outboundClick';
import { testFirestoreConnection, isFirebaseConfigured } from './services/firebase';
import { buildDealShareUrl, getDisplayDescription, getDisplayDiscount, getDisplayNetPrice, getDisplayTitle, hasLiveExpiry, updatePageMeta } from './utils/seo';

export type AppNavTab = 'home' | 'deals' | 'stores' | 'promocodes' | 'pricefinder' | 'free' | 'saved' | 'penny' | 'savings' | 'admin' | 'christmas';

export function App() {
  // Navigation
  const [activeTab, setActiveTab] = useState<AppNavTab>('home');

  // Main Data States
  const [deals, setDeals] = useState<Deal[]>([]);
  // Unfiltered full deal set, loaded once with no search/category filters.
  // The homepage, store directory and freebies hub count and render from
  // this — never from the filtered feed — so their counts always agree with
  // each other and with the full store totals (e.g. CVS shows the same
  // number on the homepage card, the directory card and the store page).
  const [allDeals, setAllDeals] = useState<Deal[]>([]);
  const [isLoadingAllDeals, setIsLoadingAllDeals] = useState(true);
  // True only when the full-set load failed/returned empty after retries.
  // The homepage must say "couldn't load" then — never "no live deals",
  // which is a claim about the feed a failed fetch cannot make.
  const [allDealsLoadFailed, setAllDealsLoadFailed] = useState(false);
  const [bestDealData, setBestDealData] = useState<{ bestDeal: Deal; evaluation: BestDealEvaluation } | null>(null);
  const [priceDropAlerts, setPriceDropAlerts] = useState<PriceDropCombinationAlert[]>([]);
  // Dismissed price-drop alerts, kept in localStorage so a dismissed alert
  // stays dismissed on this device. (Server state is in-memory per instance,
  // so there is no server-side dismissal to sync across devices; the
  // 7-day freshness filter on /api/alerts/price-drops is what stops stale
  // alerts sticking on the bell everywhere.)
  const [dismissedAlertIds, setDismissedAlertIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem('snagz-dismissed-alerts');
      return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
    } catch {
      return new Set();
    }
  });
  const [stores, setStores] = useState<Store[]>([]);
  const [categories, setCategories] = useState<{ name: string; count: number }[]>([]);
  const [userLists, setUserLists] = useState<UserList[]>([]);
  const [watchlist, setWatchlist] = useState<ProductWatchlistItem[]>([]);
  const [alerts, setAlerts] = useState<DealAlert[]>([]);
  const [savedDealIds, setSavedDealIds] = useState<Set<string>>(new Set());

  // Hidden Deals & Action Feedback Toast
  const [hiddenVersion, setHiddenVersion] = useState(0);
  const [toastHiddenDeal, setToastHiddenDeal] = useState<Deal | null>(null);
  const [actionToast, setActionToast] = useState<string | null>(null);
  const actionToastTimerRef = useRef<number | null>(null);
  const dealsRequestSeqRef = useRef(0);

  const showActionToast = useCallback((message: string) => {
    setActionToast(message);
    if (actionToastTimerRef.current) {
      window.clearTimeout(actionToastTimerRef.current);
    }
    actionToastTimerRef.current = window.setTimeout(() => {
      setActionToast(null);
    }, 2800);
  }, []);

  // Filter & Search States
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [priceFinderQuery, setPriceFinderQuery] = useState('');
  const [naturalIntent, setNaturalIntent] = useState<NaturalSearchIntent | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [channelFilter, setChannelFilter] = useState('ALL');
  const [sortOption, setSortOption] = useState('best_deal');
  const [freeOnly, setFreeOnly] = useState(false);
  const [moneyMakerOnly, setMoneyMakerOnly] = useState(false);
  const [recipesOnly, setRecipesOnly] = useState(false);
  const [expiringOnly, setExpiringOnly] = useState(false);
  const [currency, setCurrency] = useState<SupportedCurrency>('USD');
  const [isLoadingDeals, setIsLoadingDeals] = useState(true);

  // User location preference
  const [currentLocation, setCurrentLocation] = useState({
    zip: '90210',
    city: 'Beverly Hills',
    state: 'CA'
  });

  // Modals state
  const [selectedDealForDetails, setSelectedDealForDetails] = useState<Deal | null>(null);
  const [selectedDealForAddToList, setSelectedDealForAddToList] = useState<Deal | null>(null);
  const [selectedDealForWhyNotFree, setSelectedDealForWhyNotFree] = useState<Deal | null>(null);
  const [comparisonDeals, setComparisonDeals] = useState<(Deal & { isBestChoice?: boolean })[] | null>(null);

  const [isAlertsDrawerOpen, setIsAlertsDrawerOpen] = useState(false);
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState(false);
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
  const [isReceiptScannerOpen, setIsReceiptScannerOpen] = useState(false);
  const [isBarcodeScannerOpen, setIsBarcodeScannerOpen] = useState(false);
  const [isExtensionModalOpen, setIsExtensionModalOpen] = useState(false);
  const [isAiAssistantOpen, setIsAiAssistantOpen] = useState(false);
  const [isLocationPickerOpen, setIsLocationPickerOpen] = useState(false);
  const [isInitialSplash, setIsInitialSplash] = useState(true);

  // Live countdown to Christmas Day for the homepage promo banner
  const christmasCountdown = useCountdown(CHRISTMAS_2026);
  // Seasonal banner only in season (Nov 1–Dec 25); a Christmas countdown
  // on Dec 30 is stale, not festive.
  const showChristmasBanner = (() => {
    const now = new Date();
    const m = now.getMonth();
    return m === 10 || (m === 11 && now.getDate() <= 25);
  })();

  useEffect(() => { installOutboundClickBeacon(); }, []);

  useEffect(() => {
    const timer = setTimeout(() => setIsInitialSplash(false), 400);
    return () => clearTimeout(timer);
  }, []);

  // Subscribe to hidden deals changes
  useEffect(() => {
    const unsubscribe = hiddenDealsManager.subscribe(() => {
      setHiddenVersion(v => v + 1);
    });
    return () => unsubscribe();
  }, []);

  // Filter out hidden deals across all feeds
  const visibleDeals = useMemo(() => {
    return hiddenDealsManager.filterVisibleDeals(deals);
  }, [deals, hiddenVersion]);

  const visibleAllDeals = useMemo(() => {
    return hiddenDealsManager.filterVisibleDeals(allDeals);
  }, [allDeals, hiddenVersion]);

  const visiblePriceDropAlerts = priceDropAlerts.filter(a => !dismissedAlertIds.has(a.id));

  // One count source: category counts are derived from the same full deal
  // set the homepage/store directory count from, so no surface can show a
  // divergent number. (API category names still seed the list when the
  // deal set is empty/loading, with count 0 rather than a stale claim.)
  const derivedCategories = useMemo(() => {
    if (visibleAllDeals.length === 0) {
      return categories.map((c) => ({ name: c.name, count: 0 }));
    }
    const counts = new Map<string, number>();
    for (const d of visibleAllDeals) {
      const cat = (d.category || 'Other').trim() || 'Other';
      counts.set(cat, (counts.get(cat) || 0) + 1);
    }
    return [...counts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [visibleAllDeals, categories]);

  const handleDismissPriceDropAlert = (alertId: string) => {
    setDismissedAlertIds(prev => {
      const next = new Set(prev);
      next.add(alertId);
      try {
        localStorage.setItem('snagz-dismissed-alerts', JSON.stringify([...next]));
      } catch {
        // localStorage unavailable — dismissal lasts for this session only
      }
      return next;
    });
  };

  const handleOpenBestDealComparison = () => {
    if (!bestDealData) return;
    const topChoice = { ...bestDealData.bestDeal, isBestChoice: true };
    const others = visibleDeals.filter(d => d.id !== topChoice.id).slice(0, 2);
    setComparisonDeals([topChoice, ...others]);
  };

  // Debounce rapid search typing so deals fetch stays smooth and responsive
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  // Deep-link handling: ?dealId=<id> opens shared deal modal; ?tab=<tab> navigates directly
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab') as AppNavTab | null;
    const validTabs: AppNavTab[] = ['home', 'deals', 'stores', 'promocodes', 'pricefinder', 'free', 'saved', 'penny', 'savings', 'admin', 'christmas'];
    if (tabParam && validTabs.includes(tabParam)) {
      setActiveTab(tabParam);
    }
    const dealIdParam = params.get('dealId');
    if (dealIdParam) {
      api.getDealById(dealIdParam)
        .then((found) => {
          if (found) setSelectedDealForDetails(found);
        })
        .catch(() => {
          // Ignore invalid/expired deal IDs cleanly
        });
    }
  }, []);

  // Reset scroll position on tab navigation and clear Deals-specific intent banner on other tabs
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    if (activeTab !== 'deals') {
      setNaturalIntent(null);
    }
  }, [activeTab]);

  // Dynamic SEO & Open Graph metadata per active view / search / opened deal
  useEffect(() => {
    if (selectedDealForDetails) {
      const d = selectedDealForDetails;
      // getDisplayNetPrice() is undefined for a dateless $0.00 / negative net —
      // never put the raw unverified net in the document title.
      const displayNet = getDisplayNetPrice(d);
      const liveExpiry = hasLiveExpiry(d);
      const priceStr = displayNet !== undefined
        ? displayNet < 0 && liveExpiry ? `+$${Math.abs(displayNet).toFixed(2)} Moneymaker` : displayNet === 0 && liveExpiry ? '$0.00 FREE' : `$${displayNet.toFixed(2)}`
        : getDisplayDiscount(d) || (liveExpiry ? 'Verified Deal' : 'Not verified');
      updatePageMeta({
        title: `${getDisplayTitle(d)} (${priceStr}) at ${d.storeName} | SNAGZ`,
        description: getDisplayDescription(d) || `Verified ${d.storeName} deal on SNAGZ — Find it. Save it. Snag it.`,
        url: buildDealShareUrl(d.id),
        image: d.productImage || undefined,
        type: 'product'
      });
      return;
    }

    const tabMeta: Record<AppNavTab, { title: string; description: string }> = {
      home: {
        title: 'SNAGZ — Find it. Save it. Snag it.',
        description: 'Verified weekly circulars, coupon stacks, working promo codes, and real-time price comparisons. Browse and copy instantly.'
      },
      deals: {
        title: searchQuery.trim()
          ? `${searchQuery.trim()} Deals & Coupons | SNAGZ`
          : selectedCategory !== 'All'
            ? `${selectedCategory} Deals & Stacks | SNAGZ`
            : 'Verified Deals & Coupon Stacks | SNAGZ',
        description: 'Browse verified store circulars, stackable digital coupons, and real net checkout prices updated live.'
      },
      promocodes: {
        title: 'Verified Promo Codes — One-Click Copy & Shop | SNAGZ',
        description: 'Working checkout promo codes with clear terms, expiration dates, and community verification.'
      },
      pricefinder: {
        title: 'Universal Price Finder — Compare Retailers | SNAGZ',
        description: 'Compare product prices, shipping costs, and unit economics across major US retailers before you buy.'
      },
      stores: {
        title: 'Store Directory & Weekly Circulars | SNAGZ',
        description: 'Browse active weekly ads, digital coupons, and loyalty rewards by retailer including CVS, Walgreens, Target, Walmart, and Dollar General.'
      },
      free: {
        title: 'Verified $0 Freebies & Free Offers | SNAGZ',
        description: 'Authentic $0 free deals, free samples, and free shipping offers clearly separated from conditional promotions.'
      },
      penny: {
        title: '1¢ Penny List & Clearance Tracker | SNAGZ',
        description: 'Track in-store $0.01 clearance finds with UPC barcodes and real community checkout feedback.'
      },
      saved: {
        title: 'Saved Deals, Custom Lists & Watchlist | SNAGZ',
        description: 'Manage your saved deals, custom shopping lists, price alerts, and multi-store shopping plans.'
      },
      savings: {
        title: 'Personal Savings Tracker | SNAGZ',
        description: 'Track your confirmed coupon and checkout savings history on SNAGZ.'
      },
      admin: {
        title: 'Operations & Telemetry | SNAGZ',
        description: 'Snagz deal pipeline telemetry and moderation.'
      },
      christmas: {
        title: '25 Days til Christmas — Advent Deals & Countdown | SNAGZ',
        description: 'A free item or deal every day Dec 1–25, 2026 from Kwik Trip, Casey’s, 7-Eleven, Murphy USA and more — verified daily advent deals with a live countdown to Christmas.'
      }
    };

    const chosen = tabMeta[activeTab] || tabMeta.home;
    updatePageMeta({
      title: chosen.title,
      description: chosen.description
    });
  }, [activeTab, selectedCategory, searchQuery, selectedDealForDetails]);

  // Race-safe Deal Feed Fetch
  const loadDeals = async () => {
    const seq = ++dealsRequestSeqRef.current;
    setIsLoadingDeals(true);
    try {
      const res = await api.getDeals({
        q: debouncedSearchQuery,
        category: selectedCategory,
        channel: channelFilter,
        sort: sortOption,
        freeOnly: freeOnly || undefined,
        moneyMakerOnly: moneyMakerOnly || undefined,
        recipesOnly: recipesOnly || undefined,
        expiringOnly: expiringOnly || undefined,
        zip: currentLocation.zip
      });
      if (seq !== dealsRequestSeqRef.current) return;
      if (res && Array.isArray(res.deals)) {
        setDeals(res.deals);
      }

      // Load Best Deal Evaluation
      try {
        const best = await api.getBestDeal(debouncedSearchQuery, selectedCategory === 'All' ? undefined : selectedCategory);
        if (seq === dealsRequestSeqRef.current) {
          setBestDealData(best);
        }
      } catch {
        if (seq === dealsRequestSeqRef.current) {
          setBestDealData(null);
        }
      }
    } catch (err) {
      if (seq === dealsRequestSeqRef.current) {
        console.warn('Failed to load deals:', err);
      }
    } finally {
      if (seq === dealsRequestSeqRef.current) {
        setIsLoadingDeals(false);
      }
    }
  };

  const loadAllDeals = async () => {
    setIsLoadingAllDeals(true);
    // Cold serverless instances can fail or return empty on first hit.
    // Retry with backoff before declaring failure — a single failed
    // fetch must never render as an empty feed.
    const delays = [0, 800, 2000, 4000];
    let loaded: Deal[] | null = null;
    for (const delay of delays) {
      if (delay) await new Promise((r) => setTimeout(r, delay));
      try {
        const res = await api.getDeals({});
        if (res && Array.isArray(res.deals) && res.deals.length > 0) {
          loaded = res.deals;
          break;
        }
      } catch (err) {
        console.warn('Failed to load full deal set (will retry):', err);
      }
    }
    if (loaded) {
      setAllDeals(loaded);
      setAllDealsLoadFailed(false);
    } else {
      setAllDealsLoadFailed(true);
    }
    setIsLoadingAllDeals(false);
  };

  const loadInitialData = async () => {
    try {
      if (isFirebaseConfigured) {
        testFirestoreConnection().catch(e => console.info('[Firebase] Notice:', e));
      }

      const results = await Promise.allSettled([
        api.getStores(),
        api.getCategories(),
        api.getUserLists(),
        api.getWatchlist(),
        api.getAlerts(),
        api.getSavedDeals(),
        api.getPriceDropAlerts()
      ]);

      if (results[0].status === 'fulfilled') setStores(results[0].value);
      if (results[1].status === 'fulfilled') setCategories(results[1].value);
      if (results[2].status === 'fulfilled') setUserLists(results[2].value);
      if (results[3].status === 'fulfilled') setWatchlist(results[3].value);
      if (results[4].status === 'fulfilled') setAlerts(results[4].value);
      if (results[5].status === 'fulfilled') setSavedDealIds(new Set(results[5].value.savedDealIds));
      if (results[6].status === 'fulfilled') setPriceDropAlerts(results[6].value);
    } catch (err) {
      console.warn('Initial data load error:', err);
    }
  };

  useEffect(() => {
    loadInitialData();
    loadAllDeals();
  }, []);

  useEffect(() => {
    loadDeals();
  }, [debouncedSearchQuery, selectedCategory, channelFilter, sortOption, freeOnly, moneyMakerOnly, recipesOnly, expiringOnly, currentLocation.zip]);

  // Natural Language Search with Gemini
  const handleSearchSubmit = async (query: string) => {
    if (!query.trim()) {
      setNaturalIntent(null);
      return;
    }

    // Switch to deals tab to view matching search results
    if (activeTab === 'home') {
      setActiveTab('deals');
    }

    try {
      const intent = await api.parseSearchIntent(query, `${currentLocation.city}, ${currentLocation.state}`);
      setNaturalIntent(intent);

      if (intent.matchedCategories.length > 0) {
        setSelectedCategory(intent.matchedCategories[0]);
      }
      if (intent.sortBy) {
        setSortOption(intent.sortBy);
      }
      if (intent.matchedFreeType && intent.matchedFreeType !== 'NOT_FREE') {
        setFreeOnly(true);
      }
    } catch (err) {
      console.error('Search intent parse error:', err);
    }
  };

  // Hide Deal Feature Handlers
  const handleHideDeal = (deal: Deal) => {
    hiddenDealsManager.hideDeal(deal);
    setToastHiddenDeal(deal);
  };

  const handleUndoHide = (deal: Deal) => {
    hiddenDealsManager.restoreDeal(deal.id);
    setToastHiddenDeal(null);
  };

  const handleSelectHideReason = (dealId: string, reason: HideDealReason) => {
    hiddenDealsManager.setReason(dealId, reason);
  };

  // Deal Save Toggle
  const handleToggleSaveDeal = async (dealId: string) => {
    try {
      const res = await api.toggleSaveDeal(dealId);
      setSavedDealIds(prev => {
        const next = new Set(prev);
        if (res.isSaved) next.add(dealId);
        else next.delete(dealId);
        return next;
      });
    } catch (err) {
      console.error('Failed to toggle save:', err);
    }
  };

  // Community Vote
  const handleVote = async (dealId: string, voteType: 'works' | 'doesnt_work') => {
    try {
      const res = await api.voteDeal(dealId, voteType);
      setDeals(prev => prev.map(d => {
        if (d.id === dealId) {
          return {
            ...d,
            verification: {
              ...d.verification,
              userConfirmations: res.userConfirmations,
              userFailureReports: res.userFailureReports,
              confidenceScore: res.confidenceScore,
              status: res.status as any
            }
          };
        }
        return d;
      }));
    } catch (err) {
      console.error('Failed to vote:', err);
    }
  };

  // Report Issue
  const handleReport = async (dealId: string, reportType: string, comment?: string, savedAmount?: number) => {
    try {
      await api.reportDeal(dealId, reportType, comment, savedAmount);
    } catch (err) {
      console.error('Report submission failed:', err);
    }
  };

  // Store Follow
  const handleToggleFollowStore = async (storeId: string) => {
    try {
      const res = await api.toggleFollowStore(storeId);
      setStores(prev => prev.map(s => s.id === storeId ? { ...s, isFollowed: res.isFollowed } : s));
    } catch (err) {
      console.error('Failed to toggle store follow:', err);
    }
  };

  // Custom List Handlers
  const handleCreateList = async (name: string, description?: string) => {
    try {
      const newList = await api.createUserList(name, description);
      setUserLists(prev => [...prev, newList]);
    } catch (err) {
      console.error('Failed to create list:', err);
    }
  };

  const handleAddDealToList = async (listId: string, dealId: string, note?: string) => {
    try {
      const updated = await api.addDealToList(listId, dealId, note);
      setUserLists(prev => prev.map(l => l.id === listId ? updated : l));
    } catch (err) {
      console.error('Failed to add to list:', err);
    }
  };

  const handleCreateAndAdd = async (listName: string, dealId: string, note?: string) => {
    try {
      const newList = await api.createUserList(listName);
      const updated = await api.addDealToList(newList.id, dealId, note);
      setUserLists(prev => [...prev, updated]);
    } catch (err) {
      console.error('Failed to create and add to list:', err);
    }
  };

  const handleDeleteList = async (listId: string) => {
    try {
      await api.deleteUserList(listId);
      setUserLists(prev => prev.filter(l => l.id !== listId));
    } catch (err) {
      console.error('Failed to delete list:', err);
    }
  };

  const handleRemoveFromList = async (listId: string, dealId: string) => {
    try {
      const updated = await api.removeDealFromList(listId, dealId);
      setUserLists(prev => prev.map(l => l.id === listId ? updated : l));
    } catch (err) {
      console.error('Failed to remove from list:', err);
    }
  };

  // Watchlist Handlers
  const handleAddToWatchlist = async (item: {
    productName: string;
    targetPrice: number;
    currentBestPrice: number;
    bestStore: string;
  }) => {
    try {
      const newItem = await api.addToWatchlist(item);
      setWatchlist(prev => [newItem, ...prev]);
    } catch (err) {
      console.error('Failed to add to watchlist:', err);
    }
  };

  const handleRemoveFromWatchlist = async (id: string) => {
    try {
      await api.removeFromWatchlist(id);
      setWatchlist(prev => prev.filter(w => w.id !== id));
    } catch (err) {
      console.error('Failed to remove from watchlist:', err);
    }
  };

  // Alert Handlers
  const handleCreateAlert = async (params: Partial<DealAlert>) => {
    try {
      const newAlert = await api.createAlert(params);
      setAlerts(prev => [newAlert, ...prev]);
    } catch (err) {
      console.error('Failed to create alert:', err);
    }
  };

  const handleDeleteAlert = async (id: string) => {
    try {
      await api.deleteAlert(id);
      setAlerts(prev => prev.filter(a => a.id !== id));
    } catch (err) {
      console.error('Failed to delete alert:', err);
    }
  };

  const savedDeals = useMemo(() => {
    return visibleAllDeals.filter(d => savedDealIds.has(d.id));
  }, [visibleAllDeals, savedDealIds]);

  return (
    <div className="min-h-screen bg-[#0a0d14] text-neutral-100 flex flex-col font-sans pb-24 md:pb-8 selection:bg-blue-500 selection:text-white">
      {/* Splash / Launch Experience */}
      {isInitialSplash && <SnagzSplashScreen />}

      {/* Primary Header with 6 destinations and secondary ZIG */}
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
        naturalIntent={naturalIntent}
        onClearNaturalIntent={() => setNaturalIntent(null)}
        currentLocation={currentLocation}
        onOpenLocationPicker={() => setIsLocationPickerOpen(true)}
        onOpenCalculator={() => setIsCalculatorOpen(true)}
        onOpenReceiptScanner={() => setIsReceiptScannerOpen(true)}
        onOpenBarcodeScanner={() => setIsBarcodeScannerOpen(true)}
        onOpenExtensionModal={() => setIsExtensionModalOpen(true)}
        onOpenAiAssistant={() => setIsAiAssistantOpen(true)}
        selectedCategory={selectedCategory}
        onSelectCategory={(cat) => {
          setSelectedCategory(cat);
          if (activeTab !== 'deals') setActiveTab('deals');
        }}
        categories={derivedCategories}
        sortOption={sortOption}
        onSortChange={setSortOption}
        freeOnly={freeOnly}
        onToggleFreeOnly={() => setFreeOnly(!freeOnly)}
        expiringOnly={expiringOnly}
        onToggleExpiringOnly={() => setExpiringOnly(!expiringOnly)}
        onOpenAlertsDrawer={() => setIsAlertsDrawerOpen(true)}
        alertsCount={visiblePriceDropAlerts.length}
        onOpenSavingsTracker={() => setActiveTab('savings')}
        onOpenPrivacySettings={() => setIsPrivacyModalOpen(true)}
        channelFilter={channelFilter}
        onChannelFilterChange={setChannelFilter}
        currency={currency}
        activeNavTab={activeTab}
        onNavigateTab={(tab) => setActiveTab(tab)}
        hiddenDealsCount={hiddenDealsManager.getHiddenDeals().length}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {/* DESTINATION 1: HOMEPAGE (5-Second Value Hook) */}
        {activeTab === 'home' && (
          <>
            {/* 25 Days til Christmas promo banner (Nov 1–Dec 25 only) */}
            {showChristmasBanner && (
            <button
              type="button"
              onClick={() => setActiveTab('christmas')}
              className="w-full mb-5 rounded-2xl bg-gradient-to-r from-[#12203d] via-[#0d1a33] to-[#0a0d14] border border-blue-500/40 hover:border-blue-400 px-4 sm:px-5 py-4 flex items-center gap-3 text-left transition-colors active:scale-[0.99]"
            >
              <span className="text-2xl leading-none shrink-0" aria-hidden="true">🎄</span>
              <span className="flex-1 min-w-0">
                <span className="block text-sm sm:text-base font-black text-white">
                  25 Days til Christmas — {christmasCountdown.done ? 'Merry Christmas!' : `${christmasCountdown.days} days, ${christmasCountdown.hours}h ${christmasCountdown.minutes}m to go`}
                </span>
                <span className="block text-xs sm:text-sm text-slate-400 truncate">
                  A free item every day — Kwik Trip, Casey&rsquo;s, 7-Eleven, Murphy USA &amp; more. Tap to open the advent calendar.
                </span>
              </span>
              <span className="shrink-0 text-xs sm:text-sm font-bold text-white bg-blue-600 hover:bg-blue-500 px-3 py-2 rounded-xl">
                Open Calendar
              </span>
            </button>
            )}
            <MoneyBatchMount
              deals={visibleAllDeals}
              isLoading={isLoadingAllDeals}
              currency={currency}
              onOpenDetails={(d) => setSelectedDealForDetails(d)}
              onNotify={showActionToast}
            />
            <CleanHomeView
            deals={visibleAllDeals}
            stores={stores}
            currency={currency}
            savedDealIds={savedDealIds}
            isLoading={isLoadingDeals || isLoadingAllDeals}
            loadFailed={allDealsLoadFailed && visibleAllDeals.length === 0}
            onRetryLoad={loadAllDeals}
            onToggleSaveDeal={handleToggleSaveDeal}
            onOpenDetails={(d) => setSelectedDealForDetails(d)}
            onOpenAddToList={(d) => setSelectedDealForAddToList(d)}
            onVote={handleVote}
            onHideDeal={handleHideDeal}
            onReportDeal={(d) => setSelectedDealForDetails(d)}
            onNavigateTab={(tab, query) => {
              if (query) setPriceFinderQuery(query);
              setActiveTab(tab);
            }}
            onSelectStore={(storeName) => {
              setSearchQuery(storeName);
              setActiveTab('deals');
            }}
            onQuickDealSearch={(q) => {
              setSearchQuery(q);
              setActiveTab('deals');
            }}
            onSelectCategory={(cat) => {
              setSelectedCategory(cat);
              setSearchQuery('');
              setActiveTab('deals');
            }}
            onDealsUpdated={(freshDeals) => {
              setDeals(prev => {
                const freshIds = new Set(freshDeals.map(f => f.id));
                return [...freshDeals, ...prev.filter(p => !freshIds.has(p.id))];
              });
              setAllDeals(prev => {
                const freshIds = new Set(freshDeals.map(f => f.id));
                return [...freshDeals, ...prev.filter(p => !freshIds.has(p.id))];
              });
            }}
            onNotify={showActionToast}
          />
          </>
        )}

        {/* 25 DAYS TIL CHRISTMAS: Advent calendar + countdown */}
        {activeTab === 'christmas' && (
          <ChristmasAdvent />
        )}

        {/* DESTINATION 2: DEALS (Full Filtered Feed) */}
        {activeTab === 'deals' && (
          <div className="space-y-6">
            {/* Sticky Category Filter Bar (Thumb-Friendly Mobile & Desktop) */}
            <div className="sticky top-[112px] md:top-[122px] z-20 -mx-4 px-4 sm:mx-0 sm:px-0 py-2.5 bg-[#090c14]/95 backdrop-blur-md border-b border-[#1c253a]">
              <div className="flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar">
                <button
                  type="button"
                  onClick={() => {
                    setFreeOnly(false);
                    setMoneyMakerOnly(false);
                    setRecipesOnly(false);
                    setSelectedCategory('All');
                    setSearchQuery('');
                  }}
                  className={`min-h-[38px] px-4 py-1.5 rounded-xl border text-sm font-bold transition-all active:scale-95 shrink-0 ${
                    selectedCategory === 'All' && !freeOnly && !moneyMakerOnly && !recipesOnly && !searchQuery
                      ? 'bg-blue-600 text-white border-blue-500 shadow-sm shadow-blue-950/50'
                      : 'bg-[#121829] hover:bg-[#1a243b] border-[#24304a] text-slate-200'
                  }`}
                >
                  All Deals
                </button>

                {derivedCategories.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(c.name);
                      setFreeOnly(false);
                      setMoneyMakerOnly(false);
                    }}
                    className={`min-h-[38px] px-4 py-1.5 rounded-xl border text-sm font-bold transition-all active:scale-95 shrink-0 ${
                      selectedCategory === c.name && !freeOnly && !moneyMakerOnly
                        ? 'bg-blue-600 text-white border-blue-500 shadow-sm shadow-blue-950/50'
                        : 'bg-[#121829] hover:bg-[#1a243b] border-[#24304a] text-slate-200'
                    }`}
                  >
                    {c.name}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    setMoneyMakerOnly(!moneyMakerOnly);
                    setFreeOnly(false);
                    if (!moneyMakerOnly) setSortOption('money_maker');
                  }}
                  className={`min-h-[38px] px-4 py-1.5 rounded-xl border text-sm font-bold transition-all active:scale-95 shrink-0 ${
                    moneyMakerOnly
                      ? 'bg-amber-500/20 text-amber-200 border-amber-400/60 shadow-sm'
                      : 'bg-[#121829] hover:bg-[#1a243b] border-[#24304a] text-slate-200'
                  }`}
                >
                  Money Makers
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery(searchQuery === 'Krazy Coupon Lady' ? '' : 'Krazy Coupon Lady');
                    setMoneyMakerOnly(false);
                    setFreeOnly(false);
                  }}
                  className={`min-h-[38px] px-4 py-1.5 rounded-xl border text-sm font-bold transition-all active:scale-95 shrink-0 ${
                    searchQuery.toLowerCase().includes('krazy')
                      ? 'bg-sky-500/20 text-sky-100 border-sky-400/60 shadow-sm'
                      : 'bg-[#121829] hover:bg-[#1a243b] border-[#24304a] text-slate-200'
                  }`}
                >
                  Coupon Matchups
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery(searchQuery === 'Koupons.ai' ? '' : 'Koupons.ai');
                    setMoneyMakerOnly(false);
                    setFreeOnly(false);
                  }}
                  className={`min-h-[38px] px-4 py-1.5 rounded-xl border text-sm font-bold transition-all active:scale-95 shrink-0 ${
                    searchQuery.toLowerCase().includes('koupons')
                      ? 'bg-blue-600 text-white border-blue-500 shadow-sm'
                      : 'bg-[#121829] hover:bg-[#1a243b] border-[#24304a] text-slate-200'
                  }`}
                >
                  Online Codes
                </button>
              </div>
            </div>

            {/* Best Deal Engine Showcase (if not hidden) — hidden when the
                current category / filter has no active deals, so a #1
                banner never floats above an empty list (e.g. Sony
                headphones over an empty Electronics & Computers list). */}
            {bestDealData && visibleDeals.length > 0 && !hiddenDealsManager.isDealHidden(bestDealData.bestDeal.id) && !freeOnly && (
              <BestDealBanner
                deal={bestDealData.bestDeal}
                evaluation={bestDealData.evaluation}
                isSaved={savedDealIds.has(bestDealData.bestDeal.id)}
                currency={currency}
                onToggleSave={handleToggleSaveDeal}
                onOpenDetails={(d) => setSelectedDealForDetails(d)}
                onOpenAddToList={(d) => setSelectedDealForAddToList(d)}
                onOpenCompareModal={handleOpenBestDealComparison}
              />
            )}

            {/* Feed Header */}
            <div className="flex items-center justify-between pt-1">
              <div>
                <h1 className="text-2xl sm:text-3xl font-black text-white flex items-baseline gap-2.5 flex-wrap tracking-tight">
                  <span>{selectedCategory === 'All' ? 'Verified Deals & Stacks' : `${selectedCategory} Deals`}</span>
                  <span className="text-sm font-mono text-slate-400 font-semibold">
                    ({visibleDeals.length} active)
                  </span>
                </h1>
                <p className="text-sm text-slate-400 mt-0.5">
                  Copy codes in one click, validate live, and share formatted deal links.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  loadDeals();
                  loadAllDeals();
                }}
                title="Refresh Deals Feed"
                aria-label="Refresh Deals Feed"
                className="min-w-[42px] min-h-[42px] p-2.5 rounded-xl bg-[#121829] hover:bg-[#1a243b] border border-[#24304a] text-slate-300 hover:text-white flex items-center justify-center transition-colors"
              >
                <RefreshCw className={`w-4 h-4 ${isLoadingDeals ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {/* Deals Grid with Shimmer Skeletons (Zero CLS) */}
            {isLoadingDeals ? (
              <DealCardSkeleton count={6} columns={3} />
            ) : visibleDeals.length === 0 ? (
              <div className="p-10 sm:p-12 text-center rounded-2xl bg-[#111726] border border-[#222d44]">
                <ShieldCheck className="w-12 h-12 text-slate-500 mx-auto mb-3" />
                <h3 className="font-bold text-white text-lg">No matching active deals</h3>
                <p className="text-sm text-slate-400 mt-1 max-w-md mx-auto mb-5">
                  Try broadening your search or resetting category and channel filters to see all live offers.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('All');
                    setChannelFilter('ALL');
                    setFreeOnly(false);
                    setMoneyMakerOnly(false);
                    setExpiringOnly(false);
                    setNaturalIntent(null);
                  }}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold transition-colors"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                {visibleDeals.map((deal) => (
                  <CouponCard
                    key={deal.id}
                    deal={deal}
                    currency={currency}
                    isSaved={savedDealIds.has(deal.id)}
                    onToggleSave={handleToggleSaveDeal}
                    onOpenDetails={(d) => setSelectedDealForDetails(d)}
                    onOpenAddToList={(d) => setSelectedDealForAddToList(d)}
                    onVote={handleVote}
                    onOpenWhyNotFree={(d) => setSelectedDealForWhyNotFree(d)}
                    onHideDeal={handleHideDeal}
                    onReportDeal={(d) => setSelectedDealForDetails(d)}
                    onNotify={showActionToast}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* DESTINATION 3: PROMO CODES */}
        {activeTab === 'promocodes' && (
          <PromoCodesView onNotify={showActionToast} />
        )}

        {/* DESTINATION: UNIVERSAL PRICE FINDER */}
        {activeTab === 'pricefinder' && (
          <PriceFinderView initialQuery={priceFinderQuery} />
        )}

        {/* DESTINATION 4: STORES (Directory) */}
        {activeTab === 'stores' && (
          <StoreDirectory
            stores={stores}
            deals={visibleAllDeals}
            savedDealIds={savedDealIds}
            currency={currency}
            onToggleSaveDeal={handleToggleSaveDeal}
            onToggleFollowStore={handleToggleFollowStore}
            onOpenDetails={(d) => setSelectedDealForDetails(d)}
            onOpenAddToList={(d) => setSelectedDealForAddToList(d)}
            onVote={handleVote}
            onHideDeal={handleHideDeal}
            onReportDeal={(d) => setSelectedDealForDetails(d)}
            onNotify={showActionToast}
          />
        )}

        {/* DESTINATION 5: FREE DEALS HUB */}
        {activeTab === 'free' && (
          <FreeDealsHub
            deals={visibleAllDeals}
            savedDealIds={savedDealIds}
            currency={currency}
            onToggleSave={handleToggleSaveDeal}
            onOpenDetails={(d) => setSelectedDealForDetails(d)}
            onOpenAddToList={(d) => setSelectedDealForAddToList(d)}
            onVote={handleVote}
            onHideDeal={handleHideDeal}
            onReportDeal={(d) => setSelectedDealForDetails(d)}
            onNotify={showActionToast}
          />
        )}

        {/* DESTINATION 6: PENNY LIST SECTION */}
        {activeTab === 'penny' && (
          <PennyListView
            onAskZigAboutPenny={(query) => {
              setIsAiAssistantOpen(true);
            }}
            savedItemIds={savedDealIds}
            onToggleSave={handleToggleSaveDeal}
            currency={currency}
          />
        )}

        {/* DESTINATION 7: SAVED DEALS & CUSTOM LISTS */}
        {activeTab === 'saved' && (
          <SavedAndLists
            savedDeals={savedDeals}
            userLists={userLists}
            watchlist={watchlist}
            alerts={alerts}
            savedDealIds={savedDealIds}
            onToggleSaveDeal={handleToggleSaveDeal}
            onOpenDetails={(d) => setSelectedDealForDetails(d)}
            onOpenAddToList={(d) => setSelectedDealForAddToList(d)}
            onVote={handleVote}
            onCreateList={handleCreateList}
            onDeleteList={handleDeleteList}
            onRemoveFromList={handleRemoveFromList}
            onAddToWatchlist={handleAddToWatchlist}
            onRemoveFromWatchlist={handleRemoveFromWatchlist}
            onCreateAlert={handleCreateAlert}
            onDeleteAlert={handleDeleteAlert}
            allDeals={visibleAllDeals}
          />
        )}

        {/* SAVINGS TRACKER DASHBOARD */}
        {activeTab === 'savings' && (
          <SavingsTrackerView
            currency={currency}
            onSelectDeal={(dealId) => {
              const found = visibleDeals.find(d => d.id === dealId);
              if (found) setSelectedDealForDetails(found);
            }}
          />
        )}

        {/* ADMIN & TELEMETRY */}
        {activeTab === 'admin' && (
          <AdminDashboard
            deals={deals}
            onRefreshDeals={() => {
              loadDeals();
              loadAllDeals();
              loadInitialData();
            }}
          />
        )}
      </main>

      {/* Floating ZIG Mascot Trigger on Desktop */}
      <div className="hidden md:block fixed bottom-6 right-6 z-30">
        <button
          id="btn-desktop-zig-assistant"
          type="button"
          onClick={() => setIsAiAssistantOpen(true)}
          aria-label="Ask ZIG — Your Deal Hunter"
          className="group flex items-center gap-3 pl-2 pr-4 py-2 rounded-full bg-[#0f1422]/95 hover:bg-[#161f36] text-white font-bold text-xs shadow-2xl shadow-blue-950/80 border border-blue-500/40 hover:border-blue-400 transition-all hover:scale-105 backdrop-blur-md"
        >
          <div className="relative">
            <div className="w-8 h-8 rounded-full bg-[#141926] border border-blue-400/50 flex items-center justify-center overflow-hidden">
              <ZigAvatar size={28} expression="confident" />
            </div>
            <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-blue-400 border border-[#0f1422] animate-pulse" />
          </div>
          <div className="text-left leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="font-black text-blue-400 tracking-wider">ZIG</span>
              <span className="text-[9px] px-1 rounded bg-blue-950 text-blue-300 font-mono">HUNTER</span>
            </div>
            <span className="text-[10px] text-neutral-400 font-normal">Ask for deals & stacks</span>
          </div>
        </button>
      </div>

      {/* 5-Item Clean Mobile Bottom Navigation */}
      <BottomNav
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab)}
        savedCount={savedDealIds.size}
        onOpenAiAssistant={() => setIsAiAssistantOpen(true)}
        onOpenPrivacySettings={() => setIsPrivacyModalOpen(true)}
        onOpenSavingsTracker={() => setActiveTab('savings')}
      />

      {/* Instant Action Feedback Toast (Copy Code, Share Deal, Quick Vote) */}
      {actionToast && (
        <div
          id="snagz-action-toast"
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-3 rounded-2xl bg-[#0e1526]/95 backdrop-blur-md border border-sky-400/45 shadow-2xl text-sm font-bold text-sky-100 flex items-center gap-2.5 max-w-[92vw]"
        >
          <CheckCircle2 className="w-4 h-4 text-sky-300 shrink-0" />
          <span className="truncate">{actionToast}</span>
        </div>
      )}

      {/* Deal Hidden Toast with Undo & Feedback Reasons */}
      <DealHiddenToast
        hiddenDeal={toastHiddenDeal}
        onUndo={handleUndoHide}
        onSelectReason={handleSelectHideReason}
        onDismiss={() => setToastHiddenDeal(null)}
      />

      {/* MODALS */}
      {/* 1. Deal Details Modal */}
      <DealDetailsModal
        deal={selectedDealForDetails}
        currency={currency}
        onClose={() => setSelectedDealForDetails(null)}
        onVote={handleVote}
        onReport={handleReport}
        onNotify={showActionToast}
      />

      {/* 2. Add to Custom List Modal */}
      <AddToListModal
        deal={selectedDealForAddToList}
        userLists={userLists}
        onClose={() => setSelectedDealForAddToList(null)}
        onAddToList={handleAddDealToList}
        onCreateAndAdd={handleCreateAndAdd}
      />

      {/* 3. Final Price Stacking Calculator */}
      <FinalPriceCalculatorModal
        isOpen={isCalculatorOpen}
        onClose={() => setIsCalculatorOpen(false)}
      />

      {/* 4. AI Receipt Scanner & OCR Savings */}
      <ReceiptScannerModal
        isOpen={isReceiptScannerOpen}
        onClose={() => setIsReceiptScannerOpen(false)}
        savedDeals={savedDeals}
      />

      {/* 5. In-Store Barcode Scanner */}
      <BarcodeScannerModal
        isOpen={isBarcodeScannerOpen}
        onClose={() => setIsBarcodeScannerOpen(false)}
        deals={visibleAllDeals}
        onSelectDeal={(dealId) => {
          const found = visibleAllDeals.find(d => d.id === dealId);
          if (found) setSelectedDealForDetails(found);
        }}
      />

      {/* 6. Browser Extension Simulator */}
      <ExtensionSimulator
        isOpen={isExtensionModalOpen}
        onClose={() => setIsExtensionModalOpen(false)}
      />

      {/* 7. Conversational AI Shopping Assistant */}
      <AiShoppingAssistant
        isOpen={isAiAssistantOpen}
        onClose={() => setIsAiAssistantOpen(false)}
        deals={visibleAllDeals}
        onSelectDealId={(dealId) => {
          const found = visibleAllDeals.find(d => d.id === dealId);
          if (found) {
            setIsAiAssistantOpen(false);
            setSelectedDealForDetails(found);
          }
        }}
      />

      {/* 8. Location Preferences Modal */}
      <LocationPickerModal
        isOpen={isLocationPickerOpen}
        onClose={() => setIsLocationPickerOpen(false)}
        currentLocation={currentLocation}
        onSaveLocation={setCurrentLocation}
      />

      {/* 9. Price Drop Alerts Drawer */}
      <PriceDropAlertsDrawer
        isOpen={isAlertsDrawerOpen}
        onClose={() => setIsAlertsDrawerOpen(false)}
        alerts={visiblePriceDropAlerts}
        deals={visibleAllDeals}
        currency={currency}
        onDismissAlert={handleDismissPriceDropAlert}
        onSelectDeal={(dealId) => {
          setIsAlertsDrawerOpen(false);
          const found = visibleDeals.find(d => d.id === dealId);
          if (found) setSelectedDealForDetails(found);
        }}
      />

      {/* 11. Why Not Free Trust Modal */}
      <WhyNotFreeModal
        deal={selectedDealForWhyNotFree}
        isOpen={selectedDealForWhyNotFree !== null}
        onClose={() => setSelectedDealForWhyNotFree(null)}
      />

      {/* 12. Privacy, Currency & Settings Modal (includes Hidden Deals manager tab) */}
      <PrivacyAndSettingsModal
        isOpen={isPrivacyModalOpen}
        onClose={() => setIsPrivacyModalOpen(false)}
        currency={currency}
        onCurrencyChange={(c) => setCurrency(c)}
        onDealRestored={() => setHiddenVersion(v => v + 1)}
        onAllRestored={() => setHiddenVersion(v => v + 1)}
      />

      {/* 13. Side-by-Side Deal Comparison Modal */}
      {comparisonDeals && (
        <DealComparisonModal
          deals={comparisonDeals}
          onClose={() => setComparisonDeals(null)}
          onSelectDeal={(deal) => {
            setComparisonDeals(null);
            setSelectedDealForDetails(deal);
          }}
        />
      )}
    </div>
  );
}

export default App;
