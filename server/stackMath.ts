/**
 * Stage 2 math core: validate-and-price for coupon stacks.
 *
 * One place that decides what a stack is actually worth, enforcing:
 * - Coupon-class limits: at most 1 manufacturer + 1 store coupon per unit,
 *   at most 1 percent-off / promo-code coupon per transaction.
 * - Expired coupons are rejected, never summed.
 * - Percent-off coupons apply to the remainder after flat coupons,
 *   never as flat dollars and never on the full shelf price.
 * - Threshold rewards are gated: no qualifying spend/quantity, no reward.
 * - Checkout-today money is kept separate from delayed value
 *   (store rewards, receipt rebates, cashback-portal earnings).
 *   Delayed value can make trueNetCost negative (moneymaker) but it
 *   never lowers what you pay at the register today.
 * - PENDING rebates are excluded until confirmed.
 * - Points are not dollars: converted at pointsPerDollar (default
 *   1000 points = $1, e.g. Fetch) unless a rate is supplied.
 * - A promo code can void cashback-portal earnings, so portal value is
 *   excluded (with a warning) when a promo code is in the stack.
 *   No portal rates are invented here; callers pass explicit percents.
 */

export type StackCouponClass =
  | 'MANUFACTURER'
  | 'STORE'
  | 'PERCENT_OFF'
  | 'PROMO_CODE'
  | 'OTHER';

export interface StackCouponInput {
  id?: string;
  title?: string;
  couponClass: StackCouponClass;
  /** Flat dollars off. For PERCENT_OFF coupons use `percent` instead. */
  amount?: number;
  /** Percent off the remainder (20 = 20%). PROMO_CODE may use either. */
  percent?: number;
  expiresAt?: string;
}

export type StackRewardKind =
  | 'STORE_REWARD'
  | 'POINTS'
  | 'RECEIPT_REBATE'
  | 'CASHBACK_PORTAL';

export interface StackThreshold {
  type: 'SPEND' | 'QUANTITY';
  amount: number;
}

export interface StackRewardInput {
  name?: string;
  kind: StackRewardKind;
  /** Dollars, except POINTS where this is a points count. */
  amount: number;
  /** CASHBACK_PORTAL only: percent of checkout-today (5 = 5%). */
  percentOfCheckout?: number;
  /** POINTS only: points per $1. Defaults to 1000. */
  pointsPerDollar?: number;
  status?: 'ACTIVE' | 'PENDING' | 'CONFIRMED';
  /** Per-reward gate; falls back to the stack-level threshold. */
  threshold?: StackThreshold;
}

export interface ValidateStackInput {
  /** Pre-coupon total for the qualifying items (sale price x qty). */
  saleTotal: number;
  quantity: number;
  coupons?: StackCouponInput[];
  rewards?: StackRewardInput[];
  /** Gate applied to rewards that do not carry their own threshold. */
  threshold?: StackThreshold;
  now?: Date | string;
}

export interface AcceptedCoupon extends StackCouponInput {
  appliedAmount: number;
}

export interface RejectedComponent {
  title: string;
  reason: string;
}

export interface PricedStack {
  acceptedCoupons: AcceptedCoupon[];
  rejectedCoupons: RejectedComponent[];
  rejectedRewards: RejectedComponent[];
  warnings: string[];
  totalCouponsDiscount: number;
  /** What you actually pay at the register today. Never below $0. */
  checkoutToday: number;
  /** Store currency earned for a later transaction (ExtraBucks etc.). */
  delayedStoreRewards: number;
  /** Receipt-app rebates (Ibotta/Fetch/...). Not store currency. */
  delayedReceiptRebates: number;
  /** Cashback-portal earnings, when explicitly supplied and not voided. */
  delayedPortalCashback: number;
  delayedValue: number;
  /** checkoutToday - delayedValue. Negative means moneymaker. */
  trueNetCost: number;
  thresholdMet: boolean | null;
}

const round2 = (n: number) => Number(n.toFixed(2));

function isExpired(expiresAt: string | undefined, now: Date): boolean {
  if (!expiresAt) return false;
  // Date-only expirations are good through that calendar day.
  if (/^\d{4}-\d{2}-\d{2}$/.test(expiresAt)) {
    return expiresAt < now.toISOString().slice(0, 10);
  }
  const t = Date.parse(expiresAt);
  return Number.isFinite(t) && t < now.getTime();
}

function thresholdMet(
  threshold: StackThreshold,
  saleTotal: number,
  quantity: number
): boolean {
  return threshold.type === 'SPEND'
    ? saleTotal >= threshold.amount
    : quantity >= threshold.amount;
}

