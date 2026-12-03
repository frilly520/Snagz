import React, { useEffect, useMemo, useState } from 'react';
import {
  TreePine,
  Gift,
  Clock,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  MapPin,
  Dices,
  Fuel,
  CalendarDays,
  BadgeCheck,
  Sparkles,
} from 'lucide-react';
import {
  ADVENT_DAYS,
  ONGOING_PROGRAMS,
  CHRISTMAS_2026,
  getAdventDayStatus,
  type AdventDeal,
  type AdventDealStatus,
} from '../data/christmasAdvent';

const STATUS_META: Record<AdventDealStatus, { label: string; classes: string }> = {
  confirmed: { label: 'Verified', classes: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40' },
  calendar: { label: 'Calendar-listed — confirm in app', classes: 'bg-amber-500/15 text-amber-200 border-amber-400/40' },
  'single-source': { label: 'Unconfirmed — single source', classes: 'bg-amber-500/15 text-amber-200 border-amber-400/40' },
  local: { label: 'LOCAL ONLY', classes: 'bg-orange-500/15 text-orange-200 border-orange-400/40' },
  surprise: { label: 'Revealed in app that day', classes: 'bg-sky-500/15 text-sky-200 border-sky-400/40' },
};

function StatusBadge({ status }: { status: AdventDealStatus }) {
  const meta = STATUS_META[status];
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap ${meta.classes}`}>
      {status === 'confirmed' && <BadgeCheck className="w-3 h-3" />}
      {status === 'calendar' && <AlertTriangle className="w-3 h-3" />}
      {status === 'single-source' && <AlertTriangle className="w-3 h-3" />}
      {status === 'local' && <MapPin className="w-3 h-3" />}
      {status === 'surprise' && <Sparkles className="w-3 h-3" />}
      {meta.label}
    </span>
  );
}

function DealRow({ deal }: { deal: AdventDeal }) {
  return (
    <li className="py-2.5 first:pt-0 last:pb-0 border-b border-[#1e283e] last:border-0">
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <span className="text-sm font-bold text-white">{deal.chain}</span>
        <StatusBadge status={deal.status} />
      </div>
      <p className="text-sm text-slate-200 mt-0.5 leading-snug">{deal.offer}</p>
      <p className="text-xs text-slate-400 mt-0.5 leading-snug">{deal.terms}</p>
      {deal.note && (
        <p className="text-xs text-amber-200/90 mt-1 leading-snug flex items-start gap-1">
          <AlertTriangle className="w-3 h-3 mt-0.5 shrink-0" />
          <span>{deal.note}</span>
        </p>
      )}
    </li>
  );
}

export function useCountdown(target: Date) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return useMemo(() => {
    const diffMs = target.getTime() - now.getTime();
    const done = diffMs <= 0;
    const totalSeconds = Math.max(0, Math.floor(diffMs / 1000));
    return {
      done,
      days: Math.floor(totalSeconds / 86400),
      hours: Math.floor((totalSeconds % 86400) / 3600),
      minutes: Math.floor((totalSeconds % 3600) / 60),
      seconds: totalSeconds % 60,
    };
  }, [now, target]);
}

export const ChristmasAdvent: React.FC = () => {
  const countdown = useCountdown(CHRISTMAS_2026);
  const todayDay = new Date().getMonth() === 11 ? new Date().getDate() : null;
  const [expandedDays, setExpandedDays] = useState<Set<number>>(() => {
    // Past days start collapsed; today + upcoming start open.
    const open = new Set<number>();
    ADVENT_DAYS.forEach((d) => {
      if (getAdventDayStatus(d.day) !== 'past') open.add(d.day);
    });
    return open;
  });

  const toggleDay = (day: number) => {
    setExpandedDays((prev) => {
      const next = new Set(prev);
      if (next.has(day)) next.delete(day);
      else next.add(day);
      return next;
    });
  };

  const todayEntry = todayDay !== null ? ADVENT_DAYS.find((d) => d.day === todayDay) : undefined;
  const timeUnits = [
    { label: 'Days', value: countdown.days },
    { label: 'Hours', value: countdown.hours },
    { label: 'Minutes', value: countdown.minutes },
    { label: 'Seconds', value: countdown.seconds },
  ];

  return (
    <div className="space-y-6">
      {/* Hero + countdown */}
      <section className="rounded-2xl bg-gradient-to-br from-[#101a33] via-[#0d1428] to-[#0a0d14] border border-[#24304a] overflow-hidden">
        <div className="p-5 sm:p-7">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-600/20 border border-blue-400/40 flex items-center justify-center shrink-0">
              <TreePine className="w-6 h-6 text-blue-300" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-2 flex-wrap">
                25 Days til Christmas
                <span className="text-xs font-bold px-2 py-1 rounded-full bg-red-500/15 text-red-300 border border-red-400/40">Dec 1–25, 2026</span>
              </h1>
              <p className="text-sm text-slate-400 mt-1 max-w-2xl">
                A free item or deal every day from gas stations and restaurants — Kwik Trip / Kwik Star,
                Casey&rsquo;s, 7-Eleven, Murphy USA, Dash In and more. Every entry below was verified
                against a real source; nothing here was invented. If a day has no verified deal, it says so.
              </p>
            </div>
          </div>

          {/* Live countdown clock */}
          <div className="mt-5" aria-live="off">
            {countdown.done ? (
              <p className="text-xl font-black text-white flex items-center gap-2">
                <Gift className="w-5 h-5 text-blue-300" /> Merry Christmas! The 25 days are over — check back next December.
              </p>
            ) : (
              <>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-2">
                  <Clock className="w-3.5 h-3.5 text-blue-300" /> Counting down to Christmas Day — Dec 25, 2026
                </p>
                <div className="grid grid-cols-4 gap-2 sm:gap-3 max-w-xl">
                  {timeUnits.map((u) => (
                    <div key={u.label} className="rounded-xl bg-[#0a0d14]/80 border border-[#24304a] px-2 py-3 text-center">
                      <div className="text-2xl sm:text-3xl font-black font-mono text-white tabular-nums">
                        {String(u.value).padStart(2, '0')}
                      </div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mt-0.5">{u.label}</div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Today's deals, featured */}
      {todayEntry && getAdventDayStatus(todayEntry.day) === 'today' && (
        <section className="rounded-2xl bg-blue-600/10 border border-blue-500/40 p-5 sm:p-6">
          <h2 className="text-lg font-black text-white flex items-center gap-2">
            <Gift className="w-5 h-5 text-blue-300" />
            Today — Dec {todayEntry.day}, {todayEntry.weekday}
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-blue-600 text-white">TODAY</span>
          </h2>
          <ul className="mt-3">
            {todayEntry.deals.map((deal, i) => (
              <React.Fragment key={`${deal.chain}-${i}`}>
                <DealRow deal={deal} />
              </React.Fragment>
            ))}
          </ul>
        </section>
      )}

      {/* Advent calendar grid */}
      <section>
        <h2 className="text-xl font-black text-white flex items-center gap-2 mb-1">
          <CalendarDays className="w-5 h-5 text-blue-300" /> The Advent Calendar — Dec 1–25
        </h2>
        <p className="text-sm text-slate-400 mb-4">
          Past days are greyed out and marked ended so nobody chases an expired deal. Tap any day to open or close it.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ADVENT_DAYS.map((entry) => {
            const status = getAdventDayStatus(entry.day);
            const isOpen = expandedDays.has(entry.day);
            const isPast = status === 'past';
            const isToday = status === 'today';
            return (
              <article
                key={entry.day}
                className={`rounded-2xl border overflow-hidden transition-colors ${
                  isToday
                    ? 'bg-[#121a30] border-blue-500/60 shadow-lg shadow-blue-950/40'
                    : isPast
                      ? 'bg-[#0d1119] border-[#1c253a] opacity-70'
                      : 'bg-[#111726] border-[#222d44]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleDay(entry.day)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-2 px-4 py-3 text-left"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-base shrink-0 ${
                        isToday
                          ? 'bg-blue-600 text-white'
                          : isPast
                            ? 'bg-[#1a2236] text-slate-500'
                            : 'bg-[#1a243b] text-blue-200'
                      }`}
                    >
                      {entry.day}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-white truncate">
                        Dec {entry.day} · {entry.weekday}
                      </span>
                      <span className="block text-xs text-slate-400 truncate">
                        {entry.deals.length} deal{entry.deals.length === 1 ? '' : 's'} listed
                      </span>
                    </span>
                  </span>
                  <span className="flex items-center gap-2 shrink-0">
                    {isPast && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-500/15 text-slate-400 border border-slate-500/30">ENDED</span>
                    )}
                    {isToday && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-600 text-white">TODAY</span>
                    )}
                    {isOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                  </span>
                </button>
                {isOpen && (
                  <ul className="px-4 pb-4">
                    {entry.deals.length === 0 ? (
                      <li className="text-sm text-slate-400 py-2">No verified deal listed for this day.</li>
                    ) : (
                      entry.deals.map((deal, i) => (
                        <React.Fragment key={`${deal.chain}-${i}`}>
                          <DealRow deal={deal} />
                        </React.Fragment>
                      ))
                    )}
                  </ul>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* Ongoing December programs */}
      <section>
        <h2 className="text-xl font-black text-white flex items-center gap-2 mb-1">
          <Fuel className="w-5 h-5 text-blue-300" /> All-December Programs
        </h2>
        <p className="text-sm text-slate-400 mb-4">
          These run across December rather than on one day — same verification rules, nothing invented.
        </p>
        <div className="rounded-2xl bg-[#111726] border border-[#222d44] divide-y divide-[#1e283e]">
          {ONGOING_PROGRAMS.map((program, i) => (
            <div key={i} className="px-4 sm:px-5 py-4">
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <span className="text-sm font-bold text-white">{program.chain}</span>
                <span className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-bold text-slate-400">{program.dates}</span>
                  <StatusBadge status={program.status} />
                </span>
              </div>
              <p className="text-sm text-slate-200 mt-0.5 leading-snug">{program.offer}</p>
              <p className="text-xs text-slate-400 mt-0.5 leading-snug">{program.terms}</p>
              {program.note && (
                <p className="text-xs text-amber-200/90 mt-1 leading-snug flex items-start gap-1">
                  {program.chain === 'Circle K' ? (
                    <Dices className="w-3 h-3 mt-0.5 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-3 h-3 mt-0.5 shrink-0" />
                  )}
                  <span>{program.note}</span>
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Honesty footer */}
      <section className="rounded-2xl bg-[#111726] border border-[#222d44] p-5 sm:p-6 text-sm text-slate-300 space-y-2">
        <h2 className="text-base font-black text-white">How to read this calendar — and what&rsquo;s NOT here</h2>
        <p>
          <strong className="text-white">Casey&rsquo;s Dec 4–25</strong> items come from a published calendar graphic.
          Casey&rsquo;s itself said it reveals each day&rsquo;s offer in the app each morning, so those days are
          marked &ldquo;calendar-listed&rdquo; — check the app that day before you drive.
        </p>
        <p>
          <strong className="text-white">7-Eleven, Murphy USA and Dash In</strong> mostly reveal each day&rsquo;s
          item in-app that morning — only the named days are listed here; the rest say &ldquo;revealed in app.&rdquo;
        </p>
        <p>
          <strong className="text-white">Circle K &ldquo;31 Days&rdquo; is a scratch-to-win game</strong>, not a
          guaranteed daily freebie. Most players won&rsquo;t win the daily instant prize.
        </p>
        <p>
          We checked and found <strong className="text-white">no real December 2026 advent program</strong> for:
          Maverik (only the 15¢/gal Nitro fuel discount — listed above), Burger King (its advent calendar was
          announced, then cancelled), McDonald&rsquo;s US (no national advent calendar), Sheetz (its &ldquo;advent
          calendar&rdquo; posts were a joke), Kum &amp; Go, Holiday Stationstores, Love&rsquo;s, Pilot / Flying J,
          or Speedway (shares 7-Eleven&rsquo;s offers). DQ and Chick-fil-A calendars are local franchisee
          programs, flagged LOCAL ONLY where listed. Starbucks for Life and Sheetz free holiday coffee were
          not yet announced/confirmed for 2026, so they&rsquo;re not listed as deals.
        </p>
        <p className="text-xs text-slate-500">
          Researched Dec 3, 2026. Offers can change or sell out — always confirm in the store&rsquo;s app before you go.
        </p>
      </section>
    </div>
  );
};

export default ChristmasAdvent;
