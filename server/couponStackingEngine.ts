import { Deal, DealSavingsRecipe, CouponComponent, RewardComponent, CashbackRebateComponent, StackingBreakdown } from '../src/types';
import { validateAndPriceStack, StackCouponClass } from './stackMath';

/**
 * Rules-Based Coupon Stacking & Deal Breakdown Engine
 * 
 * Implements legitimate couponing math:
 * - 1 Manufacturer Coupon + 1 Store Coupon per item
 * - Store CRT / Dollar-off Thresholds (e.g. $2 off $8 hair care)
 * - Retailer Rewards Thresholds (e.g. CVS Spend $30 Get $10 ExtraBucks computed before mfr coupons)
 * - Clear distinction between Out-of-Pocket Today (Pay at Register) vs. Effective Net Cost
 * - Automated Money-Maker detection
 * - Rolling Rewards Transaction sequencing
 */

export interface RawDealInput {
  whatToBuy: string;
  quantityRequired: number;
  regularUnitPrice: number;
  saleUnitPrice?: number;
  salePromotionType?: 'BOGO' | 'BOGO_50' | 'SALE_PRICE' | 'SPEND_GET' | 'BUY_GET' | 'CLEARANCE' | 'STANDARD';
  coupons?: CouponComponent[];
  rewards?: RewardComponent[];
  cashbackRebates?: CashbackRebateComponent[];
  storeName?: string;
  skuOrUpc?: string;
  itemSizeVariation?: string;
  transactionThreshold?: {
    type: 'SPEND' | 'QUANTITY';
    thresholdAmount: number;
  };
}

