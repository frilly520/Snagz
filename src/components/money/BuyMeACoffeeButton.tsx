import React from 'react';
import { Coffee } from 'lucide-react';
import { BUY_ME_A_COFFEE_URL } from './config';

/**
 * Renders ONLY when BUY_ME_A_COFFEE_URL is set in ./config.ts.
 * No URL exists in the repo/history and we never invent one, so this is
 * invisible until Brice pastes his real Buy Me a Coffee link there.
 */
export const BuyMeACoffeeButton: React.FC<{ className?: string }> = ({ className = '' }) => {
  const url = BUY_ME_A_COFFEE_URL.trim();
  if (!url || !/^https:\/\/(www\.)?buymeacoffee\.com\//i.test(url)) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-neutral-950 text-sm font-extrabold active:scale-[0.98] transition-all ${className}`}
    >
      <Coffee className="w-4 h-4" />
      Buy me a coffee
    </a>
  );
};
