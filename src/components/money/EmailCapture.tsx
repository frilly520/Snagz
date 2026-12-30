import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Mail } from 'lucide-react';
import { MONEY_STORAGE_KEYS, readJson, writeJson } from './config';
import { BuyMeACoffeeButton } from './BuyMeACoffeeButton';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface QueuedSignup {
  email: string;
  zip?: string;
  queuedAt: string;
}

type Status =
  | { kind: 'idle' }
  | { kind: 'sending' }
  | { kind: 'subscribed'; message: string }
  | { kind: 'queued'; message: string }
  | { kind: 'error'; message: string };

async function postSubscribe(email: string, zip?: string): Promise<{ ok: boolean; status: number; message: string }> {
  const res = await fetch('/api/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(zip ? { email, zip } : { email }),
  });
  let body: any = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  return {
    ok: res.ok && body?.ok === true,
    status: res.status,
    message: typeof body?.message === 'string' ? body.message : typeof body?.error === 'string' ? body.error : '',
  };
}

function queueSignup(email: string, zip?: string) {
  const queue = readJson<QueuedSignup[]>(MONEY_STORAGE_KEYS.emailQueue, []);
  if (!queue.some((q) => q.email === email)) {
    queue.push({ email, zip, queuedAt: new Date().toISOString() });
    writeJson(MONEY_STORAGE_KEYS.emailQueue, queue);
  }
}

/**
 * Weekly-deals email capture against the existing POST /api/subscribe
 * (Mailchimp) endpoint. Honest states only:
 *  - "Subscribed" is shown ONLY when the server confirms ok:true.
 *  - If signup isn't switched on yet (503: MAILCHIMP_API_KEY /
 *    MAILCHIMP_AUDIENCE_ID not set in Vercel) or the request fails, the
 *    address is queued on THIS device only, the copy says exactly that,
 *    and we retry the queue on the next visit.
 */
export const EmailCapture: React.FC = () => {
  const [email, setEmail] = useState('');
  const [zip, setZip] = useState('');
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const retriedRef = useRef(false);

  // Retry any device-queued signups once per visit (e.g. after Brice
  // switches Mailchimp on). Only removed from the queue on real success.
  useEffect(() => {
    if (retriedRef.current) return;
    retriedRef.current = true;
    const queue = readJson<QueuedSignup[]>(MONEY_STORAGE_KEYS.emailQueue, []);
    if (queue.length === 0) return;
    (async () => {
      const remaining: QueuedSignup[] = [];
      for (const item of queue) {
        try {
          const result = await postSubscribe(item.email, item.zip);
          if (!result.ok) remaining.push(item);
        } catch {
          remaining.push(item);
        }
      }
      writeJson(MONEY_STORAGE_KEYS.emailQueue, remaining);
      if (remaining.length < queue.length) {
        setStatus({ kind: 'subscribed', message: 'Your queued signup went through — you are on the list.' });
      }
    })();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const cleanZip = zip.trim();
    if (!EMAIL_RE.test(cleanEmail)) {
      setStatus({ kind: 'error', message: 'Please enter a valid email address.' });
      return;
    }
    if (cleanZip && !/^\d{5}(-\d{4})?$/.test(cleanZip)) {
      setStatus({ kind: 'error', message: 'ZIP code should be 5 digits.' });
      return;
    }
    setStatus({ kind: 'sending' });
    try {
      const result = await postSubscribe(cleanEmail, cleanZip || undefined);
      if (result.ok) {
        setStatus({ kind: 'subscribed', message: result.message || 'Subscribed.' });
        setEmail('');
        setZip('');
      } else if (result.status === 400) {
        setStatus({ kind: 'error', message: result.message || 'Please check your email and try again.' });
      } else {
        queueSignup(cleanEmail, cleanZip || undefined);
        setStatus({
          kind: 'queued',
          message:
            'Not subscribed yet — email signup is not switched on. We saved your address on this device only and will retry automatically next time you visit.',
        });
      }
    } catch {
      queueSignup(cleanEmail, cleanZip || undefined);
      setStatus({
        kind: 'queued',
        message:
          'Not subscribed yet — we could not reach the signup service. We saved your address on this device only and will retry automatically next time you visit.',
      });
    }
  };

  return (
    <section
      aria-label="Weekly deals email signup"
      className="mb-5 rounded-2xl border border-[#26334f] bg-[#0f1422] px-4 sm:px-5 py-4 sm:py-5"
    >
      <div className="flex flex-col md:flex-row md:items-center gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-sky-300">
            <Mail className="w-4 h-4" /> Weekly deals email
          </div>
          <p className="mt-1 text-sm text-slate-300">
            The best verified stacks and freebies, once a week. No spam, unsubscribe anytime.
          </p>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2 shrink-0 w-full md:w-auto">
          <label className="sr-only" htmlFor="snagz-email-capture">Email address</label>
          <input
            id="snagz-email-capture"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0b101d] border border-[#263452] text-white text-sm placeholder-slate-500 focus:outline-none focus:border-blue-500 w-full sm:w-60"
          />
          <label className="sr-only" htmlFor="snagz-email-zip">ZIP code (optional)</label>
          <input
            id="snagz-email-zip"
            type="text"
            inputMode="numeric"
            autoComplete="postal-code"
            value={zip}
            onChange={(e) => setZip(e.target.value)}
            placeholder="ZIP (optional)"
            className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0b101d] border border-[#263452] text-white text-sm placeholder-slate-500 focus:outline-none focus:border-blue-500 w-full sm:w-32"
          />
          <button
            type="submit"
            disabled={status.kind === 'sending'}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-sm font-bold active:scale-[0.98] transition-all whitespace-nowrap"
          >
            {status.kind === 'sending' ? 'Signing up…' : 'Sign me up'}
          </button>
          <BuyMeACoffeeButton />
        </form>
      </div>
      {status.kind !== 'idle' && status.kind !== 'sending' && (
        <p
          role="status"
          className={`mt-3 text-sm flex items-start gap-1.5 ${
            status.kind === 'subscribed'
              ? 'text-sky-200'
              : status.kind === 'error'
                ? 'text-rose-300'
                : 'text-amber-200'
          }`}
        >
          {status.kind === 'subscribed' && <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />}
          <span>{status.message}</span>
        </p>
      )}
    </section>
  );
};
