import React, { useEffect, useMemo, useState } from 'react';
import { X, Camera, CheckCircle2, AlertCircle, Trash2, Receipt } from 'lucide-react';
import type { Deal } from '../types';
import { buildTripPlan, money } from './dealTruth';

interface ReceiptScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Saved deals — their trip checkout total pre-fills the prediction. */
  savedDeals?: Deal[];
}

export interface ReceiptProof {
  id: string;
  createdAt: string;
  storeName: string;
  predictedCheckout: number;
  receiptTotal: number;
  difference: number;
  verdict: 'MATCH' | 'CLOSE' | 'MISMATCH';
  /** Downscaled photo, stored ONLY in this browser's localStorage. */
  photoDataUrl?: string;
}

const STORAGE_KEY = 'snagz.receiptProofs.v1';

function loadProofs(): ReceiptProof[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function verdictFor(predicted: number, actual: number): ReceiptProof['verdict'] {
  const diff = Math.abs(actual - predicted);
  if (diff <= 0.5) return 'MATCH';
  if (diff <= 2) return 'CLOSE';
  return 'MISMATCH';
}

/** Parse a TOTAL line from pasted receipt text, locally. No upload. */
export function parseReceiptTotal(text: string): number | null {
  const lines = text.split('\n');
  let best: number | null = null;
  for (const line of lines) {
    if (!/\b(total|amount due|balance due)\b/i.test(line)) continue;
    if (/subtotal|tax|savings/i.test(line)) continue;
    const m = line.match(/\$?\s*(\d{1,4}(?:,\d{3})*\.\d{2})/);
    if (m) best = Number(m[1].replace(/,/g, ''));
  }
  return best;
}

/**
 * Receipt proof: enter/attach what you actually paid, compare it with the
 * predicted checkout total, and keep the proof in localStorage only.
 * Nothing is uploaded — no AI scan, no new service, no invented
 * "missed savings".
 */
export const ReceiptScannerModal: React.FC<ReceiptScannerModalProps> = ({
  isOpen,
  onClose,
  savedDeals = [],
}) => {
  const trip = useMemo(() => buildTripPlan(savedDeals), [savedDeals]);
  const [storeName, setStoreName] = useState('');
  const [predicted, setPredicted] = useState('');
  const [receiptTotal, setReceiptTotal] = useState('');
  const [receiptText, setReceiptText] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [photoNote, setPhotoNote] = useState<string | null>(null);
  const [proofs, setProofs] = useState<ReceiptProof[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setProofs(loadProofs());
    if (trip.checkoutToday > 0) setPredicted(trip.checkoutToday.toFixed(2));
    if (trip.stores.length === 1) setStoreName(trip.stores[0].storeName);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!isOpen) return null;

  const predictedNum = Number(predicted);
  const actualNum = Number(receiptTotal);
  const canCompare =
    predicted.trim() !== '' &&
    receiptTotal.trim() !== '' &&
    Number.isFinite(predictedNum) &&
    Number.isFinite(actualNum) &&
    predictedNum >= 0 &&
    actualNum >= 0;
  const liveVerdict = canCompare ? verdictFor(predictedNum, actualNum) : null;
  const liveDiff = canCompare ? Number((actualNum - predictedNum).toFixed(2)) : null;

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoNote(null);
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxSide = 800;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('no canvas');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setPhotoDataUrl(canvas.toDataURL('image/jpeg', 0.7));
        setPhotoNote('Photo attached — stored only in this browser, never uploaded.');
      } catch {
        setPhotoDataUrl(undefined);
        setPhotoNote('Could not process that photo; you can still save the totals as proof.');
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setPhotoNote('Could not read that photo; you can still save the totals as proof.');
    };
    img.src = url;
  };

  const handleParseText = () => {
    const total = parseReceiptTotal(receiptText);
    if (total !== null) {
      setReceiptTotal(total.toFixed(2));
      setError(null);
    } else {
      setError('No TOTAL line found in that text — type the receipt total manually.');
    }
  };

  const saveProof = () => {
    if (!canCompare || liveVerdict === null || liveDiff === null) {
      setError('Enter both the predicted checkout and the receipt total first.');
      return;
    }
    const proof: ReceiptProof = {
      id: `proof-${Date.now()}`,
      createdAt: new Date().toISOString(),
      storeName: storeName.trim() || 'Unspecified store',
      predictedCheckout: Number(predictedNum.toFixed(2)),
      receiptTotal: Number(actualNum.toFixed(2)),
      difference: liveDiff,
      verdict: liveVerdict,
      photoDataUrl,
    };
    const next = [proof, ...proofs].slice(0, 50);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setProofs(next);
      setError(null);
    } catch {
      // Quota: retry without the photo rather than losing the proof.
      try {
        const withoutPhoto = [{ ...proof, photoDataUrl: undefined }, ...proofs].slice(0, 50);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(withoutPhoto));
        setProofs(withoutPhoto);
        setPhotoNote('Browser storage was full, so the proof saved without the photo.');
        setError(null);
      } catch {
        setError('Could not save proof — browser local storage is unavailable or full.');
      }
    }
  };

  const deleteProof = (id: string) => {
    const next = proofs.filter((p) => p.id !== id);
    setProofs(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* in-memory state already updated */
    }
  };

  const verdictStyle = (v: ReceiptProof['verdict']) =>
    v === 'MATCH'
      ? 'bg-sky-500/15 border-sky-400/40 text-sky-200'
      : v === 'CLOSE'
        ? 'bg-[#1a243b] border-[#2d3e61] text-slate-200'
        : 'bg-rose-500/15 border-rose-500/40 text-rose-200';

  return (
    <div
      id="receipt-scanner-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto"
      onClick={onClose}
    >
      <div
        id="receipt-scanner-modal"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl bg-[#0f1422] border border-[#222b3e] rounded-2xl p-6 sm:p-7 shadow-2xl my-8 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between gap-4 mb-6 pb-4 border-b border-[#222b3e]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-400">
              <Receipt className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Receipt Proof</h2>
              <p className="text-xs text-neutral-400">
                Compare what you actually paid with the predicted checkout.
                Stored only in this browser — nothing is uploaded.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt proof"
            className="p-2 rounded-xl bg-[#1a2133] hover:bg-[#252f47] text-neutral-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          {trip.checkoutToday > 0 && (
            <div className="text-xs text-slate-300 p-3 rounded-xl bg-blue-950/40 border border-blue-500/30">
              Predicted checkout from your saved-deal trip: <strong className="text-white">{money(trip.checkoutToday)}</strong>
              {trip.delayedValue > 0 &&
                ` (plus ${money(trip.delayedValue)} delayed earn-back, net ${money(trip.trueNet)} — earn-back is not register money, so it is not in the prediction)`}
              . Edit it below if this receipt is for something else.
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block">
              <span className="block text-xs font-semibold text-neutral-300 mb-1.5">Store</span>
              <input
                type="text"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                placeholder="e.g. CVS Pharmacy"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0e17] border border-[#222b3e] text-sm text-white placeholder-neutral-600 focus:border-blue-500 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-semibold text-neutral-300 mb-1.5">Predicted checkout ($)</span>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                value={predicted}
                onChange={(e) => setPredicted(e.target.value)}
                placeholder="0.00"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0e17] border border-[#222b3e] text-sm font-mono text-white placeholder-neutral-600 focus:border-blue-500 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-semibold text-neutral-300 mb-1.5">Receipt total paid ($)</span>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                value={receiptTotal}
                onChange={(e) => setReceiptTotal(e.target.value)}
                placeholder="0.00"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0e17] border border-[#222b3e] text-sm font-mono text-white placeholder-neutral-600 focus:border-blue-500 focus:outline-none"
              />
            </label>
          </div>

          {liveVerdict && liveDiff !== null && (
            <div className={`p-3.5 rounded-xl border text-sm flex items-center gap-2 ${verdictStyle(liveVerdict)}`}>
              {liveVerdict === 'MISMATCH' ? (
                <AlertCircle className="w-5 h-5 shrink-0" />
              ) : (
                <CheckCircle2 className="w-5 h-5 shrink-0" />
              )}
              <span>
                <strong>
                  {liveVerdict === 'MATCH'
                    ? 'Match'
                    : liveVerdict === 'CLOSE'
                      ? 'Close'
                      : 'Mismatch'}
                </strong>{' '}
                — paid {money(actualNum)} vs predicted {money(predictedNum)} (
                {liveDiff === 0
                  ? 'exact'
                  : liveDiff > 0
                    ? `${money(liveDiff)} more than predicted`
                    : `${money(Math.abs(liveDiff))} less than predicted`}
                ). Tax and unlisted items commonly explain small differences.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#222b3e] hover:border-blue-500/60 rounded-2xl p-5 bg-[#0b0e17]/60 cursor-pointer">
              <Camera className="w-8 h-8 text-blue-400 mb-2" />
              <span className="font-bold text-sm text-neutral-200">
                {photoDataUrl ? 'Replace receipt photo' : 'Attach receipt photo'}
              </span>
              <span className="text-xs text-neutral-500 mt-1 text-center">
                Kept in this browser only (localStorage), never uploaded.
              </span>
              <input type="file" accept="image/*" onChange={handlePhoto} className="hidden" />
            </label>
            {photoDataUrl ? (
              <img
                src={photoDataUrl}
                alt="Attached receipt"
                className="rounded-2xl border border-[#222b3e] max-h-44 w-full object-contain bg-black"
              />
            ) : (
              <div className="rounded-2xl border border-[#222b3e] bg-[#0b0e17]/60 p-4 text-xs text-neutral-400 flex items-center">
                No photo attached. Totals alone still count as proof; a photo
                makes it checkable later.
              </div>
            )}
          </div>
          {photoNote && <div className="text-xs text-slate-400">{photoNote}</div>}

          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
              Or paste receipt text — the TOTAL line is read locally
            </label>
            <textarea
              rows={4}
              value={receiptText}
              onChange={(e) => setReceiptText(e.target.value)}
              placeholder={'STORE\nITEM  $3.99\nTOTAL  $3.99'}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0e17] border border-[#222b3e] text-xs font-mono text-neutral-200 placeholder-neutral-600 focus:border-blue-500 focus:outline-none"
            />
            <button
              type="button"
              disabled={!receiptText.trim()}
              onClick={handleParseText}
              className="mt-2 px-4 py-2 rounded-xl bg-[#1a2133] hover:bg-[#252f47] disabled:opacity-50 text-neutral-200 text-xs font-bold"
            >
              Read total from text
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            disabled={!canCompare}
            onClick={saveProof}
            className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-sm"
          >
            Save receipt proof locally
          </button>

          {proofs.length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-2">
                Saved proofs ({proofs.length}) — this browser only
              </h3>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {proofs.map((proof) => (
                  <div
                    key={proof.id}
                    className="p-3 rounded-xl bg-[#0b0e17] border border-[#222b3e] text-xs flex items-center gap-3"
                  >
                    {proof.photoDataUrl && (
                      <img
                        src={proof.photoDataUrl}
                        alt={`Receipt from ${proof.storeName}`}
                        className="w-12 h-12 rounded-lg object-cover border border-[#222b3e] shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-neutral-100 truncate">
                        {proof.storeName} · {new Date(proof.createdAt).toLocaleDateString()}
                      </div>
                      <div className="text-neutral-400">
                        Paid {money(proof.receiptTotal)} vs predicted {money(proof.predictedCheckout)} (
                        {proof.difference === 0
                          ? 'exact'
                          : proof.difference > 0
                            ? `+${money(proof.difference)}`
                            : `−${money(Math.abs(proof.difference))}`}
                        )
                      </div>
                    </div>
                    <span className={`px-2 py-1 rounded-lg border font-bold shrink-0 ${verdictStyle(proof.verdict)}`}>
                      {proof.verdict}
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteProof(proof.id)}
                      aria-label="Delete this proof"
                      className="p-1.5 text-slate-500 hover:text-rose-400 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
