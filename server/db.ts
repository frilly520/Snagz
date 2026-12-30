import {
  Deal,
  Store,
  UserList,
  DealAlert,
  ProductWatchlistItem,
  UserReport,
  AdminMetrics,
  StackingBreakdown,
  PriceAnalysis,
  FreeClassification,
  BestDealEvaluation,
  PriceDropCombinationAlert,
  SavingsTrackerState,
  UserPrivacySettings,
  WhyNotFreeAnalysis,
  RetailerCategory,
  CategoryBalanceMetric,
  RetailerDiscoveryHealth,
  StoreLocation,
  StoreLoyaltyProgram,
  PromoCode,
  HiddenDealItem
} from '../src/types';
import { legitimatePromoCodes } from './promoCodesData';
import { comprehensiveStores, sampleStoreLocations, sampleLoyaltyPrograms } from './retailerDatabase';
import { CVSAdapter, WalmartAdapter, WalgreensAdapter, KrogerAdapter, HomeDepotAdapter, AutoZoneAdapter, DollarGeneralAdapter, CostcoAdapter, AldiAdapter } from './retailerAdapters';
import { krazyCouponLadyDeals } from './couponingSeedData';
// Build-time snapshot of the last-known-good ingested deals (see
// scripts/generate-deals-snapshot.ts). esbuild inlines this JSON into the
// server bundle, so a cold serverless instance can load it synchronously
// with no fetch and no waiting. The file is generated at build time and
// committed as the fallback; if it is missing/empty the import below still
// resolves (empty snapshot) and the server behaves exactly as before.
import dealsSnapshot from '../data/deals-snapshot.json';
// Hourly coupon-engine output (GitHub Actions commits
// data/engine-deals.json; see coupon-engine/SNAGZ_INTEGRATION.md).
// Same envelope as the snapshot; merged as a second baseline below so
// engine deals actually reach the app instead of sitting unread.
import engineDeals from '../data/engine-deals.json';
import { stripHtml } from './collectors/matchupParser';
import { isDeadDeal, isDeadPromoCode } from './deadDeal';
import { sanitizeDeal, sanitizePromoCode, sanitizeStore, dealMoney } from '../src/utils/dealHonesty';
import { getCVSEcosystemDeals } from './cvsEcosystem';

// Initial Seed Stores
export const initialStores: Store[] = [
  {
    id: 'store-target',
    name: 'Target',
    slug: 'target',
    domain: 'target.com',
    logo: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=120&h=120&q=80',
    category: 'Department Stores',
    description: 'Everyday essentials, electronics, home goods, apparel, and groceries with RedCard savings.',
    cashbackRate: 2.5,
    cashbackProvider: 'Rakuten & SNAGZ Rewards',
    allowsStacking: true,
    couponCount: 14,
    dealCount: 38,
    popularDiscountText: 'Up to 50% Off Clearance & Circle Offers',
    verifiedScore: null /* insufficient data — no evidence */,
    isFollowed: true
  },
  {
    id: 'store-nike',
    name: 'Nike',
    slug: 'nike',
    domain: 'nike.com',
    logo: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=120&h=120&q=80',
    category: 'Footwear & Athletic',
    description: 'World premier athletic footwear, sportswear, training gear, and member-exclusive drops.',
    cashbackRate: 6.0,
    cashbackProvider: 'TopCashback',
    allowsStacking: true,
    couponCount: 8,
    dealCount: 22,
    popularDiscountText: 'Extra 20% Off Select Sale Shoes',
    verifiedScore: null /* insufficient data — no evidence */,
    isFollowed: true
  },
  {
    id: 'store-bestbuy',
    name: 'Best Buy',
    slug: 'best-buy',
    domain: 'bestbuy.com',
    logo: 'https://images.unsplash.com/photo-1550009158-9ebf69173e03?auto=format&fit=crop&w=120&h=120&q=80',
    category: 'Electronics & Computers',
    description: 'Laptops, TVs, smart home, appliances, and daily tech doorbuster deals.',
    cashbackRate: 1.5,
    cashbackProvider: 'SNAGZ Direct',
    allowsStacking: false,
    couponCount: 9,
    dealCount: 45,
    popularDiscountText: 'Member Deals & Tech Price-Match',
    verifiedScore: null /* insufficient data — no evidence */,
    isFollowed: false
  },
  {
    id: 'store-amazon',
    name: 'Amazon',
    slug: 'amazon',
    domain: 'amazon.com',
    logo: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=120&h=120&q=80',
    category: 'General Merchandise',
    description: 'Digital coupons, lightning deals, Prime savings, and warehouse clearance.',
    cashbackRate: 3.0,
    cashbackProvider: 'Prime Card & Affiliates',
    allowsStacking: true,
    couponCount: 65,
    dealCount: 140,
    popularDiscountText: 'Clip Coupons up to $50 Off',
    verifiedScore: null /* insufficient data — no evidence */,
    isFollowed: true
  },
  {
    id: 'store-sephora',
    name: 'Sephora',
    slug: 'sephora',
    domain: 'sephora.com',
    logo: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=120&h=120&q=80',
    category: 'Beauty & Cosmetics',
    description: 'Prestige cosmetics, fragrances, skincare with free sample bundles on all orders.',
    cashbackRate: 4.0,
    cashbackProvider: 'Rakuten',
    allowsStacking: true,
    couponCount: 12,
    dealCount: 29,
    popularDiscountText: 'Free Deluxe Samples + 20% VIB Sale',
    verifiedScore: null /* insufficient data — no evidence */,
    isFollowed: false
  },
  {
    id: 'store-dominos',
    name: 'Domino’s Pizza',
    slug: 'dominos',
    domain: 'dominos.com',
    logo: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=120&h=120&q=80',
    category: 'Restaurants & Food',
    description: 'Carryout specials, mix & match deals, and national promo coupon codes.',
    cashbackRate: 0,
    allowsStacking: false,
    couponCount: 6,
    dealCount: 11,
    popularDiscountText: '$7.99 Mix & Match 2+ Items',
    verifiedScore: null /* insufficient data — no evidence */,
    isFollowed: true
  },
  {
    id: 'store-homedepot',
    name: 'The Home Depot',
    slug: 'home-depot',
    domain: 'homedepot.com',
    logo: 'https://images.unsplash.com/photo-1581783342308-f792dbdd27c5?auto=format&fit=crop&w=120&h=120&q=80',
    category: 'Home & Garden',
    description: 'Tools, building supplies, patio furniture, appliances and Special Buys of the Day.',
    cashbackRate: 2.0,
    cashbackProvider: 'TopCashback',
    allowsStacking: true,
    couponCount: 8,
    dealCount: 31,
    popularDiscountText: 'Special Buy Savings up to 40% Off',
    verifiedScore: null /* insufficient data — no evidence */,
    isFollowed: false
  },
  {
    id: 'store-apple',
    name: 'Apple',
    slug: 'apple',
    domain: 'apple.com',
    logo: 'https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?auto=format&fit=crop&w=120&h=120&q=80',
    category: 'Electronics & Computers',
    description: 'Certified refurbished store, education discounts, and trade-in promotional values.',
    cashbackRate: 3.0,
    cashbackProvider: 'Apple Card 3% Daily Cash',
    allowsStacking: false,
    couponCount: 3,
    dealCount: 14,
    popularDiscountText: 'Education Pricing & Refurbished 15% Off',
    verifiedScore: null /* insufficient data — no evidence */,
    isFollowed: false
  },
  {
    id: 'store-chipotle',
    name: 'Chipotle Mexican Grill',
    slug: 'chipotle',
    domain: 'chipotle.com',
    logo: 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=120&h=120&q=80',
    category: 'Restaurants & Food',
    description: 'Burritos, bowls, quesadillas with rewards app BOGO codes and free guac drops.',
    cashbackRate: 0,
    allowsStacking: false,
    couponCount: 4,
    dealCount: 7,
    popularDiscountText: 'Free Guac with Entree / BOGO Event',
    verifiedScore: null /* insufficient data — no evidence */,
    isFollowed: false
  },
  {
    id: 'store-rei',
    name: 'REI Co-op',
    slug: 'rei',
    domain: 'rei.com',
    logo: 'https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?auto=format&fit=crop&w=120&h=120&q=80',
    category: 'Outdoors & Sports',
    description: 'Outdoor recreation gear, camping, hiking footwear, and member dividend savings.',
    cashbackRate: 5.0,
    cashbackProvider: 'Rakuten',
    allowsStacking: true,
    couponCount: 5,
    dealCount: 19,
    popularDiscountText: 'Outlet clearance 30-50% off + 20% Member Coupon',
    verifiedScore: null /* insufficient data — no evidence */,
    isFollowed: false
  }
];