export function computeDealSavingsRecipe(input: RawDealInput): DealSavingsRecipe {
  const qty = Math.max(1, input.quantityRequired || 1);
  const regularUnitPrice = Number(input.regularUnitPrice.toFixed(2));
  const regularTotalPrice = Number((regularUnitPrice * qty).toFixed(2));

  // Compute sale total price based on promo type
  let saleTotalPrice = regularTotalPrice;
  let saleUnitPrice = input.saleUnitPrice !== undefined ? Number(input.saleUnitPrice.toFixed(2)) : regularUnitPrice;

  if (input.salePromotionType === 'BOGO' && qty >= 2) {
    // Buy 1 Get 1 Free
    const paidQty = Math.ceil(qty / 2);
    saleTotalPrice = Number((regularUnitPrice * paidQty).toFixed(2));
    saleUnitPrice = Number((saleTotalPrice / qty).toFixed(2));
  } else if (input.salePromotionType === 'BOGO_50' && qty >= 2) {
    // Buy 1 Get 1 50% Off
    const pairs = Math.floor(qty / 2);
    const singles = qty % 2;
    saleTotalPrice = Number(((regularUnitPrice * 1.5 * pairs) + (regularUnitPrice * singles)).toFixed(2));
    saleUnitPrice = Number((saleTotalPrice / qty).toFixed(2));
  } else if (input.saleUnitPrice !== undefined) {
    saleTotalPrice = Number((saleUnitPrice * qty).toFixed(2));
  }

  // Validate and price through the Stage 2 math core: coupon-class
  // limits per unit, expiry, percent-on-remainder, threshold gating,
  // PENDING rebates excluded, points converted (not 1:1 dollars), and
  // checkout-today kept separate from delayed rewards/rebates.
  const couponClass = (c: CouponComponent): StackCouponClass => {
    switch (c.type) {
      case 'MANUFACTURER': return 'MANUFACTURER';
      case 'STORE_COUPON':
      case 'STORE_CRT': return 'STORE';
      case 'PERCENT_OFF': return 'PERCENT_OFF';
      default:
        // DIGITAL / APP_ONLY: classify by source/title wording.
        return /manufactur/i.test(`${c.source} ${c.title}`) ? 'MANUFACTURER' : 'STORE';
    }
  };

  const priced = validateAndPriceStack({
    saleTotal: saleTotalPrice,
    quantity: qty,
    coupons: (input.coupons || []).map((c, i) => ({
      id: c.id || `coupon-${i}`,
      title: c.title,
      couponClass: couponClass(c),
      // PERCENT_OFF discountAmount is a percent (20 = 20%), not dollars.
      amount: c.type === 'PERCENT_OFF' ? undefined : c.discountAmount,
      percent: c.type === 'PERCENT_OFF' ? c.discountAmount : undefined,
      expiresAt: c.expirationDate,
    })),
    rewards: [
      ...(input.rewards || []).map(r => ({
        name: r.name,
        kind: r.type === 'POINTS' ? ('POINTS' as const) : ('STORE_REWARD' as const),
        amount: r.amount,
        threshold: input.transactionThreshold
          ? { type: input.transactionThreshold.type, amount: input.transactionThreshold.thresholdAmount }
          : undefined,
      })),
      ...(input.cashbackRebates || []).map(cb => ({
        name: `${cb.provider} rebate`,
        kind: 'RECEIPT_REBATE' as const,
        amount: cb.amount,
        status: cb.verificationStatus,
      })),
    ],
  });

  const acceptedById = new Map(priced.acceptedCoupons.map(c => [c.id, c]));
  const coupons = (input.coupons || [])
    .map((c, i) => ({ c, accepted: acceptedById.get(c.id || `coupon-${i}`) }))
    .filter(x => x.accepted)
    .map(x => ({ ...x.c, discountAmount: x.accepted!.appliedAmount }));
  const totalCouponsDiscount = priced.totalCouponsDiscount;
  const outOfPocketToday = priced.checkoutToday;

  const rewardsEarned = priced.delayedStoreRewards > 0 ? (input.rewards || []) : [];
  const totalRewardsEarned = priced.delayedStoreRewards;

  const cashbackRebates = (input.cashbackRebates || [])
    .filter(cb => cb.verificationStatus !== 'PENDING');
  const totalCashbackRebates = priced.delayedReceiptRebates;

  const effectiveNetCost = priced.trueNetCost;
  const effectiveNetPerUnit = Number((effectiveNetCost / qty).toFixed(2));

  const isMoneyMaker = effectiveNetCost < 0;
  const moneyMakerAmount = isMoneyMaker ? Number(Math.abs(effectiveNetCost).toFixed(2)) : 0;

  // Build Transaction Scenario if threshold exists
  let transactionScenario = undefined;
  if (input.transactionThreshold) {
    transactionScenario = {
      thresholdType: input.transactionThreshold.type,
      thresholdAmount: input.transactionThreshold.thresholdAmount,
      currentProgress: input.transactionThreshold.type === 'SPEND' ? saleTotalPrice : qty,
      optimalQuantity: qty,
      savingsExplanation: (() => {
        const met = input.transactionThreshold!.type === 'SPEND'
          ? saleTotalPrice >= input.transactionThreshold!.thresholdAmount
          : qty >= input.transactionThreshold!.thresholdAmount;
        if (met) return `Threshold met before coupons; $${totalRewardsEarned.toFixed(2)} in rewards is included in the net cost.`;
        return input.transactionThreshold!.type === 'SPEND'
          ? `Threshold NOT met: $${saleTotalPrice.toFixed(2)} qualifying spend is under the $${input.transactionThreshold!.thresholdAmount} required, so no threshold reward is included. Add $${(input.transactionThreshold!.thresholdAmount - saleTotalPrice).toFixed(2)} more qualifying product (pre-coupon) to trigger it.`
          : `Threshold NOT met: ${qty} item(s) is under the ${input.transactionThreshold!.thresholdAmount} required, so no threshold reward is included.`;
      })()
    };
  }

  // Build Rolling Reward Scenario if store is rewards-based (e.g. CVS ExtraBucks)
  let rollingRewardScenario = undefined;
  if (totalRewardsEarned >= 3 && input.storeName?.toLowerCase().includes('cvs')) {
    rollingRewardScenario = {
      transaction1: {
        title: `Transaction 1: ${input.whatToBuy}`,
        items: `${qty}x qualifying items`,
        retailPrice: saleTotalPrice,
        couponsApplied: totalCouponsDiscount,
        payToday: outOfPocketToday,
        earnRewards: totalRewardsEarned,
        rewardName: '$' + totalRewardsEarned.toFixed(2) + ' CVS ExtraBucks',
        instructions: `Pay $${outOfPocketToday.toFixed(2)} at the register. Your receipt will print $${totalRewardsEarned.toFixed(2)} in ExtraBucks immediately.`
      },
      transaction2: {
        // Illustrative roll only: items totaling exactly the rewards
        // earned. No specific second deal or extra coupon is assumed.
        title: 'Transaction 2: Roll the ExtraBucks (example)',
        items: `Items totaling exactly $${totalRewardsEarned.toFixed(2)} (example amount)`,
        retailPrice: totalRewardsEarned,
        rollRewardUsed: totalRewardsEarned,
        additionalCoupons: 0,
        finalPayToday: 0,
        netEffectiveBoth: outOfPocketToday,
        instructions: `If your second transaction totals exactly $${totalRewardsEarned.toFixed(2)}, the ExtraBucks from Transaction 1 cover it and you pay $0 more. Picking pricier items means paying the difference.`
      }
    };
  }

  return {
    whatToBuy: input.whatToBuy,
    quantityRequired: qty,
    itemSizeVariation: input.itemSizeVariation,
    skuOrUpc: input.skuOrUpc,
    regularUnitPrice,
    regularTotalPrice,
    saleUnitPrice,
    saleTotalPrice,
    salePromotionType: input.salePromotionType || 'SALE_PRICE',
    coupons,
    totalCouponsDiscount,
    outOfPocketToday,
    rewardsEarned,
    totalRewardsEarned,
    cashbackRebates,
    totalCashbackRebates,
    effectiveNetCost,
    effectiveNetPerUnit,
    checkoutToday: priced.checkoutToday,
    delayedValue: priced.delayedValue,
    trueNetCost: priced.trueNetCost,
    rejectedComponents: [...priced.rejectedCoupons, ...priced.rejectedRewards],
    stackWarnings: priced.warnings,
    isMoneyMaker,
    moneyMakerAmount,
    transactionScenario,
    rollingRewardScenario
  };
}