export function validateAndPriceStack(input: ValidateStackInput): PricedStack {
  const saleTotal = Math.max(0, round2(input.saleTotal || 0));
  const qty = Math.max(1, Math.floor(input.quantity || 1));
  const now = input.now ? new Date(input.now) : new Date();
  const warnings: string[] = [];
  const rejectedCoupons: RejectedComponent[] = [];
  const rejectedRewards: RejectedComponent[] = [];

  // --- Coupon validation: expiry + class limits ---------------------------
  const classLimits: Record<StackCouponClass, number> = {
    MANUFACTURER: qty, // 1 per unit
    STORE: qty, // 1 per unit
    PERCENT_OFF: 1, // 1 per transaction, on the remainder
    PROMO_CODE: 1, // 1 per transaction
    OTHER: qty,
  };
  const classCounts: Record<string, number> = {};
  const eligible: StackCouponInput[] = [];
  for (const coupon of input.coupons || []) {
    const title = coupon.title || coupon.id || coupon.couponClass;
    if (isExpired(coupon.expiresAt, now)) {
      rejectedCoupons.push({ title, reason: `expired ${coupon.expiresAt}` });
      continue;
    }
    const count = classCounts[coupon.couponClass] || 0;
    if (count >= classLimits[coupon.couponClass]) {
      rejectedCoupons.push({
        title,
        reason: `exceeds ${coupon.couponClass} coupon limit for ${qty} unit(s)`,
      });
      continue;
    }
    classCounts[coupon.couponClass] = count + 1;
    eligible.push(coupon);
  }

  // --- Apply flat coupons first, then percent coupons on the remainder ---
  let remainder = saleTotal;
  const acceptedCoupons: AcceptedCoupon[] = [];
  const applyCoupon = (coupon: StackCouponInput, rawAmount: number) => {
    const applied = round2(Math.min(Math.max(0, rawAmount), remainder));
    if (rawAmount > remainder && remainder >= 0) {
      warnings.push(
        `Coupon "${coupon.title || coupon.couponClass}" exceeds the remaining balance; overage is not paid out at checkout.`
      );
    }
    remainder = round2(remainder - applied);
    acceptedCoupons.push({ ...coupon, appliedAmount: applied });
  };

  for (const coupon of eligible) {
    if (coupon.couponClass === 'PERCENT_OFF') continue;
    if (coupon.couponClass === 'PROMO_CODE' && coupon.percent) continue;
    applyCoupon(coupon, coupon.amount || 0);
  }
  for (const coupon of eligible) {
    if (coupon.couponClass === 'PERCENT_OFF') {
      const pct = Math.min(100, Math.max(0, coupon.percent ?? coupon.amount ?? 0));
      applyCoupon(coupon, (remainder * pct) / 100);
    } else if (coupon.couponClass === 'PROMO_CODE' && coupon.percent) {
      const pct = Math.min(100, Math.max(0, coupon.percent));
      applyCoupon(coupon, (remainder * pct) / 100);
    }
  }

  const checkoutToday = round2(Math.max(0, remainder));
  const totalCouponsDiscount = round2(saleTotal - checkoutToday);
  const promoCodeUsed = acceptedCoupons.some(c => c.couponClass === 'PROMO_CODE');

  // --- Rewards: threshold gating, pending exclusion, points conversion ---
  let delayedStoreRewards = 0;
  let delayedReceiptRebates = 0;
  let delayedPortalCashback = 0;

  for (const reward of input.rewards || []) {
    const title = reward.name || reward.kind;
    if (reward.status === 'PENDING') {
      rejectedRewards.push({ title, reason: 'rebate still PENDING, not confirmed' });
      continue;
    }
    const gate = reward.threshold || input.threshold;
    if (gate && !thresholdMet(gate, saleTotal, qty)) {
      rejectedRewards.push({
        title,
        reason:
          gate.type === 'SPEND'
            ? `threshold not met: $${saleTotal.toFixed(2)} qualifying spend < $${gate.amount.toFixed(2)} required`
            : `threshold not met: ${qty} item(s) < ${gate.amount} required`,
      });
      continue;
    }
    switch (reward.kind) {
      case 'STORE_REWARD':
        delayedStoreRewards = round2(delayedStoreRewards + Math.max(0, reward.amount || 0));
        break;
      case 'POINTS': {
        const rate = reward.pointsPerDollar && reward.pointsPerDollar > 0
          ? reward.pointsPerDollar
          : 1000;
        delayedStoreRewards = round2(
          delayedStoreRewards + Math.max(0, reward.amount || 0) / rate
        );
        break;
      }
      case 'RECEIPT_REBATE':
        delayedReceiptRebates = round2(
          delayedReceiptRebates + Math.max(0, reward.amount || 0)
        );
        break;
      case 'CASHBACK_PORTAL': {
        if (promoCodeUsed) {
          warnings.push(
            `Cashback-portal earnings from "${title}" excluded: using a promo code can void portal cashback.`
          );
          rejectedRewards.push({ title, reason: 'promo code in stack may void portal cashback' });
          break;
        }
        const pct = Math.min(100, Math.max(0, reward.percentOfCheckout || 0));
        const value = reward.percentOfCheckout
          ? (checkoutToday * pct) / 100
          : Math.max(0, reward.amount || 0);
        delayedPortalCashback = round2(delayedPortalCashback + value);
        break;
      }
    }
  }

  const delayedValue = round2(
    delayedStoreRewards + delayedReceiptRebates + delayedPortalCashback
  );

  return {
    acceptedCoupons,
    rejectedCoupons,
    rejectedRewards,
    warnings,
    totalCouponsDiscount,
    checkoutToday,
    delayedStoreRewards,
    delayedReceiptRebates,
    delayedPortalCashback,
    delayedValue,
    trueNetCost: round2(checkoutToday - delayedValue),
    thresholdMet: input.threshold
      ? thresholdMet(input.threshold, saleTotal, qty)
      : null,
  };
}

/** Rank stacks/deals by true net cost, then by cash needed today. */
export function rankByTrueNet<T>(
  items: T[],
  price: (item: T) => { trueNetCost: number; checkoutToday: number }
): T[] {
  return [...items].sort((a, b) => {
    const pa = price(a);
    const pb = price(b);
    return pa.trueNetCost - pb.trueNetCost || pa.checkoutToday - pb.checkoutToday;
  });
}