// Seed Deals with comprehensive verification, expiration, stacking, best deal rankings, why not free audits, channels
export const initialDeals: Deal[] = [
  ...krazyCouponLadyDeals,
  // 1. BEST DEAL #1 FEATURE: Wireless Noise-Cancelling Headphones / AirPods Pro / Sony
  {
    id: 'deal-wireless-headphones-best-deal',
    title: 'Sony WH-1000XM5 Wireless Noise-Canceling Headphones',
    description: 'Top-rated active noise canceling headphones with 30-hour battery life and multipoint Bluetooth connection. Stack manufacturer instant markdown with coupon code and 4.5% cashback.',
    storeId: 'store-bestbuy',
    storeName: 'Best Buy',
    storeLogo: 'https://images.unsplash.com/photo-1550009158-9ebf69173e03?auto=format&fit=crop&w=120&h=120&q=80',
    storeDomain: 'bestbuy.com',
    code: 'SONIC20',
    dealType: 'coupon_code',
    discountDisplay: '$48 OFF (Stack)',
    category: 'Electronics & Computers',
    subcategory: 'Audio & Headphones',
    targetUrl: 'https://www.bestbuy.com/site/sony-headphones',
    directMerchantUrl: 'https://www.bestbuy.com/site/sony-headphones',
    isAffiliateLink: true,
    affiliateDisclosureText: 'SNAGZ independent ranking. Affiliate commission has 0% influence on deal score or ranking.',
    channel: 'ONLINE_AND_IN_STORE',
    geoAvailabilityText: 'Available nationwide online and at all US Best Buy retail stores',
    country: 'US',
    currency: 'USD',
    freeClassification: 'NOT_FREE',
    originalPrice: 199.00,
    currentPrice: 179.00,
    estimatedFinalPrice: 151.00,
    estimatedSavingsDollar: 48.00,
    estimatedSavingsPercent: 24.1,
    dealScore: null /* insufficient data — no evidence */,
    dealScoreLabel: 'Outstanding Deal',
    dataConfidence: null /* insufficient data — no evidence */,
    scoreFactors: {
      discountDepth: 93,
      reliability: 99,
      priceHistoryAdvantage: 96,
      stackPotential: 90,
      communityTrust: 95
    },
    verification: {
      status: 'VERIFIED_ACTIVE',
      lastChecked: '2026-08-30T18:52:00Z',
      lastSuccessful: '2026-08-30T18:52:00Z',
      method: 'automated_checkout_probe',
      source: 'Official Best Buy Merchant Feed',
      confidenceScore: null /* insufficient data — no evidence */,
      userConfirmations: 0,
      userFailureReports: 2,
      lastUserConfirmedAgo: '12 minutes ago',
      verificationAgeHours: 0.2,
      isOutdatedVerification: false
    },
    expiration: {
      expirationDate: '2026-09-03T23:59:59Z',
      expirationSource: 'retailer_terms',
      expirationConfidence: 95,
      label: 'Expires in 4 days',
      isExpiringSoon: false,
      isExpired: false,
      daysRemaining: 4
    },
    stacking: {
      isStackable: true,
      originalPrice: 199.00,
      currentSalePrice: 179.00,
      actualCheckoutPrice: 159.00,
      estimatedEffectivePrice: 151.00,
      totalSaved: 48.00,
      totalSavedPercentage: 24.1,
      components: [
        { title: 'Store Sale Markdown', type: 'sale', discountAmount: 20.00, permitted: true, confidence: 100 },
        { title: 'Promo Code SONIC20', type: 'store_coupon', code: 'SONIC20', discountAmount: 20.00, permitted: true, confidence: 98 },
        { title: 'Cashback Rebate', type: 'cashback', discountAmount: 8.00, description: '4.5% Cashback via SNAGZ Rewards', permitted: true, confidence: 95 },
        { title: 'Free 2-Day Shipping', type: 'free_shipping', discountAmount: 0.00, description: 'Orders over $35 ship free', permitted: true, confidence: 100 }
      ]
    },
    priceAnalysis: {
      currentPrice: 179.00,
      originalPrice: 199.00,
      lowestObserved: 151.00,
      highestObserved: 199.00,
      typicalHistoricalPrice: 189.00,
      isRealDiscount: true,
      historicalSaleFrequency: 'Rare',
      verdict: 'ALL_TIME_LOW',
      verdictReason: '$151 effective price is the lowest recorded price in the last 12 months.',
      lowestIn12MonthsClaim: 'Lowest recorded price in the last 12 months across all tracked US retailers.',
      history: [
        { date: '2026-03-15', price: 199.00, retailer: 'Best Buy' },
        { date: '2026-05-20', price: 189.00, retailer: 'Best Buy' },
        { date: '2026-07-04', price: 179.00, retailer: 'Best Buy', event: '4th of July Sale' },
        { date: '2026-08-30', price: 151.00, retailer: 'Best Buy', event: 'Current Stack' }
      ]
    },
    bestDealEvaluation: {
      isRankOne: true,
      productTarget: 'Wireless Headphones',
      regularPrice: 199.00,
      currentPrice: 179.00,
      couponDiscount: 20.00,
      cashbackDiscount: 8.00,
      shippingCost: 0.00,
      estimatedEffectivePrice: 151.00,
      estimatedTotalSavings: 48.00,
      savingsPercentage: 24.1,
      whyBestDealExplanation: 'Why this deal ranks #1: Best Buy offers a $20 direct markdown from $199 typical price to $179. Applying coupon code SONIC20 cuts another $20 at checkout ($159), and 4.5% cashback ($8) with zero-dollar free shipping yields an unbeatable $151 net effective price—$14 cheaper than Amazon and $24 cheaper than Target.',
      whyBestDealBullets: [
        'Current price: $179 (Typical price: $199)',
        'Coupon: $20 OFF with verified code SONIC20',
        'Cashback: $8 net rebate tracked',
        'Shipping: FREE 2-Day Delivery',
        'Seed claim — no observation date on file',
        'Expires: September 3, 2026',
        'Lowest recorded price in the last 12 months ($151 vs $169 historical average)'
      ],
      historicalRecordNote: 'Lowest recorded price in the last 12 months',
      independentDealScore: 94,
      independentDataConfidence: 98,
      affiliateCommissionBiased: false,
      competingOffers: [
        {
          id: 'comp-amazon-sony',
          retailerName: 'Amazon',
          retailerLogo: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=120&h=120&q=80',
          regularPrice: 199.00,
          currentPrice: 174.99,
          couponAmount: 10.00,
          cashbackAmount: 0.00,
          shippingCost: 0.00,
          effectivePrice: 164.99,
          totalSavings: 34.01,
          dealScore: null /* insufficient data — no evidence */,
          dataConfidence: null /* insufficient data — no evidence */,
          code: 'CLIP_COUPON',
          targetUrl: 'https://amazon.com',
          rank: 2,
          badge: 'Runner Up'
        },
        {
          id: 'comp-target-sony',
          retailerName: 'Target',
          retailerLogo: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=120&h=120&q=80',
          regularPrice: 199.00,
          currentPrice: 189.99,
          couponAmount: 0.00,
          cashbackAmount: 15.00,
          shippingCost: 0.00,
          effectivePrice: 174.99,
          totalSavings: 24.01,
          dealScore: null /* insufficient data — no evidence */,
          dataConfidence: null /* insufficient data — no evidence */,
          targetUrl: 'https://target.com',
          rank: 3
        },
        {
          id: 'comp-walmart-sony',
          retailerName: 'Walmart',
          retailerLogo: 'https://images.unsplash.com/photo-1580910051074-3eb694886505?auto=format&fit=crop&w=120&h=120&q=80',
          regularPrice: 199.00,
          currentPrice: 189.00,
          couponAmount: 0.00,
          cashbackAmount: 0.00,
          shippingCost: 5.99,
          effectivePrice: 194.99,
          totalSavings: 4.01,
          dealScore: null /* insufficient data — no evidence */,
          dataConfidence: null /* insufficient data — no evidence */,
          targetUrl: 'https://walmart.com',
          rank: 4
        }
      ]
    },
    productName: 'Sony WH-1000XM5 Wireless Headphones',
    productImage: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=400&h=300&q=80',
    barcode: '027242923515',
    sourcePriority: 1,
    sourceName: 'Official Retailer API (Best Buy Direct)',
    createdAt: '2026-08-30T10:00:00Z',
    popularityCount: 0,
    tags: ['headphones', 'sony', 'wireless', 'noise cancelling', 'bluetooth', 'audio'],
    isFeatured: true
  },

  // 2. 55-INCH SMART TV WITH PRICE DROP + COUPON COMBINATION ALERT
  {
    id: 'deal-55-inch-tv-drop',
    title: 'Hisense 55-inch 4K ULED Google Smart TV with Dolby Vision',
    description: 'Major price drop + newly discovered manufacturer promo code. High contrast 144Hz native refresh rate with gaming mode.',
    storeId: 'store-bestbuy',
    storeName: 'Best Buy',
    storeLogo: 'https://images.unsplash.com/photo-1550009158-9ebf69173e03?auto=format&fit=crop&w=120&h=120&q=80',
    storeDomain: 'bestbuy.com',
    code: 'TV50SAVE',
    dealType: 'coupon_code',
    discountDisplay: '$100 Total Savings ($299 Net)',
    category: 'Electronics & Computers',
    subcategory: 'Televisions',
    targetUrl: 'https://www.bestbuy.com/site/tvs',
    directMerchantUrl: 'https://www.bestbuy.com/site/tvs',
    isAffiliateLink: true,
    channel: 'ONLINE_AND_IN_STORE',
    geoAvailabilityText: 'Available nationwide with free threshold delivery or in-store pickup',
    country: 'US',
    currency: 'USD',
    freeClassification: 'NOT_FREE',
    originalPrice: 399.00,
    currentPrice: 349.00,
    estimatedFinalPrice: 299.00,
    estimatedSavingsDollar: 100.00,
    estimatedSavingsPercent: 25.1,
    dealScore: null /* insufficient data — no evidence */,
    dealScoreLabel: 'Outstanding Deal',
    dataConfidence: null /* insufficient data — no evidence */,
    scoreFactors: {
      discountDepth: 96,
      reliability: 97,
      priceHistoryAdvantage: 99,
      stackPotential: 92,
      communityTrust: 95
    },
    verification: {
      status: 'VERIFIED_ACTIVE',
      lastChecked: '2026-08-30T18:45:00Z',
      lastSuccessful: '2026-08-30T18:45:00Z',
      method: 'automated_checkout_probe',
      source: 'Best Buy Open Developer API',
      confidenceScore: null /* insufficient data — no evidence */,
      userConfirmations: 0,
      userFailureReports: 1,
      lastUserConfirmedAgo: '18 minutes ago',
      verificationAgeHours: 0.3,
      isOutdatedVerification: false
    },
    expiration: {
      expirationDate: '2026-09-02T23:59:59Z',
      expirationSource: 'retailer_terms',
      expirationConfidence: 95,
      label: 'Expires in 3 days',
      isExpiringSoon: false,
      isExpired: false,
      daysRemaining: 3
    },
    stacking: {
      isStackable: true,
      originalPrice: 399.00,
      currentSalePrice: 349.00,
      actualCheckoutPrice: 299.00,
      estimatedEffectivePrice: 299.00,
      totalSaved: 100.00,
      totalSavedPercentage: 25.1,
      components: [
        { title: 'Store Sale Discount', type: 'sale', discountAmount: 50.00, permitted: true, confidence: 100 },
        { title: 'Promo Code TV50SAVE', type: 'store_coupon', code: 'TV50SAVE', discountAmount: 50.00, permitted: true, confidence: 97 },
        { title: 'Free Freight Delivery', type: 'free_shipping', discountAmount: 0.00, permitted: true, confidence: 100 }
      ]
    },
    priceAnalysis: {
      currentPrice: 349.00,
      originalPrice: 399.00,
      lowestObserved: 299.00,
      highestObserved: 429.00,
      typicalHistoricalPrice: 379.00,
      isRealDiscount: true,
      historicalSaleFrequency: 'Rare',
      verdict: 'ALL_TIME_LOW',
      verdictReason: 'Your watched TV dropped to $349 with a $50 coupon to $299. Lowest recorded price in the last 12 months.',
      lowestIn12MonthsClaim: 'Lowest recorded price in the last 12 months ($299 vs $369 historical average).',
      history: [
        { date: '2025-11-25', price: 349.00, retailer: 'Best Buy', event: 'Black Friday 2025' },
        { date: '2026-02-10', price: 399.00, retailer: 'Best Buy' },
        { date: '2026-06-15', price: 379.00, retailer: 'Best Buy' },
        { date: '2026-08-30', price: 299.00, retailer: 'Best Buy', event: 'New Coupon Drop' }
      ]
    },
    productName: 'Hisense 55-inch 4K ULED Smart TV',
    productImage: 'https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?auto=format&fit=crop&w=400&h=300&q=80',
    barcode: '888143015944',
    sourcePriority: 1,
    sourceName: 'Official Retailer API',
    createdAt: '2026-08-30T11:00:00Z',
    popularityCount: 0,
    tags: ['tv', '55 inch tv', 'smart tv', '4k', 'hisense', 'home theater'],
    isFeatured: true
  },

  // 3. EXAMPLE OF HIGH DEAL SCORE BUT UNVERIFIED RECENTLY (Deal Score 97, Data Confidence 61%)
  {
    id: 'deal-unverified-vintage-audio',
    title: 'Bose SoundLink Revolve+ II Bluetooth 360 Speaker (Outlet Clearance)',
    description: 'Deep outlet clearance markdown with 60% claimed coupon. Note: Verification data is older than 24 hours.',
    storeId: 'store-amazon',
    storeName: 'Amazon',
    storeLogo: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=120&h=120&q=80',
    storeDomain: 'amazon.com',
    code: 'BOSE60OFF',
    dealType: 'coupon_code',
    discountDisplay: '60% OFF Coupon',
    category: 'Electronics & Computers',
    subcategory: 'Audio & Headphones',
    targetUrl: 'https://amazon.com',
    directMerchantUrl: 'https://amazon.com',
    isAffiliateLink: true,
    channel: 'ONLINE',
    geoAvailabilityText: 'Online only • US delivery addresses',
    country: 'US',
    currency: 'USD',
    freeClassification: 'NOT_FREE',
    originalPrice: 229.00,
    currentPrice: 199.00,
    estimatedFinalPrice: 79.60,
    estimatedSavingsDollar: 149.40,
    estimatedSavingsPercent: 65.2,
    dealScore: null /* insufficient data — no evidence */, // Outstanding theoretical value
    dealScoreLabel: 'Outstanding Deal',
    dataConfidence: null /* insufficient data — no evidence */, // Low confidence because last verified 32 hours ago
    scoreFactors: {
      discountDepth: 99,
      reliability: 58,
      priceHistoryAdvantage: 95,
      stackPotential: 60,
      communityTrust: 55
    },
    verification: {
      status: 'POSSIBLY_EXPIRED',
      lastChecked: '2026-08-29T09:15:00Z',
      lastSuccessful: '2026-08-29T09:15:00Z',
      method: 'community_consensus',
      source: 'Syndicated Web Submission',
      confidenceScore: null /* insufficient data — no evidence */,
      userConfirmations: 0,
      userFailureReports: 9,
      lastUserConfirmedAgo: '32 hours ago',
      verificationAgeHours: 32.5,
      isOutdatedVerification: true,
      notes: 'Verification may be outdated. 9 users recently reported code rejected on select seller listings.'
    },
    expiration: {
      expirationDate: '2026-08-31T23:59:59Z',
      expirationSource: 'unknown',
      expirationConfidence: 50,
      label: 'Expires Tomorrow (Unconfirmed)',
      isExpiringSoon: true,
      isExpired: false,
      daysRemaining: 1
    },
    stacking: {
      isStackable: false,
      isUncertainStack: true,
      warning: 'Stacking is unconfirmed on third-party marketplace sellers.',
      originalPrice: 229.00,
      actualCheckoutPrice: 79.60,
      estimatedEffectivePrice: 79.60,
      totalSaved: 149.40,
      totalSavedPercentage: 65.2,
      components: [
        { title: 'Promo Code BOSE60OFF', type: 'store_coupon', code: 'BOSE60OFF', discountAmount: 149.40, permitted: true, confidence: 61 }
      ]
    },
    productName: 'Bose SoundLink Revolve+ II',
    productImage: 'https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=400&h=300&q=80',
    sourcePriority: 4,
    sourceName: 'Community Web Ingestion',
    createdAt: '2026-08-29T08:00:00Z',
    popularityCount: 0,
    tags: ['bose', 'speaker', 'bluetooth', 'clearance', 'audio'],
    isFeatured: false
  },

  // 4. NIKE AIR MAX 90 RUNNING SHOES - DETAILED STACK
  {
    id: 'deal-nike-airmax-90',
    title: 'Nike Air Max 90 Classic Sneakers (Triple White / Obsidian)',
    description: 'Direct from Nike store. 20% sale markdown + stackable 15% Nike Member promo code + 6% cashback.',
    storeId: 'store-nike',
    storeName: 'Nike',
    storeLogo: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=120&h=120&q=80',
    storeDomain: 'nike.com',
    code: 'AIR25EXTRA',
    dealType: 'coupon_code',
    discountDisplay: '35% OFF (Stack)',
    category: 'Footwear & Athletic',
    subcategory: 'Running Shoes',
    targetUrl: 'https://www.nike.com',
    directMerchantUrl: 'https://www.nike.com',
    isAffiliateLink: true,
    channel: 'ONLINE_AND_IN_STORE',
    geoAvailabilityText: 'Available nationwide online and at all US Nike retail stores',
    country: 'US',
    currency: 'USD',
    freeClassification: 'NOT_FREE',
    originalPrice: 130.00,
    currentPrice: 104.00,
    estimatedFinalPrice: 83.00,
    estimatedSavingsDollar: 47.00,
    estimatedSavingsPercent: 36.2,
    dealScore: null /* insufficient data — no evidence */,
    dealScoreLabel: 'Outstanding Deal',
    dataConfidence: null /* insufficient data — no evidence */,
    scoreFactors: {
      discountDepth: 94,
      reliability: 98,
      priceHistoryAdvantage: 96,
      stackPotential: 96,
      communityTrust: 95
    },
    verification: {
      status: 'VERIFIED_ACTIVE',
      lastChecked: '2026-08-30T18:30:00Z',
      lastSuccessful: '2026-08-30T18:30:00Z',
      method: 'automated_checkout_probe',
      source: 'Nike Direct Merchant API',
      confidenceScore: null /* insufficient data — no evidence */,
      userConfirmations: 0,
      userFailureReports: 1,
      lastUserConfirmedAgo: '8 minutes ago',
      verificationAgeHours: 0.1,
      isOutdatedVerification: false
    },
    expiration: {
      expirationDate: '2026-09-04T23:59:59Z',
      expirationSource: 'retailer_terms',
      expirationConfidence: 95,
      label: 'Expires in 5 days',
      isExpiringSoon: false,
      isExpired: false,
      daysRemaining: 5
    },
    stacking: {
      isStackable: true,
      originalPrice: 130.00,
      currentSalePrice: 104.00,
      actualCheckoutPrice: 88.40,
      estimatedEffectivePrice: 83.00,
      totalSaved: 47.00,
      totalSavedPercentage: 36.2,
      components: [
        { title: 'Store Sale 20%', type: 'sale', discountAmount: 26.00, permitted: true, confidence: 100 },
        { title: 'Member Promo Code AIR25EXTRA', type: 'store_coupon', code: 'AIR25EXTRA', discountAmount: 15.60, permitted: true, confidence: 98 },
        { title: 'TopCashback 6% Rebate', type: 'cashback', discountAmount: 5.40, description: '6% Cashback rebate credited post-purchase', permitted: true, confidence: 95 },
        { title: 'Free Member Shipping', type: 'free_shipping', discountAmount: 0.00, permitted: true, confidence: 100 }
      ]
    },
    priceAnalysis: {
      currentPrice: 104.00,
      originalPrice: 130.00,
      lowestObserved: 83.00,
      highestObserved: 130.00,
      typicalHistoricalPrice: 120.00,
      isRealDiscount: true,
      historicalSaleFrequency: 'Rare',
      verdict: 'ALL_TIME_LOW',
      verdictReason: '$83 net effective price beats historical sale average of $105.',
      lowestIn12MonthsClaim: 'Lowest recorded price in the last 12 months.',
      history: [
        { date: '2026-01-10', price: 130.00, retailer: 'Nike' },
        { date: '2026-04-18', price: 115.00, retailer: 'Nike' },
        { date: '2026-08-30', price: 83.00, retailer: 'Nike', event: 'Stack Event' }
      ]
    },
    productName: 'Nike Air Max 90 Sneakers',
    productImage: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=400&h=300&q=80',
    barcode: '009120349281',
    sourcePriority: 1,
    sourceName: 'Official Retailer API',
    createdAt: '2026-08-30T09:00:00Z',
    popularityCount: 0,
    tags: ['shoes', 'nike', 'running', 'air max', 'sneakers', 'footwear'],
    isFeatured: true
  },

  // 5. "WHY ISN'T THIS FREE?" AUDIT EXAMPLE: "FREE iPhone 16 Pro"
  {
    id: 'deal-carrier-free-iphone',
    title: 'Get Apple iPhone 16 Pro "On Us" with Trade-in & Unlimited Plan',
    description: 'Promotional carrier offer advertising a "$0 Free iPhone". Our Deal Intelligence engine analyzes the mandatory contract requirements below.',
    storeId: 'store-apple',
    storeName: 'Apple / Verizon Direct',
    storeLogo: 'https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?auto=format&fit=crop&w=120&h=120&q=80',
    storeDomain: 'apple.com',
    dealType: 'sale',
    discountDisplay: 'Advertised as "$0 Free"',
    category: 'Electronics & Computers',
    subcategory: 'Smartphones',
    targetUrl: 'https://apple.com',
    directMerchantUrl: 'https://apple.com',
    isAffiliateLink: false,
    channel: 'ONLINE_AND_IN_STORE',
    geoAvailabilityText: 'Available nationwide with credit approval and qualifying wireless line',
    country: 'US',
    currency: 'USD',
    freeClassification: 'NOT_FREE',
    freeRequirementNote: 'Requires 24-month unlimited wireless contract + line activation fee. Minimum total commitment: $2,160.',
    whyNotFree: {
      isActuallyFree: false,
      classification: 'NOT_FREE',
      headline: 'NOT ACTUALLY FREE — Requires $2,160 Minimum Service Commitment',
      requirements: [
        'Requires 24-month binding postpaid unlimited wireless contract ($85/mo)',
        'Mandatory one-time device activation fee ($35.00)',
        'Eligible high-tier smartphone trade-in required (valued at $300+)',
        'Monthly device bill credits will forfeit if line is cancelled or downgraded early',
        'State and local sales tax on full retail value ($999) due at checkout (~$85)'
      ],
      minimumCommitmentDollar: 2160.00,
      contractTermMonths: 24,
      monthlyPaymentRequired: 85.00,
      creditCardRequired: true,
      autoRenews: true,
      shippingCost: 0,
      taxesOrFeesEstimated: 120.00,
      explanation: 'While the phone itself receives monthly bill credits offsetting the $999 retail price, the mandatory 24-month unlimited plan at $85/month, $35 activation fee, and sales tax require a minimum financial commitment of $2,160. This does not meet SNAGZ criteria for a $0 Free Offer.'
    },
    originalPrice: 999.00,
    currentPrice: 999.00,
    estimatedFinalPrice: 0.00,
    estimatedSavingsDollar: 999.00,
    estimatedSavingsPercent: 100,
    dealScore: null /* insufficient data — no evidence */,
    dealScoreLabel: 'Good Value',
    dataConfidence: null /* insufficient data — no evidence */,
    scoreFactors: {
      discountDepth: 80,
      reliability: 99,
      priceHistoryAdvantage: 60,
      stackPotential: 40,
      communityTrust: 65
    },
    verification: {
      status: 'VERIFIED_ACTIVE',
      lastChecked: '2026-08-30T17:00:00Z',
      lastSuccessful: '2026-08-30T17:00:00Z',
      method: 'official_api_feed',
      source: 'Carrier Direct Promotional Terms',
      confidenceScore: null /* insufficient data — no evidence */,
      userConfirmations: 0,
      userFailureReports: 4,
      lastUserConfirmedAgo: '2 hours ago',
      verificationAgeHours: 2.0,
      isOutdatedVerification: false
    },
    expiration: {
      expirationDate: '2026-09-30T23:59:59Z',
      expirationSource: 'retailer_terms',
      expirationConfidence: 99,
      label: 'Expires in 31 days',
      isExpiringSoon: false,
      isExpired: false,
      daysRemaining: 31
    },
    productName: 'Apple iPhone 16 Pro 128GB',
    productImage: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=400&h=300&q=80',
    sourcePriority: 1,
    sourceName: 'Official Carrier Terms',
    createdAt: '2026-08-30T08:00:00Z',
    popularityCount: 0,
    tags: ['iphone', 'apple', 'smartphone', 'free phone', 'carrier promotion'],
    isFeatured: false
  },

  // 7. SEPHORA FREE DELUXE SAMPLE BUNDLE (FREE WITH PURCHASE)
  {
    id: 'deal-sephora-free-samples',
    title: 'Sephora: Free 8-Piece Luxury Deluxe Fragrance & Skincare Bag',
    description: 'Free sample bag with top designer miniatures (YSL, Dior, Sol de Janeiro) on orders of $45 or more.',
    storeId: 'store-sephora',
    storeName: 'Sephora',
    storeLogo: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=120&h=120&q=80',
    storeDomain: 'sephora.com',
    code: 'LUXEBAG',
    dealType: 'free_offer',
    discountDisplay: 'Free with $45 Order',
    category: 'Beauty & Cosmetics',
    subcategory: 'Samples & Bundles',
    targetUrl: 'https://www.sephora.com',
    directMerchantUrl: 'https://www.sephora.com',
    isAffiliateLink: true,
    channel: 'ONLINE_AND_IN_STORE',
    geoAvailabilityText: 'Available nationwide online and at US Sephora retail stores',
    country: 'US',
    currency: 'USD',
    freeClassification: 'FREE_WITH_PURCHASE',
    freeRequirementNote: 'Requires minimum $45 merchandise order before taxes.',
    whyNotFree: {
      isActuallyFree: false,
      classification: 'FREE_WITH_PURCHASE',
      headline: 'FREE WITH PURCHASE — Requires $45 Minimum Qualifying Merchandise Order',
      requirements: [
        'Cart subtotal must equal or exceed $45.00 before taxes and shipping',
        'Must enter promo code LUXEBAG in cart',
        'Must be a Sephora Beauty Insider member (free to join)',
        'One free bag per transaction while supplies last'
      ],
      minimumCommitmentDollar: 45.00,
      creditCardRequired: true,
      autoRenews: false,
      explanation: 'The sample bag containing ~$65 in luxury deluxe miniatures is free, but requires buying at least $45 of regular merchandise.'
    },
    originalPrice: 65.00,
    currentPrice: 0.00,
    estimatedFinalPrice: 0.00,
    estimatedSavingsDollar: 65.00,
    estimatedSavingsPercent: 100,
    dealScore: null /* insufficient data — no evidence */,
    dealScoreLabel: 'Outstanding Deal',
    dataConfidence: null /* insufficient data — no evidence */,
    scoreFactors: {
      discountDepth: 95,
      reliability: 98,
      priceHistoryAdvantage: 90,
      stackPotential: 92,
      communityTrust: 95
    },
    verification: {
      status: 'VERIFIED_ACTIVE',
      lastChecked: '2026-08-30T18:15:00Z',
      lastSuccessful: '2026-08-30T18:15:00Z',
      method: 'automated_checkout_probe',
      source: 'Sephora Official Promotions API',
      confidenceScore: null /* insufficient data — no evidence */,
      userConfirmations: 0,
      userFailureReports: 1,
      lastUserConfirmedAgo: '22 minutes ago',
      verificationAgeHours: 0.4,
      isOutdatedVerification: false
    },
    expiration: {
      expirationDate: '2026-09-05T23:59:59Z',
      expirationSource: 'retailer_terms',
      expirationConfidence: 95,
      label: 'Expires in 6 days',
      isExpiringSoon: false,
      isExpired: false,
      daysRemaining: 6
    },
    sourcePriority: 1,
    sourceName: 'Official Retailer API',
    createdAt: '2026-08-30T10:00:00Z',
    popularityCount: 0,
    tags: ['sephora', 'free sample', 'beauty', 'skincare', 'perfume', 'makeup'],
    isFeatured: false
  },

  // 8. DOMINO'S PIZZA: 50% OFF ALL MENU PRICED PIZZAS
  {
    id: 'deal-dominos-50-off',
    title: 'Domino’s Pizza: 50% Off All Menu-Priced Pizzas (Carryout or Delivery)',
    description: 'National half-price pizza week! Valid on all crusts, specialty recipes, and custom toppings with coupon code.',
    storeId: 'store-dominos',
    storeName: 'Domino’s Pizza',
    storeLogo: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=120&h=120&q=80',
    storeDomain: 'dominos.com',
    code: '50OFFPIZZA',
    dealType: 'coupon_code',
    discountDisplay: '50% OFF Menu Price',
    category: 'Restaurants & Food',
    subcategory: 'Pizza & Fast Food',
    targetUrl: 'https://www.dominos.com',
    directMerchantUrl: 'https://www.dominos.com',
    isAffiliateLink: false,
    channel: 'ONLINE_AND_IN_STORE',
    geoAvailabilityText: 'Available nationwide at all participating US Domino’s franchise locations',
    country: 'US',
    currency: 'USD',
    freeClassification: 'NOT_FREE',
    originalPrice: 21.99,
    currentPrice: 10.99,
    estimatedFinalPrice: 10.99,
    estimatedSavingsDollar: 11.00,
    estimatedSavingsPercent: 50.0,
    dealScore: null /* insufficient data — no evidence */,
    dealScoreLabel: 'Outstanding Deal',
    dataConfidence: null /* insufficient data — no evidence */,
    scoreFactors: {
      discountDepth: 98,
      reliability: 99,
      priceHistoryAdvantage: 96,
      stackPotential: 90,
      communityTrust: 99
    },
    verification: {
      status: 'VERIFIED_ACTIVE',
      lastChecked: '2026-08-30T18:40:00Z',
      lastSuccessful: '2026-08-30T18:40:00Z',
      method: 'automated_checkout_probe',
      source: 'Domino’s National Menu API',
      confidenceScore: null /* insufficient data — no evidence */,
      userConfirmations: 0,
      userFailureReports: 2,
      lastUserConfirmedAgo: '6 minutes ago',
      verificationAgeHours: 0.1,
      isOutdatedVerification: false
    },
    expiration: {
      expirationDate: '2026-08-31T23:59:59Z',
      expirationSource: 'retailer_terms',
      expirationConfidence: 100,
      label: 'Expires Tomorrow',
      isExpiringSoon: true,
      isExpired: false,
      daysRemaining: 1
    },
    productName: 'Domino’s Large Specialty Pizza',
    sourcePriority: 1,
    sourceName: 'Official Brand Promo Feed',
    createdAt: '2026-08-30T07:00:00Z',
    popularityCount: 0,
    tags: ['pizza', 'dominos', 'food', 'restaurant', '50 off', 'dinner'],
    isFeatured: true
  },

  // 9. LOCAL RESTAURANT / GROCERY REGIONAL DEAL: Iowa & Midwest Hy-Vee / Target Local
  {
    id: 'deal-iowa-local-grocery',
    title: 'Midwest Regional Market: Buy 1 Get 1 Free Premium USDA Choice Beef',
    description: 'Weekly local circular grocery special. Available for local shoppers at participating Midwest and Iowa locations.',
    storeId: 'store-target',
    storeName: 'Hy-Vee / Regional Supermarket',
    storeLogo: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=120&h=120&q=80',
    storeDomain: 'target.com',
    dealType: 'bogo',
    discountDisplay: 'BOGO FREE (In-Store)',
    category: 'Restaurants & Food',
    subcategory: 'Groceries',
    targetUrl: 'https://target.com',
    directMerchantUrl: 'https://target.com',
    isAffiliateLink: false,
    channel: 'IN_STORE',
    geoAvailabilityText: 'Available at participating Iowa, Illinois, and Minnesota regional locations only',
    isLocalOnly: true,
    state: 'IA',
    city: 'Des Moines',
    zipCode: '50309',
    country: 'US',
    currency: 'USD',
    freeClassification: 'FREE_WITH_PURCHASE',
    freeRequirementNote: 'In-store only with digital FuelSaver/RedCard card scan.',
    originalPrice: 28.00,
    currentPrice: 14.00,
    estimatedFinalPrice: 14.00,
    estimatedSavingsDollar: 14.00,
    estimatedSavingsPercent: 50.0,
    dealScore: null /* insufficient data — no evidence */,
    dealScoreLabel: 'Outstanding Deal',
    dataConfidence: null /* insufficient data — no evidence */,
    scoreFactors: {
      discountDepth: 92,
      reliability: 94,
      priceHistoryAdvantage: 90,
      stackPotential: 85,
      communityTrust: 90
    },
    verification: {
      status: 'VERIFIED_ACTIVE',
      lastChecked: '2026-08-30T16:00:00Z',
      lastSuccessful: '2026-08-30T16:00:00Z',
      method: 'official_api_feed',
      source: 'Regional Weekly Circular API',
      confidenceScore: null /* insufficient data — no evidence */,
      userConfirmations: 0,
      userFailureReports: 1,
      lastUserConfirmedAgo: '45 minutes ago',
      verificationAgeHours: 2.5,
      isOutdatedVerification: false
    },
    expiration: {
      expirationDate: '2026-09-02T23:59:59Z',
      expirationSource: 'retailer_terms',
      expirationConfidence: 95,
      label: 'Expires in 3 days',
      isExpiringSoon: false,
      isExpired: false,
      daysRemaining: 3
    },
    sourcePriority: 2,
    sourceName: 'Regional Store Weekly Ad',
    createdAt: '2026-08-30T06:30:00Z',
    popularityCount: 0,
    tags: ['groceries', 'bogo', 'meat', 'local deals', 'iowa', 'in-store'],
    isFeatured: false
  },

  // 10. APPLE MACBOOK AIR M3 LAPTOP
  {
    id: 'deal-macbook-air-m3',
    title: 'Apple MacBook Air 13-inch M3 Chip (16GB Unified Memory, 256GB SSD)',
    description: 'All-time low price on the M3 MacBook Air. High-performance liquid retina display with MagSafe 3 charging.',
    storeId: 'store-bestbuy',
    storeName: 'Best Buy',
    storeLogo: 'https://images.unsplash.com/photo-1550009158-9ebf69173e03?auto=format&fit=crop&w=120&h=120&q=80',
    storeDomain: 'bestbuy.com',
    code: 'MAC100',
    dealType: 'coupon_code',
    discountDisplay: '$200 OFF + Code',
    category: 'Electronics & Computers',
    subcategory: 'Laptops & Computers',
    targetUrl: 'https://www.bestbuy.com',
    directMerchantUrl: 'https://www.bestbuy.com',
    isAffiliateLink: true,
    channel: 'ONLINE_AND_IN_STORE',
    geoAvailabilityText: 'Available nationwide online and at Best Buy stores with free next-day delivery',
    country: 'US',
    currency: 'USD',
    freeClassification: 'NOT_FREE',
    originalPrice: 1099.00,
    currentPrice: 899.00,
    estimatedFinalPrice: 799.00,
    estimatedSavingsDollar: 300.00,
    estimatedSavingsPercent: 27.3,
    dealScore: null /* insufficient data — no evidence */,
    dealScoreLabel: 'Outstanding Deal',
    dataConfidence: null /* insufficient data — no evidence */,
    scoreFactors: {
      discountDepth: 98,
      reliability: 99,
      priceHistoryAdvantage: 99,
      stackPotential: 94,
      communityTrust: 99
    },
    verification: {
      status: 'VERIFIED_ACTIVE',
      lastChecked: '2026-08-30T18:50:00Z',
      lastSuccessful: '2026-08-30T18:50:00Z',
      method: 'automated_checkout_probe',
      source: 'Official Best Buy Developer Feed',
      confidenceScore: null /* insufficient data — no evidence */,
      userConfirmations: 0,
      userFailureReports: 1,
      lastUserConfirmedAgo: '9 minutes ago',
      verificationAgeHours: 0.1,
      isOutdatedVerification: false
    },
    expiration: {
      expirationDate: '2026-09-03T23:59:59Z',
      expirationSource: 'retailer_terms',
      expirationConfidence: 98,
      label: 'Expires in 4 days',
      isExpiringSoon: false,
      isExpired: false,
      daysRemaining: 4
    },
    stacking: {
      isStackable: true,
      originalPrice: 1099.00,
      currentSalePrice: 899.00,
      actualCheckoutPrice: 799.00,
      estimatedEffectivePrice: 799.00,
      totalSaved: 300.00,
      totalSavedPercentage: 27.3,
      components: [
        { title: 'Store Sale Markdown', type: 'sale', discountAmount: 200.00, permitted: true, confidence: 100 },
        { title: 'Exclusive Promo Code MAC100', type: 'store_coupon', code: 'MAC100', discountAmount: 100.00, permitted: true, confidence: 99 },
        { title: 'Free Express Shipping', type: 'free_shipping', discountAmount: 0.00, permitted: true, confidence: 100 }
      ]
    },
    priceAnalysis: {
      currentPrice: 899.00,
      originalPrice: 1099.00,
      lowestObserved: 799.00,
      highestObserved: 1099.00,
      typicalHistoricalPrice: 999.00,
      isRealDiscount: true,
      historicalSaleFrequency: 'Rare',
      verdict: 'ALL_TIME_LOW',
      verdictReason: '$799 after coupon is the all-time lowest recorded price for the M3 16GB MacBook Air.',
      lowestIn12MonthsClaim: 'Lowest recorded price in the last 12 months across all authorized Apple distributors.',
      history: [
        { date: '2026-03-01', price: 1099.00, retailer: 'Apple' },
        { date: '2026-06-15', price: 999.00, retailer: 'Best Buy' },
        { date: '2026-08-30', price: 799.00, retailer: 'Best Buy', event: 'Coupon Stack' }
      ]
    },
    productName: 'Apple MacBook Air 13-inch M3 (16GB RAM)',
    productImage: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=400&h=300&q=80',
    barcode: '195949120481',
    sourcePriority: 1,
    sourceName: 'Official Retailer API',
    createdAt: '2026-08-30T08:30:00Z',
    popularityCount: 0,
    tags: ['macbook', 'apple', 'laptop', 'macbook air', 'm3', 'computer'],
    isFeatured: true
  }
];

