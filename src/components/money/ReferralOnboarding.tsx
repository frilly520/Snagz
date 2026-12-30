import React, { useState } from 'react';
import { ArrowRight, ExternalLink, Layers, X } from 'lucide-react';
// Single source of truth: the owner's real referral links also power the
// /free-money SEO page. Pure data module (no server deps), safe to bundle.
import { REFERRAL_LINKS } from '../../../server/referralLinks';
import { MONEY_STORAGE_KEYS } from './config';

export function hasCompletedOnboarding(): boolean {
  try {
    return localStorage.getItem(MONEY_STORAGE_KEYS.onboardingDone) === '1';
  } catch {
    return true; // storage unavailable: never nag on every load
  }
}

function markOnboardingDone() {
  try {
    localStorage.setItem(MONEY_STORAGE_KEYS.onboardingDone, '1');
  } catch {
    // best-effort
  }
}

/**
 * First-run onboarding: how stacking works, then the referral stack with
 * honest disclosure (these are the site owner's referral links; he gets
 * paid when you qualify, you get the friend bonus, catches shown).
 * Skippable at every step; completion/skip stored in localStorage.
 */
export const ReferralOnboarding: React.FC = () => {
  const [open, setOpen] = useState(() => !hasCompletedOnboarding());
  const [step, setStep] = useState(0);

  if (!open) return null;

  const finish = () => {
    markOnboardingDone();
    setOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to Snagz"
    >
      <div className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-[#0f1422] border border-[#26334f] p-5 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
            Welcome to Snagz · Step {step + 1} of 3
          </div>
          <button
            type="button"
            onClick={finish}
            aria-label="Skip onboarding"
            className="min-w-[38px] min-h-[38px] rounded-xl bg-[#182238] border border-[#2d3d61] text-slate-300 hover:text-white flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {step === 0 && (
          <div className="mt-3">
            <h2 className="text-xl font-black text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-sky-400" /> Stacking, in plain English
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-300 leading-relaxed list-disc pl-5">
              <li>A <strong className="text-white">stack</strong> layers a sale price + store coupon + manufacturer coupon + rewards/cashback on the same purchase.</li>
              <li>Snagz shows two numbers: what you <strong className="text-white">pay at checkout today</strong>, and the <strong className="text-white">true net</strong> after rewards and rebates come back later. Delayed money is never counted as checkout savings.</li>
              <li><strong className="text-white">FREE means $0.00 at checkout.</strong> Free-with-purchase, free trials, and free shipping are labeled separately — never as free.</li>
              <li>Every deal carries an expiry. Expired deals get pulled, not left up to waste your trip.</li>
            </ul>
          </div>
        )}

        {step === 1 && (
          <div className="mt-3">
            <h2 className="text-xl font-black text-white">The referral stack</h2>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              These cashback apps pay a sign-up bonus when you join through a referral
              link. <strong className="text-white">Disclosure:</strong> these are the
              Snagz owner&rsquo;s referral links — he gets the payout shown, you get the
              friend bonus, and the catch (spend requirement, wait time) is printed on
              every card. Nothing here is instant cash.
            </p>
            <div className="mt-3 space-y-2.5">
              {REFERRAL_LINKS.map((r) => (
                <div key={r.id} className="rounded-xl bg-[#0b0e17] border border-[#222b3e] p-3.5">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <span className="font-bold text-white text-sm">{r.name}</span>
                    <span className="text-xs font-bold text-sky-300">
                      You get: {r.friendGets}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400 leading-relaxed">{r.blurb}</p>
                  <p className="mt-1 text-xs text-amber-200/90 leading-relaxed">
                    The catch: {r.catch}
                  </p>
                  <div className="mt-2 flex items-center gap-3 flex-wrap">
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer sponsored"
                      className="inline-flex items-center gap-1 text-xs font-bold text-blue-400 hover:text-blue-300"
                    >
                      Join {r.name} <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    {r.code && (
                      <span className="text-xs text-slate-400">
                        or use code <span className="font-mono font-bold text-slate-200">{r.code}</span>
                      </span>
                    )}
                    <span className="text-[11px] text-slate-500">Owner gets {r.payout}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="mt-3">
            <h2 className="text-xl font-black text-white">How to run the stack</h2>
            <ol className="mt-3 space-y-2.5 text-sm text-slate-300 leading-relaxed list-decimal pl-5">
              <li>Join the cashback apps above <em>before</em> you shop — bonuses usually require the link/code first.</li>
              <li>Start every online order from Rakuten or TopCashback so the purchase tracks.</li>
              <li>Clip the store + manufacturer coupons Snagz lists for the deal.</li>
              <li>After checkout, scan the receipt into Ibotta/Fetch for the rebate layer.</li>
              <li>Check the true-net number before you buy — if the delayed money isn&rsquo;t worth the wait, skip it.</li>
            </ol>
            <p className="mt-3 text-xs text-slate-500 leading-relaxed">
              Full details live on the <a href="/free-money" className="text-blue-400 hover:text-blue-300 font-semibold">Free Money</a> page.
              Referral terms are set by each company and can change — the terms on their
              sign-up page are the ones that count.
            </p>
          </div>
        )}

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={finish}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#182238] hover:bg-[#22304f] border border-[#2d3d61] text-slate-200 text-sm font-bold active:scale-[0.98] transition-all"
          >
            Skip
          </button>
          {step < 2 ? (
            <button
              type="button"
              onClick={() => setStep(step + 1)}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
            >
              Next <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={finish}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold active:scale-[0.98] transition-all"
            >
              Start snagging
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