/**
 * Generates backward-compatible StackingBreakdown from DealSavingsRecipe
 */
export function convertRecipeToStackingBreakdown(recipe: DealSavingsRecipe): StackingBreakdown {
  const components: any[] = [];

  // Sale markdown
  const saleSavings = recipe.regularTotalPrice - recipe.saleTotalPrice;
  if (saleSavings > 0) {
    components.push({
      title: `${recipe.salePromotionType === 'BOGO' ? 'BOGO Free' : 'Store Sale'} Markdown`,
      type: 'sale',
      discountAmount: Number(saleSavings.toFixed(2)),
      permitted: true,
      confidence: 100
    });
  }

  // Coupons
  recipe.coupons.forEach(c => {
    components.push({
      title: c.title,
      type: c.type === 'MANUFACTURER' ? 'mfr_coupon' : 'store_coupon',
      discountAmount: c.discountAmount,
      code: c.code,
      description: `${c.source} ${c.restrictions ? `• ${c.restrictions}` : ''}`,
      permitted: true,
      confidence: 99
    });
  });

  // Rewards
  recipe.rewardsEarned.forEach(r => {
    components.push({
      title: r.name,
      type: 'rebate',
      discountAmount: r.type === 'POINTS' ? Number((r.amount / 1000).toFixed(2)) : r.amount,
      description: `Store reward earned (${r.timing.replace(/_/g, ' ')})${r.type === 'POINTS' ? ` — ${r.amount} points at 1000 pts = $1` : ''}`,
      permitted: true,
      confidence: 99
    });
  });

  // Cashback / Rebates
  recipe.cashbackRebates.forEach(cb => {
    components.push({
      title: `${cb.provider} Rebate`,
      type: 'cashback',
      discountAmount: cb.amount,
      description: cb.submissionRequirement,
      permitted: true,
      confidence: 95
    });
  });

  const totalSaved = Number((recipe.regularTotalPrice - Math.max(0, recipe.effectiveNetCost)).toFixed(2));
  const totalSavedPercentage = Number(((totalSaved / recipe.regularTotalPrice) * 100).toFixed(1));

  return {
    isStackable: components.length > 1,
    originalPrice: recipe.regularTotalPrice,
    currentSalePrice: recipe.saleTotalPrice,
    actualCheckoutPrice: recipe.outOfPocketToday,
    estimatedEffectivePrice: recipe.effectiveNetCost < 0 ? 0 : recipe.effectiveNetCost,
    totalSaved,
    totalSavedPercentage,
    components
  };
}