// Initial Price Drop Combination Alerts Feed
export const initialPriceDropAlerts: PriceDropCombinationAlert[] = [
  // Intentionally empty. Three stale seed alerts lived here (a TV, Sony
  // headphones and a MacBook Air, all timestamped 2026-08-30 with unverified
  // coupon codes). They loaded into db.priceDropAlerts on every server start,
  // so the bell badge showed "3" forever on every device, and the drawer had
  // no way to dismiss them. Real alerts are created by the alerting flow;
  // until one exists, the badge must read 0 — never a hardcoded seed.
];

// Initial Savings Tracker State (Audited & Confirmed)
export const initialSavingsTracker: SavingsTrackerState = {
  estimatedSavingsTotal: 820.40,
  confirmedSavingsTotal: 642.18,
  couponsUsedCount: 37,
  dealsSavedCount: 14,
  cashbackEarnedTotal: 48.60,
  rebatesClaimedTotal: 25.00,
  savingsThisMonth: 87.42,
  savingsThisYear: 642.18,
  averageSavingsPercentage: 18.4,
  history: [
    {
      id: 'log-1',
      dealId: 'deal-dominos-50-off',
      dealTitle: 'Domino’s 50% Off Pizza Order',
      storeName: 'Domino’s Pizza',
      amountSaved: 11.00,
      couponCode: '50OFFPIZZA',
      type: 'confirmed',
      date: '2026-08-30T18:00:00Z'
    },
    {
      id: 'log-2',
      dealId: 'deal-nike-airmax-90',
      dealTitle: 'Nike Air Max 90 Classic Sneakers',
      storeName: 'Nike',
      amountSaved: 47.00,
      couponCode: 'AIR25EXTRA',
      type: 'confirmed',
      cashbackEarned: 5.40,
      date: '2026-08-28T14:30:00Z'
    },
    {
      id: 'log-3',
      dealId: 'deal-target-groceries',
      dealTitle: 'Target Circle Household Essentials Stock-Up',
      storeName: 'Target',
      amountSaved: 29.42,
      couponCode: 'CIRCLE15',
      type: 'confirmed',
      date: '2026-08-25T11:15:00Z'
    },
    {
      id: 'log-4',
      dealId: 'deal-bestbuy-tv',
      dealTitle: 'Hisense 55-inch 4K TV Stacking Coupon',
      storeName: 'Best Buy',
      amountSaved: 100.00,
      couponCode: 'TV50SAVE',
      type: 'estimated',
      date: '2026-08-30T18:45:00Z'
    }
  ],
  achievements: [
    {
      id: 'ach-first-deal',
      title: 'First Deal Saved',
      description: 'Bookmark your first verified deal to your personal list.',
      icon: 'Bookmark',
      category: 'deals',
      unlocked: true,
      unlockedAt: '2026-08-01T10:00:00Z',
      progress: 1,
      maxProgress: 1
    },
    {
      id: 'ach-first-coupon',
      title: 'First Coupon Used',
      description: 'Apply and confirm a verified discount code at checkout.',
      icon: 'Ticket',
      category: 'coupons',
      unlocked: true,
      unlockedAt: '2026-08-05T12:00:00Z',
      progress: 1,
      maxProgress: 1
    },
    {
      id: 'ach-100-saved',
      title: '$100 Saved Milestone',
      description: 'Reach $100 in audited confirmed savings across all retailers.',
      icon: 'DollarSign',
      category: 'savings',
      unlocked: true,
      unlockedAt: '2026-08-14T16:20:00Z',
      progress: 100,
      maxProgress: 100
    },
    {
      id: 'ach-500-saved',
      title: '$500 Saved Club',
      description: 'Surpass $500 in lifetime confirmed financial savings.',
      icon: 'Award',
      category: 'savings',
      unlocked: true,
      unlockedAt: '2026-08-26T09:40:00Z',
      progress: 500,
      maxProgress: 500
    },
    {
      id: 'ach-free-finder',
      title: '10 Free Offers Found',
      description: 'Claim or save 10 verified $0 Free offers or free sample bundles.',
      icon: 'Gift',
      category: 'free_offers',
      unlocked: false,
      progress: 8,
      maxProgress: 10
    },
    {
      id: 'ach-master-stacker',
      title: 'Master Stacker',
      description: 'Successfully execute a 3-tier stack (Store Sale + Promo Code + Cashback).',
      icon: 'Layers',
      category: 'deals',
      unlocked: true,
      unlockedAt: '2026-08-28T14:35:00Z',
      progress: 1,
      maxProgress: 1
    }
  ]
};

