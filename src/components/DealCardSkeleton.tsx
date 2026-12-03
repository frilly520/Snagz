import React from 'react';

interface DealCardSkeletonProps {
  count?: number;
  columns?: 2 | 3;
}

export const DealCardSkeleton: React.FC<DealCardSkeletonProps> = ({
  count = 6,
  columns = 3
}) => {
  const gridClass =
    columns === 2
      ? 'grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6'
      : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6';

  return (
    <div className={gridClass} aria-busy="true" aria-label="Loading deals">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-2xl bg-[#121726] border border-[#222c42] p-5 sm:p-6 flex flex-col justify-between min-h-[320px] overflow-hidden"
        >
          <div>
            {/* Store row */}
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl skeleton-shimmer shrink-0" />
                <div className="space-y-2">
                  <div className="h-4 w-28 rounded-md skeleton-shimmer" />
                  <div className="h-3 w-20 rounded-md skeleton-shimmer" />
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-9 h-9 rounded-xl skeleton-shimmer" />
                <div className="w-9 h-9 rounded-xl skeleton-shimmer" />
              </div>
            </div>

            {/* Status badges */}
            <div className="flex items-center gap-2 mb-3.5">
              <div className="h-6 w-24 rounded-full skeleton-shimmer" />
              <div className="h-6 w-20 rounded-full skeleton-shimmer" />
            </div>

            {/* Title & Description */}
            <div className="space-y-2 mb-3">
              <div className="h-5 w-full rounded-md skeleton-shimmer" />
              <div className="h-5 w-4/5 rounded-md skeleton-shimmer" />
            </div>
            <div className="space-y-1.5 mb-5">
              <div className="h-3.5 w-full rounded-md skeleton-shimmer" />
              <div className="h-3.5 w-3/4 rounded-md skeleton-shimmer" />
            </div>
          </div>

          {/* Pricing + CTAs */}
          <div className="pt-4 border-t border-[#1e273c] space-y-4">
            <div className="flex items-baseline justify-between">
              <div className="flex items-baseline gap-2.5">
                <div className="h-8 w-24 rounded-lg skeleton-shimmer" />
                <div className="h-4 w-14 rounded-md skeleton-shimmer" />
              </div>
              <div className="h-7 w-24 rounded-lg skeleton-shimmer" />
            </div>

            <div className="flex items-center gap-2.5">
              <div className="h-11 flex-1 rounded-xl skeleton-shimmer" />
              <div className="h-11 w-28 rounded-xl skeleton-shimmer" />
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#1b2336]">
              <div className="h-7 w-36 rounded-lg skeleton-shimmer" />
              <div className="h-7 w-20 rounded-lg skeleton-shimmer" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
