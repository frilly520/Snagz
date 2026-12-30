import React, { useEffect, useRef, useState } from 'react';
import { X, ScanBarcode, Search, CheckCircle2, ArrowRight, Camera, CameraOff, Flashlight, FlashlightOff, Upload, RotateCcw, AlertTriangle } from 'lucide-react';
import type { IScannerControls } from '@zxing/browser';
import { api } from '../services/api';
import type { Deal } from '../types';
import { getDisplayNetPrice, getDealNetPrice, hasLiveExpiry, formatExpirationShort } from '../utils/seo';
import { verdictForDeal, formatPayEarn } from './dealTruth';

interface BarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectDeal?: (dealId: string) => void;
  /** Live deals already loaded by the app; falls back to /api/deals. */
  deals?: Deal[];
}

type CameraStatus = 'idle' | 'starting' | 'scanning' | 'error';

// Real UPCs, verified against retailer listings (ShopRite / OfficeSupplyInc /
// Capital One Shopping, corroborated across sources). No live Snagz deal
// carries a barcode today — the only barcoded seed deals expired in Sept
// 2026 and are filtered from /api/deals — so tapping one demonstrates the
// honest path: scan -> no exact barcode match -> search by product name.
const sampleBarcodes = [
  { upc: '037000917816', name: 'Tide PODS Spring Meadow 81ct', searchName: 'Tide PODS' },
  { upc: '035000459596', name: 'Colgate Optic White Stain Fighter 4.2 oz', searchName: 'Colgate Optic White' },
];

const STOPWORDS = new Set(['the', 'and', 'with', 'for', 'oz', 'ct', 'pk', 'fl', 'ml', 'g']);

function normalizeUpc(raw: string): string {
  return (raw || '').replace(/\D/g, '');
}

/** UPC-A (12 digits) vs EAN-13 (13 digits, same product with a leading 0) vs
 *  14-digit GTIN (same product with two leading zeros). */
function upcVariants(digits: string): string[] {
  const out = [digits];
  if (digits.length === 13 && digits.startsWith('0')) out.push(digits.slice(1));
  if (digits.length === 12) out.push(`0${digits}`);
  if (digits.length > 12) out.push(digits.slice(-12));
  return out;
}

function dealMatchesUpc(deal: Deal, digits: string): boolean {
  const variants = new Set(upcVariants(digits));
  for (const field of [deal.barcode, deal.upc]) {
    if (!field) continue;
    if (variants.has(normalizeUpc(field))) return true;
  }
  return false;
}

/** Best-effort product-name lookup for a UPC (Open Food Facts: free, no
 *  key, no signup). US drugstore products are often absent there, so a miss
 *  is normal — the name-search box is the fallback, not a failure. */