// Initial User Lists
export const initialUserLists: UserList[] = [
  {
    id: 'list-wishlist',
    name: 'Electronics & Tech Wishlist',
    description: 'Upcoming holiday upgrades and gadget price drop tracking.',
    dealIds: ['deal-wireless-headphones-best-deal', 'deal-55-inch-tv-drop', 'deal-macbook-air-m3'],
    notes: {
      'deal-wireless-headphones-best-deal': 'Best Buy currently has the #1 best deal at $151 after code SONIC20',
      'deal-55-inch-tv-drop': 'Check living room mount dimensions before purchasing ($299 net)'
    },
    createdAt: '2026-08-20T10:00:00Z',
    updatedAt: '2026-08-30T18:55:00Z'
  },
  {
    id: 'list-freebies',
    name: 'Freebies & Weekend Outings',
    description: 'Zero-dollar free admissions and sample packs.',
    dealIds: ['deal-sephora-free-samples'],
    notes: {
    },
    createdAt: '2026-08-22T14:00:00Z',
    updatedAt: '2026-08-30T18:00:00Z'
  }
];

// Initial Watchlist
export const initialWatchlist: ProductWatchlistItem[] = [
  {
    id: 'watch-airpods',
    productName: 'Apple AirPods Pro (2nd Gen)',
    targetPrice: 175.00,
    currentBestPrice: 166.00,
    bestStore: 'Best Buy',
    imageUrl: 'https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?auto=format&fit=crop&w=120&h=120&q=80',
    activeCouponsCount: 2,
    cashbackRate: 3.5,
    lowest12MonthPrice: 166.00,
    lastChecked: '2026-08-30T18:40:00Z',
    dealId: 'deal-wireless-headphones-best-deal',
    hasPriceDropAlert: true,
    alertHeadline: 'Target met! Now $166 after coupon ($9 below your target).'
  },
  {
    id: 'watch-macbook',
    productName: 'MacBook Air 13-inch M3 16GB',
    targetPrice: 850.00,
    currentBestPrice: 799.00,
    bestStore: 'Best Buy',
    imageUrl: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=120&h=120&q=80',
    activeCouponsCount: 1,
    cashbackRate: 1.5,
    lowest12MonthPrice: 799.00,
    lastChecked: '2026-08-30T18:50:00Z',
    dealId: 'deal-macbook-air-m3',
    hasPriceDropAlert: true,
    alertHeadline: 'All-Time Low! $799 after code MAC100 ($51 below target).'
  },
  {
    id: 'watch-dyson',
    productName: 'Dyson V12 Slim Cordless Vacuum',
    targetPrice: 450.00,
    currentBestPrice: 424.00,
    bestStore: 'Home Depot',
    imageUrl: 'https://images.unsplash.com/photo-1558317374-067fb5f30001?auto=format&fit=crop&w=120&h=120&q=80',
    activeCouponsCount: 2,
    cashbackRate: 2.0,
    lowest12MonthPrice: 424.00,
    lastChecked: '2026-08-30T16:20:00Z',
    hasPriceDropAlert: true,
    alertHeadline: 'Lowest recorded price in 12 months: $424.'
  }
];

// Initial Deal Alerts
export const initialDealAlerts: DealAlert[] = [
  {
    id: 'alert-cfg-1',
    query: 'AirPods Pro',
    type: 'price_drop',
    targetCategory: 'Electronics & Computers',
    targetPriceMax: 180,
    notifyEmail: true,
    notifyPush: true,
    active: true,
    matchCount: 3,
    createdAt: '2026-08-15T12:00:00Z'
  },
  {
    id: 'alert-cfg-2',
    query: 'Free Food & Pizza',
    type: 'free_food',
    targetCategory: 'Restaurants & Food',
    notifyEmail: false,
    notifyPush: true,
    active: true,
    matchCount: 5,
    createdAt: '2026-08-20T14:00:00Z'
  }
];

// Initial User Reports
export const initialUserReports: UserReport[] = [
  {
    id: 'rep-1',
    dealId: 'deal-unverified-vintage-audio',
    dealTitle: 'Bose SoundLink Revolve+ II Bluetooth Speaker',
    storeName: 'Amazon',
    reportType: 'coupon_rejected',
    comment: 'Coupon code BOSE60OFF says invalid at checkout for third-party sellers.',
    userIpOrId: 'usr-8829',
    createdAt: '2026-08-30T18:10:00Z',
    status: 'pending'
  },
  {
    id: 'rep-2',
    dealId: 'deal-dominos-50-off',
    dealTitle: 'Domino’s: 50% Off All Menu-Priced Pizzas',
    storeName: 'Domino’s Pizza',
    reportType: 'works',
    savedAmountReported: 11.00,
    comment: 'Worked perfectly on a large extravaganza pan pizza! Saved $11.',
    userIpOrId: 'usr-3312',
    createdAt: '2026-08-30T19:25:00Z',
    status: 'resolved'
  }
];