async function lookupProductName(upc: string): Promise<string | null> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${upc}.json`, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.status !== 1) return null;
    const p = data.product || {};
    const name = p.product_name || p.product_name_en || null;
    const brands = typeof p.brands === 'string' ? p.brands.split(',')[0]?.trim() : null;
    if (name && brands) return `${brands} ${name}`;
    return name;
  } catch {
    return null;
  }
}

function scoreDealByName(deal: Deal, tokens: string[]): { score: number; matched: number } {
  const hay = `${deal.title || ''} ${deal.productName || ''} ${deal.brand || ''}`.toLowerCase();
  let score = 0;
  let matched = 0;
  for (const t of tokens) {
    if (hay.includes(t)) {
      matched += 1;
      score += t.length >= 6 ? 2 : 1;
    }
  }
  return { score, matched };
}

// A name match only counts when the brand (first token) is in the deal
// title and at least half the name's tokens hit (min 2) — otherwise generic
// words ("air", "wireless", "smart") match the wrong product, e.g. a Nike
// scan returning an air purifier or a Sony scan returning AirPods.
function isStrongNameMatch(deal: Deal, tokens: string[]): { deal: Deal; score: number } | null {
  if (tokens.length < 2) return null;
  const hay = `${deal.title || ''} ${deal.productName || ''} ${deal.brand || ''}`.toLowerCase();
  if (!hay.includes(tokens[0])) return null;
  const { score, matched } = scoreDealByName(deal, tokens);
  if (matched < 2 || matched < Math.ceil(tokens.length / 2)) return null;
  return { deal, score };
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  isOpen,
  onClose,
  onSelectDeal,
  deals: providedDeals
}) => {
  const loadDeals = async (): Promise<Deal[]> => {
    if (providedDeals && providedDeals.length > 0) return providedDeals;
    const { deals } = await api.getDeals();
    return deals || [];
  };
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const readerRef = useRef<any | null>(null);
  const stoppedRef = useRef(false);

  const [upcQuery, setUpcQuery] = useState('');
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('idle');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [torchOn, setTorchOn] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const [scannedCode, setScannedCode] = useState<string | null>(null);
  const [lookupState, setLookupState] = useState<'idle' | 'looking' | 'done'>('idle');
  const [matchedDeals, setMatchedDeals] = useState<Deal[]>([]);
  const [matchKind, setMatchKind] = useState<'barcode' | 'name' | 'none'>('none');
  const [productName, setProductName] = useState<string | null>(null);
  const [nameQuery, setNameQuery] = useState('');
  const [nameResults, setNameResults] = useState<Deal[] | null>(null);
  const [nameSearching, setNameSearching] = useState(false);

  // Stop the camera stream whenever the modal closes or unmounts.
  useEffect(() => {
    if (!isOpen) stopScanner();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    return () => stopScanner();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function stopScanner() {
    stoppedRef.current = true;
    try { controlsRef.current?.stop(); } catch { /* already stopped */ }
    controlsRef.current = null;
    const video = videoRef.current;
    if (video?.srcObject) {
      const stream = video.srcObject as MediaStream;
      stream.getTracks().forEach((t) => { try { t.stop(); } catch { /* noop */ } });
      video.srcObject = null;
    }
    setCameraStatus((s) => (s === 'scanning' || s === 'starting' ? 'idle' : s));
    setTorchOn(false);
    setTorchSupported(false);
  }

  async function getReader() {
    if (!readerRef.current) {
      // Dynamic import: the decoder (~ZXing) only downloads when the user
      // actually opens the scanner, so the homepage bundle stays lean.
      const mod = await import('@zxing/browser');
      readerRef.current = new mod.BrowserMultiFormatReader();
    }
    return readerRef.current;
  }

  function explainCameraError(err: any): string {
    const name = err?.name || '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      return 'Camera permission was denied. Tap the lock / camera icon in your browser address bar, allow the camera for snagz.vercel.app, then try again.';
    }
    if (name === 'NotFoundError' || name === 'OverconstrainedError') {
      return 'No camera was found on this device. You can still type the UPC below or upload a photo of the barcode.';
    }
    if (name === 'NotReadableError' || name === 'TrackStartError') {
      return 'The camera is busy in another app or tab. Close it and try again.';
    }
    if (name === 'SecurityError') {
      return 'The camera needs a secure (HTTPS) page. Open Snagz over https:// and try again.';
    }
    return `Could not start the camera (${err?.message || 'unknown error'}). You can still type the UPC below or upload a photo of the barcode.`;
  }

  // Called from the "Start camera" tap — a real user gesture, which is what
  // iOS requires before getUserMedia may be called.
  async function startCamera() {
    setCameraError(null);
    setMatchedDeals([]);
    setProductName(null);
    setNameResults(null);
    setScannedCode(null);
    setLookupState('idle');
    stoppedRef.current = false;

    if (!window.isSecureContext) {
      setCameraStatus('error');
      setCameraError('The camera needs a secure (HTTPS) page. Open Snagz over https:// and try again.');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraStatus('error');
      setCameraError('This browser does not support camera access. You can still type the UPC below or upload a photo of the barcode.');
      return;
    }

    setCameraStatus('starting');
    try {
      const reader = await getReader();
      const video = videoRef.current;
      if (!video) throw new Error('Camera preview is not ready — close and reopen the scanner.');
      const controls = await reader.decodeFromConstraints(
        {
          audio: false,
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
        },
        video,
        (result: any, err: any) => {
          if (stoppedRef.current) return;
          if (result) {
            const text = result.getText?.() || String(result);
            if (text) onBarcodeDecoded(text);
          }
          // Per-frame "not found" errors are normal while aiming — ignore them.
        },
      );
      if (stoppedRef.current) {
        try { controls.stop(); } catch { /* noop */ }
        return;
      }
      controlsRef.current = controls;
      setCameraStatus('scanning');
      // Torch, when the device offers it (most Android rear cameras).
      try {
        const stream = video.srcObject as MediaStream | null;
        const track = stream?.getVideoTracks?.()[0];
        const caps = (track as any)?.getCapabilities?.();
        if (caps?.torch) setTorchSupported(true);
      } catch { /* torch unavailable — fine */ }
    } catch (err: any) {
      setCameraStatus('error');
      setCameraError(explainCameraError(err));
    }
  }

  async function toggleTorch() {
    try {
      const video = videoRef.current;
      const track = (video?.srcObject as MediaStream | null)?.getVideoTracks?.()[0];
      if (!track) return;
      const next = !torchOn;
      await (track as any).applyConstraints({ advanced: [{ torch: next }] });
      setTorchOn(next);
    } catch {
      setTorchSupported(false);
    }
  }

  async function onBarcodeDecoded(code: string) {
    const digits = normalizeUpc(code);
    if (!digits) return;
    stopScanner();
    setScannedCode(digits);
    setUpcQuery(digits);
    await runLookup(digits);
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCameraError(null);
    setCameraStatus('starting');
    try {
      const reader = await getReader();
      const url = URL.createObjectURL(file);
      try {
        const result = await reader.decodeFromImageUrl(url);
        const text = result?.getText?.() || '';
        if (!text) throw new Error('no barcode in photo');
        await onBarcodeDecoded(text);
      } finally {
        URL.revokeObjectURL(url);
      }
    } catch {
      setCameraStatus('error');
      setCameraError('Could not read a barcode from that photo. Try a clearer, well-lit shot with the barcode filling the frame — or type the UPC below.');
    }
  }

  async function runLookup(digitsRaw: string, prefillName?: string) {
    const digits = normalizeUpc(digitsRaw);
    if (!digits) return;
    setLookupState('looking');
    setMatchedDeals([]);
    setMatchKind('none');
    setProductName(null);
    setNameResults(null);
    // A sample tap carries its (label-visible) product name into the search
    // box so the user can jump straight to the name search; a camera scan
    // leaves it blank — the name is never claimed to come from the barcode.
    setNameQuery(prefillName || '');

    // 1) Exact barcode / UPC match against the live deal data.
    try {
      const deals = await loadDeals();
      const exact = deals.filter((d) => dealMatchesUpc(d, digits));
      if (exact.length > 0) {
        setMatchedDeals(exact);
        setMatchKind('barcode');
        setLookupState('done');
        return;
      }
    } catch {
      // Fall through to the name lookup; a network blip shouldn't kill the scan.
    }

    // 2) Resolve the UPC to a product name (free, no key — best effort, US
    //    drugstore items are often absent), then match the name against live
    //    deals with the strict brand-first rule. Most in-store UPCs have no
    //    barcode stored in the deal data, but the product name usually
    //    matches a deal title.
    const name = await lookupProductName(digits);
    if (name) {
      setProductName(name);
      setNameQuery(name);
      const tokens = name.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((t) => t.length > 2 && !STOPWORDS.has(t));
      if (tokens.length > 0) {
        try {
          const deals = await loadDeals();
          const scored = deals
            .map((d) => isStrongNameMatch(d, tokens))
            .filter((s): s is { deal: Deal; score: number } => s !== null)
            .sort((a, b) => b.score - a.score)
            .slice(0, 5)
            .map((s) => s.deal);
          if (scored.length > 0) {
            setMatchedDeals(scored);
            setMatchKind('name');
            setLookupState('done');
            return;
          }
        } catch { /* fall through to no-match */ }
      }
    }

    setMatchKind('none');
    setLookupState('done');
  }

  async function searchByName(query: string) {
    const q = query.trim();
    if (!q) return;
    setNameSearching(true);
    try {
      const { deals } = await api.getDeals({ q });
      setNameResults(deals || []);
    } catch {
      setNameResults([]);
    } finally {
      setNameSearching(false);
    }
  }

  function resetScan() {
    stopScanner();
    setScannedCode(null);
    setUpcQuery('');
    setLookupState('idle');
    setMatchedDeals([]);
    setMatchKind('none');
    setProductName(null);
    setNameResults(null);
    setNameQuery('');
    setCameraError(null);
  }

  if (!isOpen) return null;

  const scanning = cameraStatus === 'scanning' || cameraStatus === 'starting';

  return (
    <div
      id="barcode-scanner-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto"
      onClick={onClose}
    >
      <div
        id="barcode-scanner-modal"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg bg-[#0f1422] border border-[#222b3e] rounded-2xl p-6 shadow-2xl my-8 max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 mb-5 pb-3 border-b border-[#222b3e]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-400">
              <ScanBarcode className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">In-Store Barcode Scanner</h2>
              <p className="text-xs text-neutral-400">Scan a UPC in store to check live Snagz deals &amp; coupons</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-[#1a2133] hover:bg-[#252f47] text-neutral-400 hover:text-white"
            aria-label="Close scanner"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live camera viewfinder */}
        <div className="relative mb-4 rounded-2xl bg-[#0b0e17] border border-[#222b3e] overflow-hidden">
          <video
            ref={videoRef}
            className={`w-full aspect-[4/3] object-cover bg-black ${scanning ? '' : 'hidden'}`}
            playsInline
            muted
            autoPlay
          />
          {scanning && (
            <>
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="w-64 h-36 border-2 border-blue-400/90 rounded-xl relative">
                  <div className="absolute -top-0.5 -left-0.5 w-6 h-6 border-t-4 border-l-4 border-blue-400 rounded-tl-lg" />
                  <div className="absolute -top-0.5 -right-0.5 w-6 h-6 border-t-4 border-r-4 border-blue-400 rounded-tr-lg" />
                  <div className="absolute -bottom-0.5 -left-0.5 w-6 h-6 border-b-4 border-l-4 border-blue-400 rounded-bl-lg" />
                  <div className="absolute -bottom-0.5 -right-0.5 w-6 h-6 border-b-4 border-r-4 border-blue-400 rounded-br-lg" />
                  <div className="absolute inset-x-4 top-1/2 h-0.5 bg-red-500 shadow-lg shadow-red-500 animate-pulse" />
                </div>
              </div>
              <div className="absolute bottom-3 left-0 right-0 flex items-center justify-center gap-2">
                {torchSupported && (
                  <button
                    type="button"
                    onClick={toggleTorch}
                    className="px-3 py-1.5 rounded-full bg-black/70 text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    {torchOn ? <FlashlightOff className="w-4 h-4" /> : <Flashlight className="w-4 h-4" />}
                    {torchOn ? 'Flash off' : 'Flash on'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={stopScanner}
                  className="px-3 py-1.5 rounded-full bg-black/70 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <CameraOff className="w-4 h-4" />
                  Stop camera
                </button>
              </div>
            </>
          )}
          {!scanning && (
            <div className="p-6 flex flex-col items-center justify-center">
              <ScanBarcode className="w-12 h-12 text-blue-400/80" />
              <span className="text-xs text-neutral-400 mt-3 font-medium text-center">
                {cameraStatus === 'starting' ? 'Starting camera…' : 'Point your camera at a product barcode'}
              </span>
              <button
                type="button"
                onClick={startCamera}
                disabled={cameraStatus === 'starting'}
                className="mt-4 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-sm flex items-center gap-2 transition-colors"
              >
                <Camera className="w-4 h-4" />
                <span>{cameraStatus === 'starting' ? 'Starting…' : 'Start camera'}</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-2 px-4 py-2 rounded-xl bg-[#1a2133] hover:bg-[#252f47] text-neutral-200 font-semibold text-xs flex items-center gap-2 transition-colors"
              >
                <Upload className="w-4 h-4" />
                <span>Or upload a photo of the barcode</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handlePhotoUpload}
              />
            </div>
          )}
        </div>

        {cameraError && (
          <div className="mb-4 p-3 rounded-xl bg-amber-950/50 border border-amber-500/40 text-xs text-amber-200 flex gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{cameraError}</span>
          </div>
        )}

        {/* Scanned code + lookup status */}
        {scannedCode && (
          <div className="mb-4 flex items-center justify-between gap-2">
            <span className="text-xs text-neutral-300">
              Scanned UPC: <span className="font-mono font-bold text-white">{scannedCode}</span>
              {productName && <span className="text-neutral-400"> — {productName}</span>}
            </span>
            <button
              type="button"
              onClick={resetScan}
              className="text-xs text-blue-400 font-bold hover:underline flex items-center gap-1 shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Scan again
            </button>
          </div>
        )}
        {lookupState === 'looking' && (
          <div className="mb-4 text-xs text-neutral-400 flex items-center gap-2">
            <span className="w-3.5 h-3.5 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
            Checking live Snagz deals for this product…
          </div>
        )}

        {/* Matched deals — real data from /api/deals, never invented prices */}
        {lookupState === 'done' && matchedDeals.length > 0 && (
          <div className="mb-4 space-y-2">
            <div className="text-xs font-bold text-blue-400 flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {matchKind === 'barcode'
                  ? `Found ${matchedDeals.length} live deal${matchedDeals.length > 1 ? 's' : ''} for this barcode`
                  : `No exact barcode match — closest live deals for “${productName}”`}
              </span>
            </div>
            {matchedDeals.map((deal) => {
              const net = getDisplayNetPrice(deal);
              const rawNet = getDealNetPrice(deal);
              const expiry = formatExpirationShort(deal.expiration?.expirationDate, undefined);
              const verdict = verdictForDeal(deal, matchKind === 'barcode' ? 'barcode' : 'name');
              const verdictStyle =
                verdict.verdict === 'GOOD_DEAL'
                  ? 'bg-sky-500/15 border-sky-400/40 text-sky-200'
                  : verdict.verdict === 'FAIR'
                    ? 'bg-[#1a243b] border-[#2d3e61] text-slate-200'
                    : verdict.verdict === 'SKIP'
                      ? 'bg-rose-500/15 border-rose-500/40 text-rose-200'
                      : 'bg-amber-500/15 border-amber-400/40 text-amber-200';
              return (
                <div key={deal.id} className="p-4 rounded-xl bg-blue-950/40 border border-blue-500/40 text-xs">
                  <div className={`mb-2 p-2.5 rounded-lg border ${verdictStyle}`}>
                    <div className="font-extrabold text-sm">{verdict.headline}</div>
                    <div className="mt-0.5">{verdict.reason}</div>
                    <div className="mt-1 font-semibold">{formatPayEarn(verdict.pricing)}</div>
                    <div className="mt-0.5 opacity-80">
                      Evidence: {verdict.truth.label}
                      {verdict.truth.score !== null ? ` (${verdict.truth.score}/100)` : ''}
                    </div>
                    {verdict.pricing.restrictions.slice(0, 2).map((r) => (
                      <div key={r} className="mt-0.5">⚠ {r}</div>
                    ))}
                    {verdict.pricing.portalWarning && (
                      <div className="mt-0.5">⚠ {verdict.pricing.portalWarning}</div>
                    )}
                  </div>
                  <h4 className="font-bold text-white text-sm mb-1">{deal.title}</h4>
                  <div className="text-neutral-400 mb-2">
                    {deal.storeName}
                    {expiry && (
                      <span className={hasLiveExpiry(deal) ? ' text-neutral-400' : ' text-red-400'}>
                        {' '}· ends {expiry}
                      </span>
                    )}
                    {!hasLiveExpiry(deal) && <span className="text-red-400"> · expired / no live date</span>}
                  </div>
                  <div className="flex items-baseline gap-3 my-1">
                    {deal.originalPrice !== undefined && (
                      <span className="text-neutral-400 line-through font-mono">${deal.originalPrice.toFixed(2)}</span>
                    )}
                    {net !== undefined ? (
                      <span className="text-base font-extrabold text-blue-400 font-mono">
                        {net <= 0 ? 'FREE' : `$${net.toFixed(2)}`} final
                      </span>
                    ) : (
                      <span className="text-sm font-bold text-neutral-300">
                        Final price not verified{rawNet !== undefined ? ` (listed $${rawNet.toFixed(2)})` : ''}
                      </span>
                    )}
                  </div>
                  {deal.discountDisplay && (
                    <div className="text-neutral-300">{deal.discountDisplay}</div>
                  )}
                  <div className="mt-3 flex items-center justify-end">
                    {onSelectDeal && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectDeal(deal.id);
                        }}
                        className="text-blue-400 font-bold hover:underline flex items-center gap-1"
                      >
                        View full stack breakdown
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* No match — clear answer + name search instead of a fake product */}
        {lookupState === 'done' && matchedDeals.length === 0 && scannedCode && (
          <div className="mb-4 p-4 rounded-xl bg-[#0b0e17] border border-[#222b3e] text-xs">
            <div className="font-bold text-amber-200 text-sm mb-1">Verdict: insufficient data</div>
            <div className="font-bold text-white text-sm mb-1">No Snagz deal found for this product</div>
            <p className="text-neutral-400 mb-3">
              UPC {scannedCode}{productName ? ` (${productName})` : ''} has no live deal on Snagz right now.
              Try searching by product name — a deal may be listed under a different size or variant.
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={nameQuery}
                onChange={(e) => setNameQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') searchByName(nameQuery); }}
                placeholder="Search deals by product name…"
                className="flex-1 px-3.5 py-2 rounded-xl bg-[#0b0e17] border border-[#222b3e] text-xs text-white placeholder-neutral-500 focus:border-blue-500 focus:outline-none"
              />
              <button
                type="button"
                disabled={nameSearching || !nameQuery.trim()}
                onClick={() => searchByName(nameQuery)}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5"
              >
                <Search className="w-3.5 h-3.5" />
                <span>{nameSearching ? 'Searching…' : 'Search'}</span>
              </button>
            </div>
            {nameResults && (
              <div className="mt-3 space-y-1.5">
                {nameResults.length === 0 && (
                  <div className="text-neutral-400">No deals matched that name either.</div>
                )}
                {nameResults.slice(0, 5).map((deal) => {
                  const net = getDisplayNetPrice(deal);
                  return (
                    <button
                      key={deal.id}
                      type="button"
                      onClick={() => { onClose(); onSelectDeal?.(deal.id); }}
                      className="w-full px-3 py-2 rounded-xl bg-[#1a2133] hover:bg-[#252f47] border border-[#222b3e] text-left flex items-center justify-between gap-2"
                    >
                      <span>
                        <span className="font-semibold block text-neutral-100">{deal.title}</span>
                        <span className="text-[11px] text-neutral-500">{deal.storeName}</span>
                      </span>
                      <span className="font-mono font-bold text-blue-400 shrink-0">
                        {net !== undefined ? (net <= 0 ? 'FREE' : `$${net.toFixed(2)}`) : '—'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Real sample UPCs (verified) — camera-free test of the full flow */}
        <div className="mb-4">
          <div className="text-xs text-neutral-400 mb-2 font-medium">No product handy? Test with a real UPC — then search by name, since almost no live deal stores a barcode:</div>
          <div className="flex flex-col gap-1.5">
            {sampleBarcodes.map((s) => (
              <button
                key={s.upc}
                type="button"
                onClick={() => { setScannedCode(s.upc); setUpcQuery(s.upc); runLookup(s.upc, s.searchName); }}
                className="w-full px-3 py-2 rounded-xl bg-[#0b0e17] hover:bg-[#1a2133] border border-[#222b3e] text-xs text-left flex items-center justify-between text-neutral-200 transition-colors"
              >
                <div>
                  <span className="font-semibold block">{s.name}</span>
                  <span className="text-[11px] text-neutral-500 font-mono">UPC: {s.upc}</span>
                </div>
                <ArrowRight className="w-4 h-4 text-neutral-500" />
              </button>
            ))}
          </div>
        </div>

        {/* Manual UPC Input — now wired to the same real lookup */}
        <div className="flex gap-2">
          <input
            type="text"
            inputMode="numeric"
            value={upcQuery}
            onChange={(e) => setUpcQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && upcQuery.trim()) { setScannedCode(normalizeUpc(upcQuery)); runLookup(upcQuery); } }}
            placeholder="Or type 12-digit UPC barcode..."
            className="flex-1 px-3.5 py-2 rounded-xl bg-[#0b0e17] border border-[#222b3e] text-xs font-mono text-white placeholder-neutral-500 focus:border-blue-500 focus:outline-none"
          />
          <button
            type="button"
            disabled={lookupState === 'looking' || !upcQuery.trim()}
            onClick={() => { setScannedCode(normalizeUpc(upcQuery)); runLookup(upcQuery); }}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 transition-colors"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Check</span>
          </button>
        </div>
      </div>
    </div>
  );
};