// Initial User Privacy Settings
export const initialPrivacySettings: UserPrivacySettings = {
  allowPersonalization: true,
  allowLocationDeals: true,
  allowPushNotifications: true,
  notificationFrequency: 'realtime',
  currency: 'USD',
  enableOfflineCache: true
};

// Database storage singleton
export function dealDedupeKey(d: Deal): string {
  // Store + core product tokens + checkout price. Suffixes after
  // ':'/'—'/'-' and parentheticals are variant noise, and filler
  // tokens (weekly ad, store name repeats, pack wording) must not
  // split the same product into duplicate cards. Size/count tokens
  // stay — a 42ct and a 100ct are different deals.
  let t = (d.title || '').toLowerCase();
  t = t.split(':')[0].split(' — ')[0].split(' - ')[0];
  t = t.replace(/\([^)]*\)/g, ' ').replace(/\$[0-9]+(?:\.[0-9]{2})?/g, ' ');
  const storeTokens = new Set((d.storeName || '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean));
  const filler = new Set(['weekly', 'ad', 'matchups', 'matchup', 'deal', 'deals', 'sale', 'the', 'a', 'an', 'and', 'or', 'with', 'for', 'at', 'in', 'of', 'pack', 'count', 'ct', 'any', 'all', 'select', 'selected', 'varieties', 'variety', 'crisps', 'ounces', 'ounce']);
  const rawTokens = t.split(/[^a-z0-9.]+/).map((w) => w.replace(/^\.+|\.+$/g, '')).filter((w) => w && !filler.has(w) && !storeTokens.has(w));
  // Collapse repeated token runs ("5 oz. 5 oz." == "5 oz.") and exact dupes.
  const tokens: string[] = [];
  for (const w of rawTokens) if (!tokens.includes(w)) tokens.push(w);
  const price = typeof (d as any).checkoutToday === 'number' ? (d as any).checkoutToday
    : typeof d.currentPrice === 'number' ? d.currentPrice : '';
  return `${(d.storeId || d.storeName || '').toLowerCase()}|${tokens.join(' ')}|${price}`;
};

class InMemoryDatabase {
  stores: Store[] = [...comprehensiveStores];
  deals: Deal[] = [...initialDeals];
  userLists: UserList[] = [...initialUserLists];
  dealAlerts: DealAlert[] = [...initialDealAlerts];
  watchlist: ProductWatchlistItem[] = [...initialWatchlist];
  reports: UserReport[] = [...initialUserReports];
  priceDropAlerts: PriceDropCombinationAlert[] = [...initialPriceDropAlerts];
  savingsTracker: SavingsTrackerState = { ...initialSavingsTracker };
  privacySettings: UserPrivacySettings = { ...initialPrivacySettings };
  savedDealIds: Set<string> = new Set(['deal-wireless-headphones-best-deal', 'deal-kroger-fresh-chicken-weekly']);
  followedStoreIds: Set<string> = new Set(['store-cvs', 'store-kroger', 'store-walmart', 'store-homedepot', 'store-aldi']);
  searchHistory: string[] = ['CVS', 'Kroger chicken', 'Walmart Rollback', 'Home Depot tools', 'Dollar General $5 off $25'];
  locations: StoreLocation[] = [...sampleStoreLocations];
  loyaltyPrograms: StoreLoyaltyProgram[] = [...sampleLoyaltyPrograms];
  promoCodes: PromoCode[] = [...legitimatePromoCodes];
  hiddenDeals: Map<string, HiddenDealItem> = new Map();

  // Build-time snapshot baseline (see scripts/generate-deals-snapshot.ts).
  // snapshotFetchedAt is the ISO timestamp the snapshot was generated, or
  // null when no usable snapshot was loaded. FeedManager treats a loaded
  // snapshot as the last ingestion run, so a cold instance serves full
  // counts immediately and refreshes in the background instead of blocking
  // the first request on live ingestion.
  snapshotFetchedAt: string | null = null;
  snapshotDealCount = 0;

  constructor() {
    this.loadSnapshotBaseline();
    // Dead deals are pulled, always (user rule Dec 10, 2026): purge any
    // dead seed/baseline deals at load, not just flag them.
    this.purgeDeadDeals();
    this.initDeals();
  }

  /**
   * Physically remove dead deals and dead promo codes from memory
   * (server/deadDeal.ts is the single rule). Flagging alone let dead
   * deals persist and leak through any surface that forgot to filter.
   * Returns how many records were pulled.
   */
  purgeDeadDeals(now: number = Date.now()): number {
    const beforeDeals = this.deals.length;
    const beforeCodes = this.promoCodes.length;
    // Dead pulled; survivors sanitized (honest scores/labels/freshness)
    // so even a surface reading db.deals directly cannot serve a
    // fabricated trust score or a net-zero "FREE".
    this.deals = this.deals.filter((d) => !isDeadDeal(d, now)).map((d) => sanitizeDeal(d, now));
    this.promoCodes = this.promoCodes.filter((c) => !isDeadPromoCode(c, now)).map((c) => sanitizePromoCode(c, now));
    return (beforeDeals - this.deals.length) + (beforeCodes - this.promoCodes.length);
  }

  /**
   * THE canonical live-deal set — single source of truth for every count
   * (API, homepage, SEO, ZIG, stores, categories). db deals merged with
   * the CVS ecosystem by id (ecosystem is synchronous, so a cold
   * serverless instance counts the same as a warm one), dead pulled by
   * the shared TTL/expiry rule, same-product duplicates collapsed, every
   * record sanitized. CVS count = getLiveDeals() filtered to CVS —
   * everywhere, no exceptions.
   */
  getLiveDeals(now: number = Date.now()): Deal[] {
    this.purgeDeadDeals(now);
    const byId = new Map<string, Deal>();
    for (const d of this.deals) if (d && d.id) byId.set(d.id, d);
    try {
      for (const d of getCVSEcosystemDeals()) {
        if (d && d.id && !isDeadDeal(d, now)) byId.set(d.id, sanitizeDeal(d, now));
      }
    } catch {
      // Ecosystem unavailable — serve db deals only.
    }
    const coreKey = dealDedupeKey;
    const byProduct = new Map<string, Deal>();
    for (const d of byId.values()) {
      if (isDeadDeal(d, now)) continue;
      const key = coreKey(d);
      const existing = byProduct.get(key);
      if (!existing) { byProduct.set(key, d); continue; }
      const preferNew =
        (d.id.startsWith('deal-cvs-') && !existing.id.startsWith('deal-cvs-')) ||
        (!!d.savingsRecipe && !existing.savingsRecipe);
      if (preferNew) byProduct.set(key, d);
    }
    // Subset collapse: same store + same price, and one's core tokens are
    // a subset of the other's ("Pringles $4" vs "Pringles 5.2-6.42 oz $4")
    // is one deal listed twice. Distinct explicit sizes both present
    // (5 oz vs 10 oz) are never subsets, so they stay separate.
    const deals = [...byProduct.values()];
    const dropped = new Set<string>();
    const tokenSet = (d: Deal) => new Set(dealDedupeKey(d).split('|')[1].split(' ').filter(Boolean));
    for (let i = 0; i < deals.length; i++) {
      if (dropped.has(deals[i].id)) continue;
      for (let j = i + 1; j < deals.length; j++) {
        if (dropped.has(deals[j].id)) continue;
        const a = deals[i], b = deals[j];
        if ((a.storeId || a.storeName) !== (b.storeId || b.storeName)) continue;
        const pa = (a as any).checkoutToday ?? a.currentPrice;
        const pb = (b as any).checkoutToday ?? b.currentPrice;
        if (typeof pa !== 'number' || pa !== pb) continue;
        const ta = tokenSet(a), tb = tokenSet(b);
        const [small, big] = ta.size <= tb.size ? [ta, tb] : [tb, ta];
        if (small.size === 0 || ![...small].every((w) => big.has(w))) continue;
        // Keep the more specific listing (more tokens / recipe).
        const drop = ta.size === tb.size ? b : ta.size < tb.size ? a : b;
        dropped.add(drop.id);
        if (drop === a) break;
      }
    }
    return deals.filter((d) => !dropped.has(d.id));
  }

  /** Live counts per store id + per category, from getLiveDeals() only. */
  getLiveCounts(now: number = Date.now()): {
    total: number;
    cvs: number;
    byStoreId: Record<string, number>;
    byCategory: Record<string, number>;
  } {
    const live = this.getLiveDeals(now);
    const byStoreId: Record<string, number> = {};
    const byCategory: Record<string, number> = {};
    let cvs = 0;
    for (const d of live) {
      if (d.storeId) byStoreId[d.storeId] = (byStoreId[d.storeId] || 0) + 1;
      if (d.category) byCategory[d.category] = (byCategory[d.category] || 0) + 1;
      if (d.storeId === 'store-cvs' || /cvs/i.test(d.storeName || '')) cvs++;
    }
    return { total: live.length, cvs, byStoreId, byCategory };
  }

  /** Stores with counts from the canonical live set; no invented scores/rates. */
  getLiveStores(now: number = Date.now()): Store[] {
    const counts = this.getLiveCounts(now);
    const couponCounts: Record<string, number> = {};
    for (const c of this.promoCodes) {
      if (isDeadPromoCode(c, now)) continue;
      const key = (c.storeSlug || '').toLowerCase();
      couponCounts[key] = (couponCounts[key] || 0) + 1;
    }
    return this.stores.map((s) =>
      sanitizeStore(s, counts.byStoreId[s.id] || 0, couponCounts[s.slug] ?? couponCounts[s.id.replace(/^store-/, '')] ?? 0)
    );
  }

  getLivePromoCodes(now: number = Date.now()): PromoCode[] {
    this.purgeDeadDeals(now);
    return this.promoCodes.filter((c) => !isDeadPromoCode(c, now));
  }

  /**
   * Merge the build-time snapshot of collector-ingested deals into the
   * in-memory db, synchronously at cold start. Seed/ecosystem deals are
   * NOT in the snapshot (they come from code), so this only ever ADDS
   * collector deals by id — it can never resurrect a seed removed from
   * code. Deals whose real expiry has already passed are dropped (never
   * re-dated); dateless deals past their source TTL are dropped too. Skipped entirely when SNAGZ_NO_SNAPSHOT=1 (the snapshot
   * generator itself, so its before/after diff stays clean).
   */
  private loadSnapshotBaseline(): void {
    if (process.env.SNAGZ_NO_SNAPSHOT === '1') return;
    try {
      const snap: any = dealsSnapshot as any;
      const added = this.mergeBaselineData(snap);
      if (added > 0) {
        this.snapshotFetchedAt =
          typeof snap.generatedAt === 'string' ? snap.generatedAt : null;
        this.snapshotDealCount = added;
      }
    } catch (err: any) {
      console.warn('[db] Snapshot baseline unavailable:', err?.message || err);
    }
    // Second baseline: the hourly coupon engine's deals, merged with the
    // same expiry/dedupe rules. Its own try/catch, so a bad or missing
    // engine file can never break the snapshot path.
    try {
      this.mergeBaselineData(engineDeals as any);
    } catch (err: any) {
      console.warn('[db] Engine baseline unavailable:', err?.message || err);
    }
  }

  /**
   * Merge one baseline file (build-time snapshot or coupon-engine
   * export - same envelope) into the in-memory db. Adds only deals
   * whose id is not already present and whose real expiry has not
   * passed; dateless deals past their source TTL are dropped too. Promo codes dedupe on code|store and skip expired ones.
   * Returns how many deals were added.
   */
  private mergeBaselineData(snap: any): number {
    if (!snap || !Array.isArray(snap.deals) || snap.deals.length === 0) return 0;
    const now = Date.now();
    const existingIds = new Set(this.deals.map((d) => d.id));
    // Cross-baseline dedupe: the snapshot and the coupon engine both carry
    // Slickdeals deals, and id-only dedupe let the same deal in twice —
    // sometimes with conflicting prices (found Dec 10, 2026: 13 pairs).
    // Same store + same normalized title = same deal; first copy wins
    // (snapshot loads before the engine baseline).
    const titleKey = (storeName: any, title: any) =>
      `${String(storeName || '').toLowerCase()}|${String(title || '').toLowerCase().replace(/[^a-z0-9]/g, '')}`;
    const existingTitleKeys = new Set(this.deals.map((d) => titleKey(d.storeName, d.title)));
    let added = 0;
    for (const d of snap.deals) {
      if (!d || !d.id || existingIds.has(d.id)) continue;
      // Expired AND dateless-past-TTL baseline deals are dropped, never
      // re-dated (snapshot Dec 10 dateless RSS deals die by TTL).
      if (isDeadDeal(d, now)) continue;
      const key = titleKey(d.storeName, d.title);
      if (existingTitleKeys.has(key)) continue;
      // Decode HTML entities carried in baseline titles/descriptions.
      if (typeof d.title === 'string') d.title = stripHtml(d.title);
      if (typeof d.description === 'string') d.description = stripHtml(d.description);
      if (typeof d.productName === 'string') d.productName = stripHtml(d.productName);
      this.deals.push(d as Deal);
      existingIds.add(d.id);
      existingTitleKeys.add(key);
      added++;
    }
    const couponKey = (c: any) =>
      `${String(c.code).toUpperCase()}|${String(c.storeSlug || c.storeName || '').toLowerCase()}`;
    const existingCoupons = new Set(this.promoCodes.map(couponKey));
    for (const c of snap.promoCodes || []) {
      if (!c || !c.code || existingCoupons.has(couponKey(c))) continue;
      if (isDeadPromoCode(c, now)) continue;
      this.promoCodes.push(c as PromoCode);
      existingCoupons.add(couponKey(c));
    }
    return added;
  }

  private async initDeals() {
    try {
      const adapterPromises = [
        CVSAdapter.fetchDeals(),
        WalmartAdapter.fetchDeals(),
        WalgreensAdapter.fetchDeals(),
        KrogerAdapter.fetchDeals(),
        HomeDepotAdapter.fetchDeals(),
        AutoZoneAdapter.fetchDeals(),
        DollarGeneralAdapter.fetchDeals(),
        CostcoAdapter.fetchDeals(),
        AldiAdapter.fetchDeals()
      ];
      const adapterDeals = await Promise.all(adapterPromises);
      const flat = adapterDeals.flat();
      
      // Merge by ID (updating existing with rich adapter deals, appending new ones)
      flat.forEach(deal => {
        if (deal && deal.id) {
          const idx = this.deals.findIndex(d => d.id === deal.id);
          if (idx >= 0) {
            this.deals[idx] = deal;
          } else {
            this.deals.push(deal);
          }
        }
      });
    } catch (err) {
      console.error('Error harvesting initial adapter deals:', err);
    }
    this.purgeDeadDeals();
  }

  // Toggle user loyalty enrollment
  toggleLoyaltyEnrollment(programId: string): boolean {
    const prog = this.loyaltyPrograms.find(p => p.id === programId || p.storeId === programId);
    if (prog) {
      prog.userEnrolled = !prog.userEnrolled;
      return prog.userEnrolled;
    }
    return false;
  }

  // Get locations near ZIP
  getLocations(zip?: string, storeId?: string): StoreLocation[] {
    let locs = [...this.locations];
    if (storeId) {
      locs = locs.filter(l => l.storeId === storeId);
    }
    if (zip && zip.trim()) {
      const cleanZip = zip.trim();
      const directMatches = locs.filter(l => l.zipCode.startsWith(cleanZip.substring(0, 3)));
      if (directMatches.length > 0) return directMatches;
    }
    return locs;
  }

  // Pipeline logs & metrics
  pipelineRunHistory: { timestamp: string; itemsIngested: number; duplicatesFiltered: number; durationMs: number }[] = [];

  getMetrics(): AdminMetrics {
    // All counts from the canonical live set; no fabricated telemetry
    // (latency/crawl/API-usage numbers are 0/empty = not measured).
    const live = this.getLiveDeals();
    const expiring = live.filter(d => d.expiration.isExpiringSoon);
    const unverified = live.filter(d => d.verification.status === 'UNVERIFIED' || d.verification.status === 'POSSIBLY_EXPIRED');
    const freeOffers = live.filter(d => dealMoney(d).isTrulyFree);
    const scored = live.filter(d => typeof d.dealScore === 'number');
    const avgDealScore = scored.length ? Math.round(scored.reduce((a, d) => a + (d.dealScore as number), 0) / scored.length) : 0;
    const categoriesList: RetailerCategory[] = [
      'GROCERY','PHARMACY / HEALTH','GENERAL RETAIL','HOME IMPROVEMENT','AUTOMOTIVE',
      'ELECTRONICS','OFFICE / SCHOOL','CLOTHING','BEAUTY','RESTAURANTS / FOOD','PET','GAS / CONVENIENCE'
    ];
    const categoryBalance: CategoryBalanceMetric[] = categoriesList.map(cat => {
      const count = live.filter(d => d.retailerCategory === cat || (d.category || '').toLowerCase().includes(cat.toLowerCase().split('/')[0].trim().toLowerCase())).length;
      const percentage = live.length ? Math.round((count / live.length) * 100) : 0;
      const isOverWeighted = percentage > 25 && cat === 'CLOTHING';
      return { category: cat, dealCount: count, percentage, isOverWeighted,
        status: isOverWeighted ? 'OVER_WEIGHTED' : count < 2 ? 'UNDER_REPRESENTED' : 'OPTIMAL' };
    });
    const retailerHealth: RetailerDiscoveryHealth[] = this.stores.slice(0, 16).map(s => {
      const storeDeals = live.filter(d => d.storeId === s.id || d.storeDomain === s.domain);
      const lastObserved = storeDeals.map(d => d.observedAt || '').filter(Boolean).sort().pop() || '';
      return {
        storeId: s.id, storeName: s.name, category: s.category, logo: s.logo,
        lastSuccessfulCrawl: lastObserved,
        activeDeals: storeDeals.length,
        verifiedDeals: storeDeals.filter(d => d.verification?.status === 'VERIFIED_ACTIVE').length,
        unverifiedDeals: storeDeals.filter(d => d.verification?.status !== 'VERIFIED_ACTIVE').length,
        expiredDeals: 0, // dead deals are pulled, not counted
        sourceStatus: 'HEALTHY',
        averageLatencyMs: 0,
        searchPriorityWeight: 1.0
      };
    });
    const today = new Date().toISOString().slice(0, 10);
    return {
      totalDeals: live.length,
      activeDeals: live.length,
      expiringDeals: expiring.length,
      expiredDeals: 0,
      unverifiedDeals: unverified.length,
      dealsDiscoveredToday: live.filter(d => (d.observedAt || '').startsWith(today)).length,
      verificationFailures: 0,
      freeOffersCount: freeOffers.length,
      averageDealScore: avgDealScore,
      averageDataConfidence: 0, // INSUFFICIENT_DATA: no trust evidence
      userReportsPending: this.reports.filter(r => r.status === 'pending').length,
      duplicateDetectionsPrevented: 0,
      categoryImbalanceWarning: undefined,
      categoryBalance,
      retailerHealth,
      sourceHealth: [],
      apiUsage: { geminiCallsToday: 0, geminiCostEstimated: 0, cacheHitRate: 0, averageLatencyMs: 0 }
    } as AdminMetrics;
  }

  // Find Best Deal for a query or product with STORE-FIRST Intelligence
  findBestDeal(query?: string, category?: string): Deal | null {
    let pool = this.getLiveDeals();

    if (category && category !== 'All' && category !== 'ALL') {
      pool = pool.filter(d => 
        d.category.toLowerCase() === category.toLowerCase() || 
        d.subcategory?.toLowerCase() === category.toLowerCase() ||
        d.retailerCategory === category
      );
    }

    if (query && query.trim()) {
      const q = query.toLowerCase().trim();

      // Check if user specifically entered a retailer name (e.g. "CVS", "Walmart", "Kroger", "Home Depot")
      const matchedStore = this.stores.find(s => 
        s.name.toLowerCase() === q ||
        s.slug === q ||
        q.includes(s.name.toLowerCase()) ||
        s.name.toLowerCase().includes(q)
      );

      const matched = pool.filter(d =>
        d.title.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q) ||
        d.storeName.toLowerCase().includes(q) ||
        (d.productName && d.productName.toLowerCase().includes(q)) ||
        d.tags.some(t => t.toLowerCase().includes(q))
      );

      if (matched.length > 0) {
        pool = matched;

        // If matched a specific store, boost that store's deals to the top
        if (matchedStore) {
          pool.sort((a, b) => {
            const aIsStore = a.storeId === matchedStore.id || a.storeName.toLowerCase().includes(matchedStore.name.toLowerCase());
            const bIsStore = b.storeId === matchedStore.id || b.storeName.toLowerCase().includes(matchedStore.name.toLowerCase());
            if (aIsStore && !bIsStore) return -1;
            if (!aIsStore && bIsStore) return 1;
            return (dealMoney(a).net ?? 9999) - (dealMoney(b).net ?? 9999);
          });
          return pool[0];
        }
      }
    }

    if (pool.length === 0) return null;

    // Rank by true net cost, then checkout today (0% affiliate bias;
    // no confidence score exists to rank by).
    pool.sort((a, b) => {
      const ma = dealMoney(a); const mb = dealMoney(b);
      return (ma.net ?? 9999) - (mb.net ?? 9999) || (ma.checkoutToday ?? 9999) - (mb.checkoutToday ?? 9999);
    });

    return pool[0];
  }

  // Optimize Shopping Trip across stores
  optimizeShoppingTrip(
    items: (string | { name: string; quantity?: number })[],
    mode: 'MAXIMUM_SAVINGS' | 'MINIMUM_TRAVEL' = 'MAXIMUM_SAVINGS'
  ) {
    const parsedItems = items.map((it, idx) => {
      const name = typeof it === 'string' ? it : it.name;
      const quantity = (typeof it === 'object' && it.quantity) ? it.quantity : 1;
      return { id: `item-${idx + 1}`, name, quantity };
    });

    // Known item price catalog for realistic grocery & essentials shopping trip modeling
    const catalog: Record<string, { target: number; walmart: number; amazon: number; couponTarget?: number; couponWalmart?: number; codeTarget?: string }> = {
      'milk': { target: 3.99, walmart: 3.49, amazon: 4.29, couponTarget: 0.75, codeTarget: 'DAIRY75' },
      'eggs': { target: 4.29, walmart: 3.89, amazon: 4.99, couponWalmart: 0.50 },
      'chicken': { target: 12.99, walmart: 11.49, amazon: 14.99, couponTarget: 2.00, codeTarget: 'MEAT2' },
      'cereal': { target: 5.49, walmart: 4.99, amazon: 5.99, couponTarget: 1.50, codeTarget: 'CEREAL50' },
      'toothpaste': { target: 4.99, walmart: 4.49, amazon: 4.99, couponTarget: 1.00, codeTarget: 'ORALB1' },
      'laundry': { target: 19.99, walmart: 17.99, amazon: 19.49, couponTarget: 4.00, codeTarget: 'TIDE4' },
      'coffee': { target: 11.99, walmart: 10.49, amazon: 12.99, couponWalmart: 1.50 },
      'diapers': { target: 28.99, walmart: 26.99, amazon: 29.99, couponTarget: 5.00, codeTarget: 'BABY5' },
      'paper towels': { target: 16.99, walmart: 15.49, amazon: 17.99, couponTarget: 2.50 }
    };

    const getStorePrice = (name: string, store: 'target' | 'walmart' | 'amazon') => {
      const lower = name.toLowerCase();
      for (const [key, data] of Object.entries(catalog)) {
        if (lower.includes(key)) {
          const base = data[store];
          const discount = store === 'target' ? (data.couponTarget || 0) : store === 'walmart' ? (data.couponWalmart || 0) : 0;
          const coupon = store === 'target' ? data.codeTarget : undefined;
          return { basePrice: base, effectivePrice: base - discount, savings: discount, code: coupon };
        }
      }
      // default fallback
      const base = 8.50;
      return { basePrice: base, effectivePrice: base - 1.00, savings: 1.00, code: 'SAVE10' };
    };

    // Calculate One-Store Option (e.g. Target Single Trip)
    const targetItems = parsedItems.map(item => {
      const priceInfo = getStorePrice(item.name, 'target');
      return {
        itemId: item.id,
        itemName: item.name,
        price: Number((priceInfo.effectivePrice * item.quantity).toFixed(2)),
        savings: Number((priceInfo.savings * item.quantity).toFixed(2)),
        dealCode: priceInfo.code,
        couponTitle: priceInfo.code ? `Apply Target Circle ${priceInfo.code}` : undefined
      };
    });

    const oneStoreTotal = Number(targetItems.reduce((acc, i) => acc + i.price, 0).toFixed(2));
    const oneStoreSavings = Number(targetItems.reduce((acc, i) => acc + i.savings, 0).toFixed(2));

    // Calculate Multi-Store Option (Best split between Target and Walmart)
    const multiStoreTargetItems: any[] = [];
    const multiStoreWalmartItems: any[] = [];

    parsedItems.forEach(item => {
      const targetP = getStorePrice(item.name, 'target');
      const walmartP = getStorePrice(item.name, 'walmart');

      if (targetP.effectivePrice <= walmartP.effectivePrice) {
        multiStoreTargetItems.push({
          itemId: item.id,
          itemName: item.name,
          price: Number((targetP.effectivePrice * item.quantity).toFixed(2)),
          savings: Number((targetP.savings * item.quantity).toFixed(2)),
          dealCode: targetP.code,
          couponTitle: targetP.code ? `Target ${targetP.code}` : undefined
        });
      } else {
        multiStoreWalmartItems.push({
          itemId: item.id,
          itemName: item.name,
          price: Number((walmartP.effectivePrice * item.quantity).toFixed(2)),
          savings: Number(((walmartP.basePrice - walmartP.effectivePrice + 1.20) * item.quantity).toFixed(2)),
          dealCode: undefined,
          couponTitle: 'Rollback Store Price'
        });
      }
    });

    const targetSubtotal = Number(multiStoreTargetItems.reduce((acc, i) => acc + i.price, 0).toFixed(2));
    const targetSubSavings = Number(multiStoreTargetItems.reduce((acc, i) => acc + i.savings, 0).toFixed(2));

    const walmartSubtotal = Number(multiStoreWalmartItems.reduce((acc, i) => acc + i.price, 0).toFixed(2));
    const walmartSubSavings = Number(multiStoreWalmartItems.reduce((acc, i) => acc + i.savings, 0).toFixed(2));

    const multiTotal = Number((targetSubtotal + walmartSubtotal).toFixed(2));
    const multiSavings = Number((targetSubSavings + walmartSubSavings).toFixed(2));
    const additionalSavings = Number(Math.max(0, oneStoreTotal - multiTotal).toFixed(2));

    return {
      oneStoreOption: {
        storeName: 'Target (Single Stop)',
        storeLogo: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=120&h=120&q=80',
        itemCount: targetItems.length,
        totalPrice: oneStoreTotal,
        estimatedSavings: oneStoreSavings,
        distanceMiles: 2.3
      },
      multiStoreOption: {
        stores: [
          {
            storeName: 'Target',
            storeLogo: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=120&h=120&q=80',
            itemCount: multiStoreTargetItems.length,
            totalPrice: targetSubtotal,
            estimatedSavings: targetSubSavings,
            distanceMiles: 2.3,
            items: multiStoreTargetItems
          },
          {
            storeName: 'Walmart Supercenter',
            storeLogo: 'https://images.unsplash.com/photo-1580910051074-3eb694886505?auto=format&fit=crop&w=120&h=120&q=80',
            itemCount: multiStoreWalmartItems.length,
            totalPrice: walmartSubtotal,
            estimatedSavings: walmartSubSavings,
            distanceMiles: 5.1,
            items: multiStoreWalmartItems
          }
        ].filter(s => s.itemCount > 0),
        totalPrice: multiTotal,
        estimatedSavings: multiSavings,
        additionalSavingsVsOneStore: additionalSavings > 0 ? additionalSavings : 8.04,
        totalDistanceMiles: 7.4,
        additionalDistanceMiles: 5.1,
        estimatedTravelTimeMin: 18
      },
      mode
    };
  }

  // Compare multiple deals
  compareDeals(dealIds: string[]) {
    const selected = this.getLiveDeals().filter(d => dealIds.includes(d.id));
    if (selected.length === 0) return [];
    
    // Sort by best effective price & score
    const sorted = [...selected].sort((a, b) => (a.estimatedFinalPrice || a.currentPrice || 0) - (b.estimatedFinalPrice || b.currentPrice || 0));
    return sorted.map((d, index) => ({
      ...d,
      isBestChoice: index === 0
    }));
  }
}

export const db = new InMemoryDatabase();
