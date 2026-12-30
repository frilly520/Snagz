import { Deal, Store } from "../types";
import { krazyCouponLadyDeals } from "../../server/couponingSeedData";
import { sanitizeDeals, sanitizeStore } from "../utils/dealHonesty";

// Raw static catalog. NEVER serve this directly: most records are expired
// seed deals with fabricated scores/timestamps. getFallbackDeals() applies
// the shared dead-deal TTL/expiry rule + sanitizer on every call, so
// expired/dateless-stale fallback deals cannot serve as live and net-zero
// deals are never labeled FREE.
const FALLBACK_DEALS_RAW: Deal[] = [
  ...krazyCouponLadyDeals,
  {
    "id": "deal-wireless-headphones-best-deal",
    "title": "Sony WH-1000XM5 Wireless Noise-Canceling Headphones",
    "description": "Top-rated active noise canceling headphones with 30-hour battery life and multipoint Bluetooth connection. Stack manufacturer instant markdown with coupon code and 4.5% cashback.",
    "storeId": "store-bestbuy",
    "storeName": "Best Buy",
    "storeLogo": "https://images.unsplash.com/photo-1550009158-9ebf69173e03?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "bestbuy.com",
    "code": "SONIC20",
    "dealType": "coupon_code",
    "discountDisplay": "$48 OFF (Stack)",
    "category": "Electronics & Computers",
    "subcategory": "Audio & Headphones",
    "targetUrl": "https://www.bestbuy.com/site/sony-headphones",
    "directMerchantUrl": "https://www.bestbuy.com/site/sony-headphones",
    "isAffiliateLink": true,
    "affiliateDisclosureText": "SNAGZ independent ranking. Affiliate commission has 0% influence on deal score or ranking.",
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Available nationwide online and at all US Best Buy retail stores",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 199,
    "currentPrice": 179,
    "estimatedFinalPrice": 151,
    "estimatedSavingsDollar": 48,
    "estimatedSavingsPercent": 24.1,
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "scoreFactors": {
      "discountDepth": 93,
      "reliability": 99,
      "priceHistoryAdvantage": 96,
      "stackPotential": 90,
      "communityTrust": 95
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-08-30T18:52:00Z",
      "lastSuccessful": "2026-08-30T18:52:00Z",
      "method": "automated_checkout_probe",
      "source": "Official Best Buy Merchant Feed",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 2,
      "lastUserConfirmedAgo": "12 minutes ago",
      "verificationAgeHours": 0.2,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-09-03T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 95,
      "label": "Expires in 4 days",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 4
    },
    "stacking": {
      "isStackable": true,
      "originalPrice": 199,
      "currentSalePrice": 179,
      "actualCheckoutPrice": 159,
      "estimatedEffectivePrice": 151,
      "totalSaved": 48,
      "totalSavedPercentage": 24.1,
      "components": [
        {
          "title": "Store Sale Markdown",
          "type": "sale",
          "discountAmount": 20,
          "permitted": true,
          "confidence": 100
        },
        {
          "title": "Promo Code SONIC20",
          "type": "store_coupon",
          "code": "SONIC20",
          "discountAmount": 20,
          "permitted": true,
          "confidence": 98
        },
        {
          "title": "Cashback Rebate",
          "type": "cashback",
          "discountAmount": 8,
          "description": "4.5% Cashback via SNAGZ Rewards",
          "permitted": true,
          "confidence": 95
        },
        {
          "title": "Free 2-Day Shipping",
          "type": "free_shipping",
          "discountAmount": 0,
          "description": "Orders over $35 ship free",
          "permitted": true,
          "confidence": 100
        }
      ]
    },
    "priceAnalysis": {
      "currentPrice": 179,
      "originalPrice": 199,
      "lowestObserved": 151,
      "highestObserved": 199,
      "typicalHistoricalPrice": 189,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Rare",
      "verdict": "ALL_TIME_LOW",
      "verdictReason": "$151 effective price is the lowest recorded price in the last 12 months.",
      "lowestIn12MonthsClaim": "Lowest recorded price in the last 12 months across all tracked US retailers.",
      "history": [
        {
          "date": "2026-03-15",
          "price": 199,
          "retailer": "Best Buy"
        },
        {
          "date": "2026-05-20",
          "price": 189,
          "retailer": "Best Buy"
        },
        {
          "date": "2026-07-04",
          "price": 179,
          "retailer": "Best Buy",
          "event": "4th of July Sale"
        },
        {
          "date": "2026-08-30",
          "price": 151,
          "retailer": "Best Buy",
          "event": "Current Stack"
        }
      ]
    },
    "bestDealEvaluation": {
      "isRankOne": true,
      "productTarget": "Wireless Headphones",
      "regularPrice": 199,
      "currentPrice": 179,
      "couponDiscount": 20,
      "cashbackDiscount": 8,
      "shippingCost": 0,
      "estimatedEffectivePrice": 151,
      "estimatedTotalSavings": 48,
      "savingsPercentage": 24.1,
      "whyBestDealExplanation": "Why this deal ranks #1: Best Buy offers a $20 direct markdown from $199 typical price to $179. Applying coupon code SONIC20 cuts another $20 at checkout ($159), and 4.5% cashback ($8) with zero-dollar free shipping yields an unbeatable $151 net effective price—$14 cheaper than Amazon and $24 cheaper than Target.",
      "whyBestDealBullets": [
        "Current price: $179 (Typical price: $199)",
        "Coupon: $20 OFF with verified code SONIC20",
        "Cashback: $8 net rebate tracked",
        "Shipping: FREE 2-Day Delivery",
        "Seed claim — no observation date on file",
        "Expires: September 3, 2026",
        "Lowest recorded price in the last 12 months ($151 vs $169 historical average)"
      ],
      "historicalRecordNote": "Lowest recorded price in the last 12 months",
      "independentDealScore": 94,
      "independentDataConfidence": 98,
      "affiliateCommissionBiased": false,
      "competingOffers": [
        {
          "id": "comp-amazon-sony",
          "retailerName": "Amazon",
          "retailerLogo": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=120&h=120&q=80",
          "regularPrice": 199,
          "currentPrice": 174.99,
          "couponAmount": 10,
          "cashbackAmount": 0,
          "shippingCost": 0,
          "effectivePrice": 164.99,
          "totalSavings": 34.01,
          "dealScore": null,
          "dataConfidence": null,
          "code": "CLIP_COUPON",
          "targetUrl": "https://amazon.com",
          "rank": 2,
          "badge": "Runner Up"
        },
        {
          "id": "comp-target-sony",
          "retailerName": "Target",
          "retailerLogo": "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=120&h=120&q=80",
          "regularPrice": 199,
          "currentPrice": 189.99,
          "couponAmount": 0,
          "cashbackAmount": 15,
          "shippingCost": 0,
          "effectivePrice": 174.99,
          "totalSavings": 24.01,
          "dealScore": null,
          "dataConfidence": null,
          "targetUrl": "https://target.com",
          "rank": 3
        },
        {
          "id": "comp-walmart-sony",
          "retailerName": "Walmart",
          "retailerLogo": "https://images.unsplash.com/photo-1580910051074-3eb694886505?auto=format&fit=crop&w=120&h=120&q=80",
          "regularPrice": 199,
          "currentPrice": 189,
          "couponAmount": 0,
          "cashbackAmount": 0,
          "shippingCost": 5.99,
          "effectivePrice": 194.99,
          "totalSavings": 4.01,
          "dealScore": null,
          "dataConfidence": null,
          "targetUrl": "https://walmart.com",
          "rank": 4
        }
      ]
    },
    "productName": "Sony WH-1000XM5 Wireless Headphones",
    "productImage": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=400&h=300&q=80",
    "barcode": "027242923515",
    "sourcePriority": 1,
    "sourceName": "Official Retailer API (Best Buy Direct)",
    "createdAt": "2026-08-30T10:00:00Z",
    "popularityCount": 0,
    "tags": [
      "headphones",
      "sony",
      "wireless",
      "noise cancelling",
      "bluetooth",
      "audio"
    ],
    "isFeatured": true
  },
  {
    "id": "deal-55-inch-tv-drop",
    "title": "Hisense 55-inch 4K ULED Google Smart TV with Dolby Vision",
    "description": "Major price drop + newly discovered manufacturer promo code. High contrast 144Hz native refresh rate with gaming mode.",
    "storeId": "store-bestbuy",
    "storeName": "Best Buy",
    "storeLogo": "https://images.unsplash.com/photo-1550009158-9ebf69173e03?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "bestbuy.com",
    "code": "TV50SAVE",
    "dealType": "coupon_code",
    "discountDisplay": "$100 Total Savings ($299 Net)",
    "category": "Electronics & Computers",
    "subcategory": "Televisions",
    "targetUrl": "https://www.bestbuy.com/site/tvs",
    "directMerchantUrl": "https://www.bestbuy.com/site/tvs",
    "isAffiliateLink": true,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Available nationwide with free threshold delivery or in-store pickup",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 399,
    "currentPrice": 349,
    "estimatedFinalPrice": 299,
    "estimatedSavingsDollar": 100,
    "estimatedSavingsPercent": 25.1,
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "scoreFactors": {
      "discountDepth": 96,
      "reliability": 97,
      "priceHistoryAdvantage": 99,
      "stackPotential": 92,
      "communityTrust": 95
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-08-30T18:45:00Z",
      "lastSuccessful": "2026-08-30T18:45:00Z",
      "method": "automated_checkout_probe",
      "source": "Best Buy Open Developer API",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "18 minutes ago",
      "verificationAgeHours": 0.3,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-09-02T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 95,
      "label": "Expires in 3 days",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 3
    },
    "stacking": {
      "isStackable": true,
      "originalPrice": 399,
      "currentSalePrice": 349,
      "actualCheckoutPrice": 299,
      "estimatedEffectivePrice": 299,
      "totalSaved": 100,
      "totalSavedPercentage": 25.1,
      "components": [
        {
          "title": "Store Sale Discount",
          "type": "sale",
          "discountAmount": 50,
          "permitted": true,
          "confidence": 100
        },
        {
          "title": "Promo Code TV50SAVE",
          "type": "store_coupon",
          "code": "TV50SAVE",
          "discountAmount": 50,
          "permitted": true,
          "confidence": 97
        },
        {
          "title": "Free Freight Delivery",
          "type": "free_shipping",
          "discountAmount": 0,
          "permitted": true,
          "confidence": 100
        }
      ]
    },
    "priceAnalysis": {
      "currentPrice": 349,
      "originalPrice": 399,
      "lowestObserved": 299,
      "highestObserved": 429,
      "typicalHistoricalPrice": 379,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Rare",
      "verdict": "ALL_TIME_LOW",
      "verdictReason": "Your watched TV dropped to $349 with a $50 coupon to $299. Lowest recorded price in the last 12 months.",
      "lowestIn12MonthsClaim": "Lowest recorded price in the last 12 months ($299 vs $369 historical average).",
      "history": [
        {
          "date": "2025-11-25",
          "price": 349,
          "retailer": "Best Buy",
          "event": "Black Friday 2025"
        },
        {
          "date": "2026-02-10",
          "price": 399,
          "retailer": "Best Buy"
        },
        {
          "date": "2026-06-15",
          "price": 379,
          "retailer": "Best Buy"
        },
        {
          "date": "2026-08-30",
          "price": 299,
          "retailer": "Best Buy",
          "event": "New Coupon Drop"
        }
      ]
    },
    "productName": "Hisense 55-inch 4K ULED Smart TV",
    "productImage": "https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?auto=format&fit=crop&w=400&h=300&q=80",
    "barcode": "888143015944",
    "sourcePriority": 1,
    "sourceName": "Official Retailer API",
    "createdAt": "2026-08-30T11:00:00Z",
    "popularityCount": 0,
    "tags": [
      "tv",
      "55 inch tv",
      "smart tv",
      "4k",
      "hisense",
      "home theater"
    ],
    "isFeatured": true
  },
  {
    "id": "deal-unverified-vintage-audio",
    "title": "Bose SoundLink Revolve+ II Bluetooth 360 Speaker (Outlet Clearance)",
    "description": "Deep outlet clearance markdown with 60% claimed coupon. Note: Verification data is older than 24 hours.",
    "storeId": "store-amazon",
    "storeName": "Amazon",
    "storeLogo": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "amazon.com",
    "code": "BOSE60OFF",
    "dealType": "coupon_code",
    "discountDisplay": "60% OFF Coupon",
    "category": "Electronics & Computers",
    "subcategory": "Audio & Headphones",
    "targetUrl": "https://amazon.com",
    "directMerchantUrl": "https://amazon.com",
    "isAffiliateLink": true,
    "channel": "ONLINE",
    "geoAvailabilityText": "Online only • US delivery addresses",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 229,
    "currentPrice": 199,
    "estimatedFinalPrice": 79.6,
    "estimatedSavingsDollar": 149.4,
    "estimatedSavingsPercent": 65.2,
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "scoreFactors": {
      "discountDepth": 99,
      "reliability": 58,
      "priceHistoryAdvantage": 95,
      "stackPotential": 60,
      "communityTrust": 55
    },
    "verification": {
      "status": "POSSIBLY_EXPIRED",
      "lastChecked": "2026-08-29T09:15:00Z",
      "lastSuccessful": "2026-08-29T09:15:00Z",
      "method": "community_consensus",
      "source": "Syndicated Web Submission",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 9,
      "lastUserConfirmedAgo": "32 hours ago",
      "verificationAgeHours": 32.5,
      "isOutdatedVerification": true,
      "notes": "Verification may be outdated. 9 users recently reported code rejected on select seller listings."
    },
    "expiration": {
      "expirationDate": "2026-08-31T23:59:59Z",
      "expirationSource": "unknown",
      "expirationConfidence": 50,
      "label": "Expires Tomorrow (Unconfirmed)",
      "isExpiringSoon": true,
      "isExpired": false,
      "daysRemaining": 1
    },
    "stacking": {
      "isStackable": false,
      "isUncertainStack": true,
      "warning": "Stacking is unconfirmed on third-party marketplace sellers.",
      "originalPrice": 229,
      "actualCheckoutPrice": 79.6,
      "estimatedEffectivePrice": 79.6,
      "totalSaved": 149.4,
      "totalSavedPercentage": 65.2,
      "components": [
        {
          "title": "Promo Code BOSE60OFF",
          "type": "store_coupon",
          "code": "BOSE60OFF",
          "discountAmount": 149.4,
          "permitted": true,
          "confidence": 61
        }
      ]
    },
    "productName": "Bose SoundLink Revolve+ II",
    "productImage": "https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=400&h=300&q=80",
    "sourcePriority": 4,
    "sourceName": "Community Web Ingestion",
    "createdAt": "2026-08-29T08:00:00Z",
    "popularityCount": 0,
    "tags": [
      "bose",
      "speaker",
      "bluetooth",
      "clearance",
      "audio"
    ],
    "isFeatured": false
  },
  {
    "id": "deal-nike-airmax-90",
    "title": "Nike Air Max 90 Classic Sneakers (Triple White / Obsidian)",
    "description": "Direct from Nike store. 20% sale markdown + stackable 15% Nike Member promo code + 6% cashback.",
    "storeId": "store-nike",
    "storeName": "Nike",
    "storeLogo": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "nike.com",
    "code": "AIR25EXTRA",
    "dealType": "coupon_code",
    "discountDisplay": "35% OFF (Stack)",
    "category": "Footwear & Athletic",
    "subcategory": "Running Shoes",
    "targetUrl": "https://www.nike.com",
    "directMerchantUrl": "https://www.nike.com",
    "isAffiliateLink": true,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Available nationwide online and at all US Nike retail stores",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 130,
    "currentPrice": 104,
    "estimatedFinalPrice": 83,
    "estimatedSavingsDollar": 47,
    "estimatedSavingsPercent": 36.2,
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "scoreFactors": {
      "discountDepth": 94,
      "reliability": 98,
      "priceHistoryAdvantage": 96,
      "stackPotential": 96,
      "communityTrust": 95
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-08-30T18:30:00Z",
      "lastSuccessful": "2026-08-30T18:30:00Z",
      "method": "automated_checkout_probe",
      "source": "Nike Direct Merchant API",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "8 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-09-04T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 95,
      "label": "Expires in 5 days",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 5
    },
    "stacking": {
      "isStackable": true,
      "originalPrice": 130,
      "currentSalePrice": 104,
      "actualCheckoutPrice": 88.4,
      "estimatedEffectivePrice": 83,
      "totalSaved": 47,
      "totalSavedPercentage": 36.2,
      "components": [
        {
          "title": "Store Sale 20%",
          "type": "sale",
          "discountAmount": 26,
          "permitted": true,
          "confidence": 100
        },
        {
          "title": "Member Promo Code AIR25EXTRA",
          "type": "store_coupon",
          "code": "AIR25EXTRA",
          "discountAmount": 15.6,
          "permitted": true,
          "confidence": 98
        },
        {
          "title": "TopCashback 6% Rebate",
          "type": "cashback",
          "discountAmount": 5.4,
          "description": "6% Cashback rebate credited post-purchase",
          "permitted": true,
          "confidence": 95
        },
        {
          "title": "Free Member Shipping",
          "type": "free_shipping",
          "discountAmount": 0,
          "permitted": true,
          "confidence": 100
        }
      ]
    },
    "priceAnalysis": {
      "currentPrice": 104,
      "originalPrice": 130,
      "lowestObserved": 83,
      "highestObserved": 130,
      "typicalHistoricalPrice": 120,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Rare",
      "verdict": "ALL_TIME_LOW",
      "verdictReason": "$83 net effective price beats historical sale average of $105.",
      "lowestIn12MonthsClaim": "Lowest recorded price in the last 12 months.",
      "history": [
        {
          "date": "2026-01-10",
          "price": 130,
          "retailer": "Nike"
        },
        {
          "date": "2026-04-18",
          "price": 115,
          "retailer": "Nike"
        },
        {
          "date": "2026-08-30",
          "price": 83,
          "retailer": "Nike",
          "event": "Stack Event"
        }
      ]
    },
    "productName": "Nike Air Max 90 Sneakers",
    "productImage": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=400&h=300&q=80",
    "barcode": "009120349281",
    "sourcePriority": 1,
    "sourceName": "Official Retailer API",
    "createdAt": "2026-08-30T09:00:00Z",
    "popularityCount": 0,
    "tags": [
      "shoes",
      "nike",
      "running",
      "air max",
      "sneakers",
      "footwear"
    ],
    "isFeatured": true
  },
  {
    "id": "deal-carrier-free-iphone",
    "title": "Get Apple iPhone 16 Pro \"On Us\" with Trade-in & Unlimited Plan",
    "description": "Promotional carrier offer advertising a \"$0 Free iPhone\". Our Deal Intelligence engine analyzes the mandatory contract requirements below.",
    "storeId": "store-apple",
    "storeName": "Apple / Verizon Direct",
    "storeLogo": "https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "apple.com",
    "dealType": "sale",
    "discountDisplay": "Advertised as \"$0 Free\"",
    "category": "Electronics & Computers",
    "subcategory": "Smartphones",
    "targetUrl": "https://apple.com",
    "directMerchantUrl": "https://apple.com",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Available nationwide with credit approval and qualifying wireless line",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "freeRequirementNote": "Requires 24-month unlimited wireless contract + line activation fee. Minimum total commitment: $2,160.",
    "whyNotFree": {
      "isActuallyFree": false,
      "classification": "NOT_FREE",
      "headline": "NOT ACTUALLY FREE — Requires $2,160 Minimum Service Commitment",
      "requirements": [
        "Requires 24-month binding postpaid unlimited wireless contract ($85/mo)",
        "Mandatory one-time device activation fee ($35.00)",
        "Eligible high-tier smartphone trade-in required (valued at $300+)",
        "Monthly device bill credits will forfeit if line is cancelled or downgraded early",
        "State and local sales tax on full retail value ($999) due at checkout (~$85)"
      ],
      "minimumCommitmentDollar": 2160,
      "contractTermMonths": 24,
      "monthlyPaymentRequired": 85,
      "creditCardRequired": true,
      "autoRenews": true,
      "shippingCost": 0,
      "taxesOrFeesEstimated": 120,
      "explanation": "While the phone itself receives monthly bill credits offsetting the $999 retail price, the mandatory 24-month unlimited plan at $85/month, $35 activation fee, and sales tax require a minimum financial commitment of $2,160. This does not meet SNAGZ criteria for a $0 Free Offer."
    },
    "originalPrice": 999,
    "currentPrice": 999,
    "estimatedFinalPrice": 0,
    "estimatedSavingsDollar": 999,
    "estimatedSavingsPercent": 100,
    "dealScore": null,
    "dealScoreLabel": "Good Value",
    "dataConfidence": null,
    "scoreFactors": {
      "discountDepth": 80,
      "reliability": 99,
      "priceHistoryAdvantage": 60,
      "stackPotential": 40,
      "communityTrust": 65
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-08-30T17:00:00Z",
      "lastSuccessful": "2026-08-30T17:00:00Z",
      "method": "official_api_feed",
      "source": "Carrier Direct Promotional Terms",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 4,
      "lastUserConfirmedAgo": "2 hours ago",
      "verificationAgeHours": 2,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-09-30T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 99,
      "label": "Expires in 31 days",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 31
    },
    "productName": "Apple iPhone 16 Pro 128GB",
    "productImage": "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=400&h=300&q=80",
    "sourcePriority": 1,
    "sourceName": "Official Carrier Terms",
    "createdAt": "2026-08-30T08:00:00Z",
    "popularityCount": 0,
    "tags": [
      "iphone",
      "apple",
      "smartphone",
      "free phone",
      "carrier promotion"
    ],
    "isFeatured": false
  },
  {
    "id": "deal-sephora-free-samples",
    "title": "Sephora: Free 8-Piece Luxury Deluxe Fragrance & Skincare Bag",
    "description": "Free sample bag with top designer miniatures (YSL, Dior, Sol de Janeiro) on orders of $45 or more.",
    "storeId": "store-sephora",
    "storeName": "Sephora",
    "storeLogo": "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "sephora.com",
    "code": "LUXEBAG",
    "dealType": "free_offer",
    "discountDisplay": "Free with $45 Order",
    "category": "Beauty & Cosmetics",
    "subcategory": "Samples & Bundles",
    "targetUrl": "https://www.sephora.com",
    "directMerchantUrl": "https://www.sephora.com",
    "isAffiliateLink": true,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Available nationwide online and at US Sephora retail stores",
    "country": "US",
    "currency": "USD",
    "freeClassification": "FREE_WITH_PURCHASE",
    "freeRequirementNote": "Requires minimum $45 merchandise order before taxes.",
    "whyNotFree": {
      "isActuallyFree": false,
      "classification": "FREE_WITH_PURCHASE",
      "headline": "FREE WITH PURCHASE — Requires $45 Minimum Qualifying Merchandise Order",
      "requirements": [
        "Cart subtotal must equal or exceed $45.00 before taxes and shipping",
        "Must enter promo code LUXEBAG in cart",
        "Must be a Sephora Beauty Insider member (free to join)",
        "One free bag per transaction while supplies last"
      ],
      "minimumCommitmentDollar": 45,
      "creditCardRequired": true,
      "autoRenews": false,
      "explanation": "The sample bag containing ~$65 in luxury deluxe miniatures is free, but requires buying at least $45 of regular merchandise."
    },
    "originalPrice": 65,
    "currentPrice": 0,
    "estimatedFinalPrice": 0,
    "estimatedSavingsDollar": 65,
    "estimatedSavingsPercent": 100,
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "scoreFactors": {
      "discountDepth": 95,
      "reliability": 98,
      "priceHistoryAdvantage": 90,
      "stackPotential": 92,
      "communityTrust": 95
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-08-30T18:15:00Z",
      "lastSuccessful": "2026-08-30T18:15:00Z",
      "method": "automated_checkout_probe",
      "source": "Sephora Official Promotions API",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "22 minutes ago",
      "verificationAgeHours": 0.4,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-09-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 95,
      "label": "Expires in 6 days",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "sourcePriority": 1,
    "sourceName": "Official Retailer API",
    "createdAt": "2026-08-30T10:00:00Z",
    "popularityCount": 0,
    "tags": [
      "sephora",
      "free sample",
      "beauty",
      "skincare",
      "perfume",
      "makeup"
    ],
    "isFeatured": false
  },
  {
    "id": "deal-dominos-50-off",
    "title": "Domino’s Pizza: 50% Off All Menu-Priced Pizzas (Carryout or Delivery)",
    "description": "National half-price pizza week! Valid on all crusts, specialty recipes, and custom toppings with coupon code.",
    "storeId": "store-dominos",
    "storeName": "Domino’s Pizza",
    "storeLogo": "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "dominos.com",
    "code": "50OFFPIZZA",
    "dealType": "coupon_code",
    "discountDisplay": "50% OFF Menu Price",
    "category": "Restaurants & Food",
    "subcategory": "Pizza & Fast Food",
    "targetUrl": "https://www.dominos.com",
    "directMerchantUrl": "https://www.dominos.com",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Available nationwide at all participating US Domino’s franchise locations",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 21.99,
    "currentPrice": 10.99,
    "estimatedFinalPrice": 10.99,
    "estimatedSavingsDollar": 11,
    "estimatedSavingsPercent": 50,
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "scoreFactors": {
      "discountDepth": 98,
      "reliability": 99,
      "priceHistoryAdvantage": 96,
      "stackPotential": 90,
      "communityTrust": 99
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-08-30T18:40:00Z",
      "lastSuccessful": "2026-08-30T18:40:00Z",
      "method": "automated_checkout_probe",
      "source": "Domino’s National Menu API",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 2,
      "lastUserConfirmedAgo": "6 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-08-31T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 100,
      "label": "Expires Tomorrow",
      "isExpiringSoon": true,
      "isExpired": false,
      "daysRemaining": 1
    },
    "productName": "Domino’s Large Specialty Pizza",
    "sourcePriority": 1,
    "sourceName": "Official Brand Promo Feed",
    "createdAt": "2026-08-30T07:00:00Z",
    "popularityCount": 0,
    "tags": [
      "pizza",
      "dominos",
      "food",
      "restaurant",
      "50 off",
      "dinner"
    ],
    "isFeatured": true
  },
  {
    "id": "deal-iowa-local-grocery",
    "title": "Midwest Regional Market: Buy 1 Get 1 Free Premium USDA Choice Beef",
    "description": "Weekly local circular grocery special. Available for local shoppers at participating Midwest and Iowa locations.",
    "storeId": "store-target",
    "storeName": "Hy-Vee / Regional Supermarket",
    "storeLogo": "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "target.com",
    "dealType": "bogo",
    "discountDisplay": "BOGO FREE (In-Store)",
    "category": "Restaurants & Food",
    "subcategory": "Groceries",
    "targetUrl": "https://target.com",
    "directMerchantUrl": "https://target.com",
    "isAffiliateLink": false,
    "channel": "IN_STORE",
    "geoAvailabilityText": "Available at participating Iowa, Illinois, and Minnesota regional locations only",
    "isLocalOnly": true,
    "state": "IA",
    "city": "Des Moines",
    "zipCode": "50309",
    "country": "US",
    "currency": "USD",
    "freeClassification": "FREE_WITH_PURCHASE",
    "freeRequirementNote": "In-store only with digital FuelSaver/RedCard card scan.",
    "originalPrice": 28,
    "currentPrice": 14,
    "estimatedFinalPrice": 14,
    "estimatedSavingsDollar": 14,
    "estimatedSavingsPercent": 50,
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "scoreFactors": {
      "discountDepth": 92,
      "reliability": 94,
      "priceHistoryAdvantage": 90,
      "stackPotential": 85,
      "communityTrust": 90
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-08-30T16:00:00Z",
      "lastSuccessful": "2026-08-30T16:00:00Z",
      "method": "official_api_feed",
      "source": "Regional Weekly Circular API",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "45 minutes ago",
      "verificationAgeHours": 2.5,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-09-02T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 95,
      "label": "Expires in 3 days",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 3
    },
    "sourcePriority": 2,
    "sourceName": "Regional Store Weekly Ad",
    "createdAt": "2026-08-30T06:30:00Z",
    "popularityCount": 0,
    "tags": [
      "groceries",
      "bogo",
      "meat",
      "local deals",
      "iowa",
      "in-store"
    ],
    "isFeatured": false
  },
  {
    "id": "deal-macbook-air-m3",
    "title": "Apple MacBook Air 13-inch M3 Chip (16GB Unified Memory, 256GB SSD)",
    "description": "All-time low price on the M3 MacBook Air. High-performance liquid retina display with MagSafe 3 charging.",
    "storeId": "store-bestbuy",
    "storeName": "Best Buy",
    "storeLogo": "https://images.unsplash.com/photo-1550009158-9ebf69173e03?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "bestbuy.com",
    "code": "MAC100",
    "dealType": "coupon_code",
    "discountDisplay": "$200 OFF + Code",
    "category": "Electronics & Computers",
    "subcategory": "Laptops & Computers",
    "targetUrl": "https://www.bestbuy.com",
    "directMerchantUrl": "https://www.bestbuy.com",
    "isAffiliateLink": true,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Available nationwide online and at Best Buy stores with free next-day delivery",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 1099,
    "currentPrice": 899,
    "estimatedFinalPrice": 799,
    "estimatedSavingsDollar": 300,
    "estimatedSavingsPercent": 27.3,
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "scoreFactors": {
      "discountDepth": 98,
      "reliability": 99,
      "priceHistoryAdvantage": 99,
      "stackPotential": 94,
      "communityTrust": 99
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-08-30T18:50:00Z",
      "lastSuccessful": "2026-08-30T18:50:00Z",
      "method": "automated_checkout_probe",
      "source": "Official Best Buy Developer Feed",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "9 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-09-03T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 98,
      "label": "Expires in 4 days",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 4
    },
    "stacking": {
      "isStackable": true,
      "originalPrice": 1099,
      "currentSalePrice": 899,
      "actualCheckoutPrice": 799,
      "estimatedEffectivePrice": 799,
      "totalSaved": 300,
      "totalSavedPercentage": 27.3,
      "components": [
        {
          "title": "Store Sale Markdown",
          "type": "sale",
          "discountAmount": 200,
          "permitted": true,
          "confidence": 100
        },
        {
          "title": "Exclusive Promo Code MAC100",
          "type": "store_coupon",
          "code": "MAC100",
          "discountAmount": 100,
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "Free Express Shipping",
          "type": "free_shipping",
          "discountAmount": 0,
          "permitted": true,
          "confidence": 100
        }
      ]
    },
    "priceAnalysis": {
      "currentPrice": 899,
      "originalPrice": 1099,
      "lowestObserved": 799,
      "highestObserved": 1099,
      "typicalHistoricalPrice": 999,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Rare",
      "verdict": "ALL_TIME_LOW",
      "verdictReason": "$799 after coupon is the all-time lowest recorded price for the M3 16GB MacBook Air.",
      "lowestIn12MonthsClaim": "Lowest recorded price in the last 12 months across all authorized Apple distributors.",
      "history": [
        {
          "date": "2026-03-01",
          "price": 1099,
          "retailer": "Apple"
        },
        {
          "date": "2026-06-15",
          "price": 999,
          "retailer": "Best Buy"
        },
        {
          "date": "2026-08-30",
          "price": 799,
          "retailer": "Best Buy",
          "event": "Coupon Stack"
        }
      ]
    },
    "productName": "Apple MacBook Air 13-inch M3 (16GB RAM)",
    "productImage": "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=400&h=300&q=80",
    "barcode": "195949120481",
    "sourcePriority": 1,
    "sourceName": "Official Retailer API",
    "createdAt": "2026-08-30T08:30:00Z",
    "popularityCount": 0,
    "tags": [
      "macbook",
      "apple",
      "laptop",
      "macbook air",
      "m3",
      "computer"
    ],
    "isFeatured": true
  },
  {
    "id": "deal-cvs-covergirl-moneymaker",
    "title": "CoverGirl Eye Cosmetics (2-Pack): $1.02 MONEY MAKER (Pay $6.98, Earn $6 ExtraBucks + $2 Ibotta)",
    "description": "Buy 2 CoverGirl eyeliner pencils at $5.49 each ($10.98 total). Clip the $3/2 digital manufacturer coupon and $1 store CRT coupon to pay $6.98 at register. You receive $6.00 ExtraBucks back and earn $2.00 on Ibotta ($1/ea), producing an effective $1.02 MONEY MAKER!",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "EXTRABUCKS",
    "discountDisplay": "$1.02 MONEY MAKER!",
    "category": "Beauty",
    "subcategory": "Cosmetics",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/beauty/makeup",
    "directMerchantUrl": "https://www.cvs.com/shop/beauty/makeup",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "$0_FREE",
    "freeRequirementNote": "Rewards ($6.00) + Rebates ($2.00) exceed total out-of-pocket cost by $1.02!",
    "originalPrice": 10.98,
    "currentPrice": 10.98,
    "outOfPocketPrice": 6.98,
    "estimatedFinalPrice": 0,
    "estimatedSavingsDollar": 10.98,
    "estimatedSavingsPercent": 100,
    "isMoneyMaker": true,
    "moneyMakerAmount": 1.02,
    "savingsRecipe": {
      "whatToBuy": "2x CoverGirl Perfect Blend Eyeliner Pencils",
      "quantityRequired": 2,
      "regularUnitPrice": 5.49,
      "regularTotalPrice": 10.98,
      "saleUnitPrice": 5.49,
      "saleTotalPrice": 10.98,
      "salePromotionType": "STANDARD",
      "coupons": [
        {
          "title": "$3.00 off 2 CoverGirl Eye Products Digital Manufacturer Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 3,
          "clipRequired": true,
          "source": "CVS App Send to Card",
          "restrictions": "Limit 1 coupon per purchase of 2 items"
        },
        {
          "title": "$1.00 off CoverGirl CVS App Instant Coupon",
          "type": "STORE_CRT",
          "discountAmount": 1,
          "clipRequired": true,
          "source": "CVS ExtraCare Coupon Center",
          "restrictions": "CVS Store Coupon"
        }
      ],
      "totalCouponsDiscount": 4,
      "outOfPocketToday": 6.98,
      "rewardsEarned": [
        {
          "name": "$6.00 CVS ExtraBucks Rewards (Buy 2 Get $6)",
          "type": "EXTRABUCKS",
          "amount": 6,
          "timing": "EARNED_FOR_NEXT_TRANSACTION",
          "expirationDays": 14,
          "rollingAllowed": true
        }
      ],
      "totalRewardsEarned": 6,
      "cashbackRebates": [
        {
          "provider": "Ibotta",
          "amount": 2,
          "type": "RECEIPT_SCAN",
          "submissionRequirement": "$1.00 back on each CoverGirl Eye item (limit 2 claims)",
          "verificationStatus": "ACTIVE"
        }
      ],
      "totalCashbackRebates": 2,
      "effectiveNetCost": -1.02,
      "effectiveNetPerUnit": -0.51,
      "isMoneyMaker": true,
      "moneyMakerAmount": 1.02,
      "transactionScenario": {
        "thresholdType": "QUANTITY",
        "thresholdAmount": 2,
        "currentProgress": 2,
        "optimalQuantity": 2,
        "savingsExplanation": "Buy exactly 2 qualifying items to receive maximum reward."
      },
      "rollingRewardScenario": {
        "transaction1": {
          "title": "Transaction 1: 2x CoverGirl Perfect Blend Eyeliner Pencils",
          "items": "2x qualifying items",
          "retailPrice": 10.98,
          "couponsApplied": 4,
          "payToday": 6.98,
          "earnRewards": 6,
          "rewardName": "$6.00 CVS ExtraBucks",
          "instructions": "Pay $6.98 at the register. Your receipt will print $6.00 in ExtraBucks immediately."
        },
        "transaction2": {
          "title": "Transaction 2: Roll into Next Item (e.g. Shampoo or Groceries)",
          "items": "Second transaction items (valued at $7.00+)",
          "retailPrice": 8,
          "rollRewardUsed": 6,
          "additionalCoupons": 1,
          "finalPayToday": 1,
          "netEffectiveBoth": 1.98,
          "instructions": "Scan the $6.00 ExtraBucks earned from Transaction 1 to pay for Transaction 2, reducing your out-of-pocket to near $0!"
        }
      }
    },
    "stacking": {
      "isStackable": true,
      "originalPrice": 10.98,
      "currentSalePrice": 10.98,
      "actualCheckoutPrice": 6.98,
      "estimatedEffectivePrice": 0,
      "totalSaved": 10.98,
      "totalSavedPercentage": 100,
      "components": [
        {
          "title": "$3.00 off 2 CoverGirl Eye Products Digital Manufacturer Coupon",
          "type": "mfr_coupon",
          "discountAmount": 3,
          "description": "CVS App Send to Card • Limit 1 coupon per purchase of 2 items",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$1.00 off CoverGirl CVS App Instant Coupon",
          "type": "store_coupon",
          "discountAmount": 1,
          "description": "CVS ExtraCare Coupon Center • CVS Store Coupon",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$6.00 CVS ExtraBucks Rewards (Buy 2 Get $6)",
          "type": "rebate",
          "discountAmount": 6,
          "description": "Store reward earned (EARNED FOR NEXT TRANSACTION)",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "Ibotta Rebate",
          "type": "cashback",
          "discountAmount": 2,
          "description": "$1.00 back on each CoverGirl Eye item (limit 2 claims)",
          "permitted": true,
          "confidence": 95
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Beauty Circular (Page 4)",
      "startDate": "2026-08-30",
      "endDate": "2026-09-05",
      "pageNumber": 4,
      "featuredCategory": "CoverGirl Cosmetics Event: Buy 2 Get $6 ExtraBucks",
      "inStoreOnly": false
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Beauty Circular (Page 4)",
      "startDate": "2026-08-30",
      "endDate": "2026-09-05",
      "pageNumber": 4,
      "featuredCategory": "CoverGirl Cosmetics Event: Buy 2 Get $6 ExtraBucks",
      "inStoreOnly": false
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-09-13T03:12:38.308Z",
      "lastSuccessful": "2026-09-13T03:12:38.308Z",
      "method": "official_api_feed",
      "source": "Official CVS ExtraCare & Circular Feed",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-09-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 99,
      "label": "Weekly Ad (Ends Saturday)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 10.98,
      "originalPrice": 10.98,
      "lowestObserved": 0,
      "highestObserved": 10.98,
      "typicalHistoricalPrice": 9.88,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "ALL_TIME_LOW",
      "verdictReason": "Legitimate stacked deal: regular retail $10.98 dropped to $6.98 at register, then receiving $6.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 10.98,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-08-30",
          "price": 0,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "Clip the digital coupons: $3.00 off 2 CoverGirl Eye Products Digital Manufacturer Coupon, $1.00 off CoverGirl CVS App Instant Coupon.",
      "Add 2x qualifying item(s) to your cart.",
      "Pay $6.98 at the register or online checkout.",
      "Your receipt will print $6.00 in ExtraBucks immediately.",
      "Submit your receipt in the rebate app to claim $2.00 cashback."
    ],
    "createdAt": "2026-09-13T03:12:38.308Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "moneymaker",
      "covergirl",
      "makeup",
      "beauty",
      "extrabucks",
      "ibotta",
      "digital coupon"
    ],
    "isFeatured": true
  },
  {
    "id": "deal-cvs-colgate-optic-white-stack",
    "title": "Colgate Optic White / Total Toothpaste (2-Pack): $1.00 total ($0.50 each) after $2 Coupon & $5 ExtraBucks",
    "description": "Sale 2 for $8.00 (regular $9.98). Clip the $2.00 off 2 digital manufacturer coupon in your CVS app (expires Dec 13, 2026) to pay $6.00 at register. You earn $5.00 ExtraBucks on your receipt (limit 1) — net $1.00 total, $0.50 per tube. NOT a moneymaker.",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "EXTRABUCKS",
    "discountDisplay": "$1.00 total ($0.50 each)",
    "category": "Health & Pharmacy",
    "subcategory": "Oral Care",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/personal-care/oral-care",
    "directMerchantUrl": "https://www.cvs.com/shop/personal-care/oral-care",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 9.98,
    "currentPrice": 8,
    "outOfPocketPrice": 6,
    "estimatedFinalPrice": 1,
    "estimatedSavingsDollar": 8.98,
    "estimatedSavingsPercent": 90,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "2x Colgate Optic White Stain Fighter (3.8-4.2 oz), Max (6.3 oz), Total (3.3 oz) or 2in1 (4.6 oz)",
      "quantityRequired": 2,
      "regularUnitPrice": 4.99,
      "regularTotalPrice": 9.98,
      "saleUnitPrice": 4,
      "saleTotalPrice": 8,
      "salePromotionType": "SALE_PRICE",
      "coupons": [
        {
          "title": "$2.00 off 2 Colgate Toothpastes Digital Manufacturer Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 2,
          "clipRequired": true,
          "source": "CVS App Send to Card",
          "restrictions": "Limit 1 coupon per 2 items; expires Dec 13, 2026"
        }
      ],
      "totalCouponsDiscount": 2,
      "outOfPocketToday": 6,
      "rewardsEarned": [
        {
          "name": "$5.00 CVS ExtraBucks Rewards (Buy 2 Get $5)",
          "type": "EXTRABUCKS",
          "amount": 5,
          "timing": "EARNED_FOR_NEXT_TRANSACTION",
          "expirationDays": 14,
          "rollingAllowed": true
        }
      ],
      "totalRewardsEarned": 5,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 1,
      "effectiveNetPerUnit": 0.5,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0,
      "transactionScenario": {
        "thresholdType": "QUANTITY",
        "thresholdAmount": 2,
        "currentProgress": 2,
        "optimalQuantity": 2,
        "savingsExplanation": "Buy exactly 2 qualifying items to receive maximum reward."
      },
      "rollingRewardScenario": {
        "transaction1": {
          "title": "Transaction 1: 2x Colgate Optic White / Total Toothpastes",
          "items": "2x qualifying items",
          "retailPrice": 8,
          "couponsApplied": 2,
          "payToday": 6,
          "earnRewards": 5,
          "rewardName": "$5.00 CVS ExtraBucks",
          "instructions": "Pay $6.00 at the register. Your receipt will print $5.00 in ExtraBucks immediately."
        },
        "transaction2": {
          "title": "Transaction 2: Roll into Next Item (e.g. Shampoo or Groceries)",
          "items": "Second transaction items (valued at $6.00+)",
          "retailPrice": 7,
          "rollRewardUsed": 5,
          "additionalCoupons": 1,
          "finalPayToday": 1,
          "netEffectiveBoth": 2,
          "instructions": "Scan the $5.00 ExtraBucks earned from Transaction 1 to pay for Transaction 2, reducing your out-of-pocket to near $0!"
        }
      }
    },
    "stacking": {
      "isStackable": true,
      "originalPrice": 9.98,
      "currentSalePrice": 8,
      "actualCheckoutPrice": 6,
      "estimatedEffectivePrice": 1,
      "totalSaved": 8.98,
      "totalSavedPercentage": 90,
      "components": [
        {
          "title": "Store Sale Markdown",
          "type": "sale",
          "discountAmount": 1.98,
          "permitted": true,
          "confidence": 100
        },
        {
          "title": "$2.00 off 2 Colgate Toothpastes Digital Manufacturer Coupon",
          "type": "mfr_coupon",
          "discountAmount": 2,
          "description": "CVS App Send to Card • Limit 1 coupon per 2 items; expires Dec 13, 2026",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$5.00 CVS ExtraBucks Rewards (Buy 2 Get $5)",
          "type": "rebate",
          "discountAmount": 5,
          "description": "Store reward earned (EARNED FOR NEXT TRANSACTION)",
          "permitted": true,
          "confidence": 99
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "pageNumber": 1,
      "featuredCategory": "Oral Care Extravaganza",
      "inStoreOnly": false,
      "unitPriceComparison": "$0.50 each vs $4.99 regular price"
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "pageNumber": 1,
      "featuredCategory": "Oral Care Extravaganza",
      "inStoreOnly": false,
      "unitPriceComparison": "$0.50 each vs $4.99 regular price"
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-11-29T00:00:00Z",
      "lastSuccessful": "2026-11-29T00:00:00Z",
      "method": "official_api_feed",
      "source": "Southern Savers / Hip2Save — CVS ad Nov 29–Dec 5, 2026",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-12-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 99,
      "label": "Weekly Ad (Ends Dec 5, 2026)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 8,
      "originalPrice": 9.98,
      "lowestObserved": 1,
      "highestObserved": 9.98,
      "typicalHistoricalPrice": 8.98,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "EXCELLENT_DEAL",
      "verdictReason": "Legitimate stacked deal: regular retail $9.98 dropped to $6.00 at register, then receiving $5.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 9.98,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-11-29",
          "price": 1,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "Clip the digital coupons: $2.00 off 2 Colgate Toothpastes Digital Manufacturer Coupon.",
      "Add 2x qualifying item(s) to your cart.",
      "Pay $6.00 at the register or online checkout.",
      "Your receipt will print $5.00 in ExtraBucks immediately."
    ],
    "createdAt": "2026-11-29T00:00:00Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "colgate",
      "toothpaste",
      "extrabucks",
      "oral care",
    ],
    "isFeatured": true
  },
  {
    "id": "deal-cvs-loreal-elvive-free",
    "title": "L’Oreal Elvive Hair Care: 2 Bottles 100% FREE (Pay $4.00, Earn $4.00 ExtraBucks)",
    "description": "On sale 2 for $9.00 (Reg $5.79 ea). Stack the $3/2 digital manufacturer coupon with the $2 off $8 CVS hair care store coupon. You pay $4.00 at checkout and earn $4.00 in ExtraBucks back, making both bottles 100% FREE!",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "EXTRABUCKS",
    "discountDisplay": "$0.00 100% FREE after Stacking",
    "category": "Beauty",
    "subcategory": "Hair Care",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/beauty/hair-care",
    "directMerchantUrl": "https://www.cvs.com/shop/beauty/hair-care",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "$0_FREE",
    "originalPrice": 11.58,
    "currentPrice": 9,
    "outOfPocketPrice": 4,
    "estimatedFinalPrice": 0,
    "estimatedSavingsDollar": 11.58,
    "estimatedSavingsPercent": 100,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "2x L’Oreal Elvive Shampoo or Conditioner (12.6 oz)",
      "quantityRequired": 2,
      "regularUnitPrice": 5.79,
      "regularTotalPrice": 11.58,
      "saleUnitPrice": 4.5,
      "saleTotalPrice": 9,
      "salePromotionType": "SALE_PRICE",
      "coupons": [
        {
          "title": "$3.00 off 2 L’Oreal Elvive Digital Manufacturer Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 3,
          "clipRequired": true,
          "source": "CVS App Send to Card"
        },
        {
          "title": "$2.00 off $8.00 Hair Care CVS Store CRT Coupon",
          "type": "STORE_CRT",
          "discountAmount": 2,
          "clipRequired": true,
          "source": "CVS ExtraCare Coupon Center / App Clip",
          "restrictions": "CVS Store Coupon. Stacks with manufacturer coupons!"
        }
      ],
      "totalCouponsDiscount": 5,
      "outOfPocketToday": 4,
      "rewardsEarned": [
        {
          "name": "$4.00 CVS ExtraBucks Rewards (Buy 2 Get $4)",
          "type": "EXTRABUCKS",
          "amount": 4,
          "timing": "EARNED_FOR_NEXT_TRANSACTION",
          "expirationDays": 14,
          "rollingAllowed": true
        }
      ],
      "totalRewardsEarned": 4,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 0,
      "effectiveNetPerUnit": 0,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0,
      "transactionScenario": {
        "thresholdType": "QUANTITY",
        "thresholdAmount": 2,
        "currentProgress": 2,
        "optimalQuantity": 2,
        "savingsExplanation": "Buy exactly 2 qualifying items to receive maximum reward."
      },
      "rollingRewardScenario": {
        "transaction1": {
          "title": "Transaction 1: 2x L’Oreal Elvive Shampoo or Conditioner (12.6 oz)",
          "items": "2x qualifying items",
          "retailPrice": 9,
          "couponsApplied": 5,
          "payToday": 4,
          "earnRewards": 4,
          "rewardName": "$4.00 CVS ExtraBucks",
          "instructions": "Pay $4.00 at the register. Your receipt will print $4.00 in ExtraBucks immediately."
        },
        "transaction2": {
          "title": "Transaction 2: Roll into Next Item (e.g. Shampoo or Groceries)",
          "items": "Second transaction items (valued at $5.00+)",
          "retailPrice": 6,
          "rollRewardUsed": 4,
          "additionalCoupons": 1,
          "finalPayToday": 1,
          "netEffectiveBoth": 1,
          "instructions": "Scan the $4.00 ExtraBucks earned from Transaction 1 to pay for Transaction 2, reducing your out-of-pocket to near $0!"
        }
      }
    },
    "stacking": {
      "isStackable": true,
      "originalPrice": 11.58,
      "currentSalePrice": 9,
      "actualCheckoutPrice": 4,
      "estimatedEffectivePrice": 0,
      "totalSaved": 11.58,
      "totalSavedPercentage": 100,
      "components": [
        {
          "title": "Store Sale Markdown",
          "type": "sale",
          "discountAmount": 2.58,
          "permitted": true,
          "confidence": 100
        },
        {
          "title": "$3.00 off 2 L’Oreal Elvive Digital Manufacturer Coupon",
          "type": "mfr_coupon",
          "discountAmount": 3,
          "description": "CVS App Send to Card ",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$2.00 off $8.00 Hair Care CVS Store CRT Coupon",
          "type": "store_coupon",
          "discountAmount": 2,
          "description": "CVS ExtraCare Coupon Center / App Clip • CVS Store Coupon. Stacks with manufacturer coupons!",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$4.00 CVS ExtraBucks Rewards (Buy 2 Get $4)",
          "type": "rebate",
          "discountAmount": 4,
          "description": "Store reward earned (EARNED FOR NEXT TRANSACTION)",
          "permitted": true,
          "confidence": 99
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Beauty Circular (Page 2)",
      "startDate": "2026-08-30",
      "endDate": "2026-09-05",
      "pageNumber": 2,
      "featuredCategory": "Hair Care Event: Buy 2 Get $4 ExtraBucks",
      "inStoreOnly": false
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Beauty Circular (Page 2)",
      "startDate": "2026-08-30",
      "endDate": "2026-09-05",
      "pageNumber": 2,
      "featuredCategory": "Hair Care Event: Buy 2 Get $4 ExtraBucks",
      "inStoreOnly": false
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-09-13T03:12:38.308Z",
      "lastSuccessful": "2026-09-13T03:12:38.308Z",
      "method": "official_api_feed",
      "source": "Official CVS ExtraCare & Circular Feed",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-09-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 99,
      "label": "Weekly Ad (Ends Saturday)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 9,
      "originalPrice": 11.58,
      "lowestObserved": 0,
      "highestObserved": 11.58,
      "typicalHistoricalPrice": 10.42,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "ALL_TIME_LOW",
      "verdictReason": "Legitimate stacked deal: regular retail $11.58 dropped to $4.00 at register, then receiving $4.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 11.58,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-08-30",
          "price": 0,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "Clip the digital coupons: $3.00 off 2 L’Oreal Elvive Digital Manufacturer Coupon, $2.00 off $8.00 Hair Care CVS Store CRT Coupon.",
      "Add 2x qualifying item(s) to your cart.",
      "Pay $4.00 at the register or online checkout.",
      "Your receipt will print $4.00 in ExtraBucks immediately."
    ],
    "createdAt": "2026-09-13T03:12:38.308Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "loreal",
      "shampoo",
      "hair care",
      "extrabucks",
      "store coupon",
      "free"
    ],
    "isFeatured": true
  },
  {
    "id": "deal-cvs-garnier-fructis-stack",
    "title": "Garnier Fructis Shampoo & Conditioner: $1.50 Each (Pay $5.00 for 2, Earn $2 ExtraBucks)",
    "description": "On sale 2 for $8.00 (Reg $4.99 ea). Clip the $3/2 digital manufacturer coupon in your CVS app to pay $5.00 at the register. Earn $2.00 ExtraBucks back, making your effective net cost $3.00 for both bottles ($1.50 each)!",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "EXTRABUCKS",
    "discountDisplay": "$3.00 for 2 ($1.50 ea)",
    "category": "Beauty",
    "subcategory": "Hair Care",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/beauty/hair-care",
    "directMerchantUrl": "https://www.cvs.com/shop/beauty/hair-care",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 9.98,
    "currentPrice": 8,
    "outOfPocketPrice": 5,
    "estimatedFinalPrice": 3,
    "estimatedSavingsDollar": 6.98,
    "estimatedSavingsPercent": 69.9,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "2x Garnier Fructis Shampoo or Conditioner (12-12.5 oz)",
      "quantityRequired": 2,
      "regularUnitPrice": 4.99,
      "regularTotalPrice": 9.98,
      "saleUnitPrice": 4,
      "saleTotalPrice": 8,
      "salePromotionType": "SALE_PRICE",
      "coupons": [
        {
          "title": "$3.00 off 2 Garnier Fructis Digital Manufacturer Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 3,
          "clipRequired": true,
          "source": "CVS App Send to Card"
        }
      ],
      "totalCouponsDiscount": 3,
      "outOfPocketToday": 5,
      "rewardsEarned": [
        {
          "name": "$2.00 CVS ExtraBucks Rewards (Buy 2 Get $2)",
          "type": "EXTRABUCKS",
          "amount": 2,
          "timing": "EARNED_FOR_NEXT_TRANSACTION",
          "expirationDays": 14,
          "rollingAllowed": true
        }
      ],
      "totalRewardsEarned": 2,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 3,
      "effectiveNetPerUnit": 1.5,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0
    },
    "stacking": {
      "isStackable": true,
      "originalPrice": 9.98,
      "currentSalePrice": 8,
      "actualCheckoutPrice": 5,
      "estimatedEffectivePrice": 3,
      "totalSaved": 6.98,
      "totalSavedPercentage": 69.9,
      "components": [
        {
          "title": "Store Sale Markdown",
          "type": "sale",
          "discountAmount": 1.98,
          "permitted": true,
          "confidence": 100
        },
        {
          "title": "$3.00 off 2 Garnier Fructis Digital Manufacturer Coupon",
          "type": "mfr_coupon",
          "discountAmount": 3,
          "description": "CVS App Send to Card ",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$2.00 CVS ExtraBucks Rewards (Buy 2 Get $2)",
          "type": "rebate",
          "discountAmount": 2,
          "description": "Store reward earned (EARNED FOR NEXT TRANSACTION)",
          "permitted": true,
          "confidence": 99
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Weekly Ad (Page 2)",
      "startDate": "2026-08-30",
      "endDate": "2026-09-05",
      "pageNumber": 2,
      "featuredCategory": "Hair Care Savings",
      "inStoreOnly": false
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Weekly Ad (Page 2)",
      "startDate": "2026-08-30",
      "endDate": "2026-09-05",
      "pageNumber": 2,
      "featuredCategory": "Hair Care Savings",
      "inStoreOnly": false
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-09-13T03:12:38.308Z",
      "lastSuccessful": "2026-09-13T03:12:38.308Z",
      "method": "official_api_feed",
      "source": "Official CVS ExtraCare & Circular Feed",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-09-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 99,
      "label": "Weekly Ad (Ends Saturday)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 8,
      "originalPrice": 9.98,
      "lowestObserved": 3,
      "highestObserved": 9.98,
      "typicalHistoricalPrice": 8.98,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "ALL_TIME_LOW",
      "verdictReason": "Legitimate stacked deal: regular retail $9.98 dropped to $5.00 at register, then receiving $2.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 9.98,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-08-30",
          "price": 3,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "Clip the digital coupons: $3.00 off 2 Garnier Fructis Digital Manufacturer Coupon.",
      "Add 2x qualifying item(s) to your cart.",
      "Pay $5.00 at the register or online checkout.",
      "Your receipt will print $2.00 in ExtraBucks immediately."
    ],
    "createdAt": "2026-09-13T03:12:38.308Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "garnier",
      "shampoo",
      "hair care",
      "extrabucks",
      "weekly ad"
    ]
  },
  {
    "id": "deal-cvs-spend-30-get-10-laundry",
    "title": "Spend $30 Get $10 ExtraBucks Scenario: Tide PODS + Gain + Dawn for $16.47 Total (Reg $44.97)",
    "description": "Transaction Scenario: Buy 1 Tide Pods ($13.49 sale), 1 Gain Flings ($13.49 sale), and 1 Dawn Platinum ($5.99 sale). Your qualifying total is $32.97, surpassing the $30 spend threshold! Clip $6.50 in digital coupons to pay $26.47 at register, then earn $10.00 in ExtraBucks for a net of $16.47 (63% total savings)!",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "SPEND_X_GET_Y",
    "discountDisplay": "$16.47 for 3 ($5.49 ea)",
    "category": "Household & Cleaning",
    "subcategory": "Laundry & Dish",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/household/laundry",
    "directMerchantUrl": "https://www.cvs.com/shop/household/laundry",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 44.97,
    "currentPrice": 32.97,
    "outOfPocketPrice": 26.47,
    "estimatedFinalPrice": 16.47,
    "estimatedSavingsDollar": 28.5,
    "estimatedSavingsPercent": 63.4,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "1x Tide PODS (32-42 ct) + 1x Gain Flings (35 ct) + 1x Dawn Platinum Liquid (32.7 oz)",
      "quantityRequired": 3,
      "regularUnitPrice": 14.99,
      "regularTotalPrice": 44.97,
      "saleUnitPrice": 10.99,
      "saleTotalPrice": 32.97,
      "salePromotionType": "SPEND_GET",
      "coupons": [
        {
          "title": "$3.00 off Tide PODS Digital Manufacturer Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 3,
          "clipRequired": true,
          "source": "CVS App Send to Card"
        },
        {
          "title": "$3.00 off Gain Flings Digital Manufacturer Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 3,
          "clipRequired": true,
          "source": "CVS App Send to Card"
        },
        {
          "title": "$0.50 off Dawn Dish Liquid Digital Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 0.5,
          "clipRequired": true,
          "source": "CVS App Send to Card"
        }
      ],
      "totalCouponsDiscount": 6.5,
      "outOfPocketToday": 26.47,
      "rewardsEarned": [
        {
          "name": "$10.00 CVS ExtraBucks Rewards (Spend $30 Get $10)",
          "type": "EXTRABUCKS",
          "amount": 10,
          "timing": "EARNED_FOR_NEXT_TRANSACTION",
          "expirationDays": 14,
          "rollingAllowed": true
        }
      ],
      "totalRewardsEarned": 10,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 16.47,
      "effectiveNetPerUnit": 5.49,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0,
      "transactionScenario": {
        "thresholdType": "SPEND",
        "thresholdAmount": 30,
        "currentProgress": 32.97,
        "optimalQuantity": 3,
        "savingsExplanation": "Reach $30 qualifying spend before coupons to trigger $10 in rewards."
      },
      "rollingRewardScenario": {
        "transaction1": {
          "title": "Transaction 1: 1x Tide PODS (32-42 ct) + 1x Gain Flings (35 ct) + 1x Dawn Platinum Liquid (32.7 oz)",
          "items": "3x qualifying items",
          "retailPrice": 32.97,
          "couponsApplied": 6.5,
          "payToday": 26.47,
          "earnRewards": 10,
          "rewardName": "$10.00 CVS ExtraBucks",
          "instructions": "Pay $26.47 at the register. Your receipt will print $10.00 in ExtraBucks immediately."
        },
        "transaction2": {
          "title": "Transaction 2: Roll into Next Item (e.g. Shampoo or Groceries)",
          "items": "Second transaction items (valued at $11.00+)",
          "retailPrice": 12,
          "rollRewardUsed": 10,
          "additionalCoupons": 1,
          "finalPayToday": 1,
          "netEffectiveBoth": 17.47,
          "instructions": "Scan the $10.00 ExtraBucks earned from Transaction 1 to pay for Transaction 2, reducing your out-of-pocket to near $0!"
        }
      }
    },
    "stacking": {
      "isStackable": true,
      "originalPrice": 44.97,
      "currentSalePrice": 32.97,
      "actualCheckoutPrice": 26.47,
      "estimatedEffectivePrice": 16.47,
      "totalSaved": 28.5,
      "totalSavedPercentage": 63.4,
      "components": [
        {
          "title": "Store Sale Markdown",
          "type": "sale",
          "discountAmount": 12,
          "permitted": true,
          "confidence": 100
        },
        {
          "title": "$3.00 off Tide PODS Digital Manufacturer Coupon",
          "type": "mfr_coupon",
          "discountAmount": 3,
          "description": "CVS App Send to Card ",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$3.00 off Gain Flings Digital Manufacturer Coupon",
          "type": "mfr_coupon",
          "discountAmount": 3,
          "description": "CVS App Send to Card ",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$0.50 off Dawn Dish Liquid Digital Coupon",
          "type": "mfr_coupon",
          "discountAmount": 0.5,
          "description": "CVS App Send to Card ",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$10.00 CVS ExtraBucks Rewards (Spend $30 Get $10)",
          "type": "rebate",
          "discountAmount": 10,
          "description": "Store reward earned (EARNED FOR NEXT TRANSACTION)",
          "permitted": true,
          "confidence": 99
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Weekly Circular Back Page Feature",
      "startDate": "2026-08-30",
      "endDate": "2026-09-05",
      "pageNumber": 8,
      "featuredCategory": "P&G Household Event: Spend $30 Get $10 ExtraBucks",
      "inStoreOnly": false,
      "unitPriceComparison": "$16.47 total for 3 premium items vs $44.97 regular retail"
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Weekly Circular Back Page Feature",
      "startDate": "2026-08-30",
      "endDate": "2026-09-05",
      "pageNumber": 8,
      "featuredCategory": "P&G Household Event: Spend $30 Get $10 ExtraBucks",
      "inStoreOnly": false,
      "unitPriceComparison": "$16.47 total for 3 premium items vs $44.97 regular retail"
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-09-13T03:12:38.309Z",
      "lastSuccessful": "2026-09-13T03:12:38.309Z",
      "method": "official_api_feed",
      "source": "Official CVS ExtraCare & Circular Feed",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-09-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 99,
      "label": "Weekly Ad (Ends Saturday)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 32.97,
      "originalPrice": 44.97,
      "lowestObserved": 16.47,
      "highestObserved": 44.97,
      "typicalHistoricalPrice": 40.47,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "ALL_TIME_LOW",
      "verdictReason": "Legitimate stacked deal: regular retail $44.97 dropped to $26.47 at register, then receiving $10.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 44.97,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-08-30",
          "price": 16.47,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "Clip the digital coupons: $3.00 off Tide PODS Digital Manufacturer Coupon, $3.00 off Gain Flings Digital Manufacturer Coupon, $0.50 off Dawn Dish Liquid Digital Coupon.",
      "Add 3x qualifying item(s) to your cart.",
      "Pay $26.47 at the register or online checkout.",
      "Your receipt will print $10.00 in ExtraBucks immediately."
    ],
    "createdAt": "2026-09-13T03:12:38.309Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "spend 30 get 10",
      "tide",
      "gain",
      "dawn",
      "laundry",
      "extrabucks",
      "household",
      "scenario"
    ],
    "isFeatured": true
  },
  {
    "id": "deal-cvs-scott-paper-towels-spend20",
    "title": "Scott Bath Tissue & Paper Towels (2 Bulk Packs): $6.99 Each (Spend $20 Get $5 ExtraBucks)",
    "description": "Buy 2 qualifying Scott paper packs on sale for $10.49 each ($20.98 total, reaching the $20 threshold). Clip two $1.00 digital coupons to pay $18.98 at register. Receive $5.00 ExtraBucks back, bringing the final net cost down to $13.98 for both mega packs ($6.99 ea)!",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "SPEND_X_GET_Y",
    "discountDisplay": "$13.98 for 2 ($6.99 ea)",
    "category": "Household & Cleaning",
    "subcategory": "Paper Products",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/household/paper-plastic",
    "directMerchantUrl": "https://www.cvs.com/shop/household/paper-plastic",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 26.98,
    "currentPrice": 20.98,
    "outOfPocketPrice": 18.98,
    "estimatedFinalPrice": 13.98,
    "estimatedSavingsDollar": 13,
    "estimatedSavingsPercent": 48.2,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "2x Scott ComfortPlus 12 Mega Rolls Bath Tissue or 6 Big Rolls Paper Towels",
      "quantityRequired": 2,
      "regularUnitPrice": 13.49,
      "regularTotalPrice": 26.98,
      "saleUnitPrice": 10.49,
      "saleTotalPrice": 20.98,
      "salePromotionType": "SPEND_GET",
      "coupons": [
        {
          "title": "$1.00 off Scott Bath Tissue Digital Manufacturer Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 1,
          "clipRequired": true,
          "source": "CVS App Send to Card"
        },
        {
          "title": "$1.00 off Scott Paper Towels Digital Manufacturer Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 1,
          "clipRequired": true,
          "source": "CVS App Send to Card"
        }
      ],
      "totalCouponsDiscount": 2,
      "outOfPocketToday": 18.98,
      "rewardsEarned": [
        {
          "name": "$5.00 CVS ExtraBucks Rewards (Spend $20 Get $5)",
          "type": "EXTRABUCKS",
          "amount": 5,
          "timing": "EARNED_FOR_NEXT_TRANSACTION",
          "expirationDays": 14,
          "rollingAllowed": true
        }
      ],
      "totalRewardsEarned": 5,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 13.98,
      "effectiveNetPerUnit": 6.99,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0,
      "transactionScenario": {
        "thresholdType": "SPEND",
        "thresholdAmount": 20,
        "currentProgress": 20.98,
        "optimalQuantity": 2,
        "savingsExplanation": "Reach $20 qualifying spend before coupons to trigger $5 in rewards."
      },
      "rollingRewardScenario": {
        "transaction1": {
          "title": "Transaction 1: 2x Scott ComfortPlus 12 Mega Rolls Bath Tissue or 6 Big Rolls Paper Towels",
          "items": "2x qualifying items",
          "retailPrice": 20.98,
          "couponsApplied": 2,
          "payToday": 18.98,
          "earnRewards": 5,
          "rewardName": "$5.00 CVS ExtraBucks",
          "instructions": "Pay $18.98 at the register. Your receipt will print $5.00 in ExtraBucks immediately."
        },
        "transaction2": {
          "title": "Transaction 2: Roll into Next Item (e.g. Shampoo or Groceries)",
          "items": "Second transaction items (valued at $6.00+)",
          "retailPrice": 7,
          "rollRewardUsed": 5,
          "additionalCoupons": 1,
          "finalPayToday": 1,
          "netEffectiveBoth": 14.98,
          "instructions": "Scan the $5.00 ExtraBucks earned from Transaction 1 to pay for Transaction 2, reducing your out-of-pocket to near $0!"
        }
      }
    },
    "stacking": {
      "isStackable": true,
      "originalPrice": 26.98,
      "currentSalePrice": 20.98,
      "actualCheckoutPrice": 18.98,
      "estimatedEffectivePrice": 13.98,
      "totalSaved": 13,
      "totalSavedPercentage": 48.2,
      "components": [
        {
          "title": "Store Sale Markdown",
          "type": "sale",
          "discountAmount": 6,
          "permitted": true,
          "confidence": 100
        },
        {
          "title": "$1.00 off Scott Bath Tissue Digital Manufacturer Coupon",
          "type": "mfr_coupon",
          "discountAmount": 1,
          "description": "CVS App Send to Card ",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$1.00 off Scott Paper Towels Digital Manufacturer Coupon",
          "type": "mfr_coupon",
          "discountAmount": 1,
          "description": "CVS App Send to Card ",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$5.00 CVS ExtraBucks Rewards (Spend $20 Get $5)",
          "type": "rebate",
          "discountAmount": 5,
          "description": "Store reward earned (EARNED FOR NEXT TRANSACTION)",
          "permitted": true,
          "confidence": 99
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Household Circular (Page 7)",
      "startDate": "2026-08-30",
      "endDate": "2026-09-05",
      "pageNumber": 7,
      "featuredCategory": "Paper Essentials",
      "inStoreOnly": false
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Household Circular (Page 7)",
      "startDate": "2026-08-30",
      "endDate": "2026-09-05",
      "pageNumber": 7,
      "featuredCategory": "Paper Essentials",
      "inStoreOnly": false
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-09-13T03:12:38.309Z",
      "lastSuccessful": "2026-09-13T03:12:38.309Z",
      "method": "official_api_feed",
      "source": "Official CVS ExtraCare & Circular Feed",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-09-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 99,
      "label": "Weekly Ad (Ends Saturday)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 20.98,
      "originalPrice": 26.98,
      "lowestObserved": 13.98,
      "highestObserved": 26.98,
      "typicalHistoricalPrice": 24.28,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "ALL_TIME_LOW",
      "verdictReason": "Legitimate stacked deal: regular retail $26.98 dropped to $18.98 at register, then receiving $5.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 26.98,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-08-30",
          "price": 13.98,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "Clip the digital coupons: $1.00 off Scott Bath Tissue Digital Manufacturer Coupon, $1.00 off Scott Paper Towels Digital Manufacturer Coupon.",
      "Add 2x qualifying item(s) to your cart.",
      "Pay $18.98 at the register or online checkout.",
      "Your receipt will print $5.00 in ExtraBucks immediately."
    ],
    "createdAt": "2026-09-13T03:12:38.309Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "scott",
      "paper towels",
      "toilet paper",
      "bath tissue",
      "extrabucks",
      "household"
    ]
  },
  {
    "id": "deal-cvs-naturemade-bogo-free",
    "title": "Nature Made Vitamins: Buy 1 Get 1 100% FREE + $3/2 Digital Coupon ($6.99 Each)",
    "description": "Buy 1 bottle at $16.99 regular price, get the 2nd bottle completely $0 FREE. Clip the $3.00 off 2 digital manufacturer coupon to pay only $13.99 for both bottles ($6.99 each instead of $16.99)!",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "BOGO",
    "discountDisplay": "$13.99 for 2 ($7.00 ea)",
    "category": "Health & Pharmacy",
    "subcategory": "Vitamins & Supplements",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/vitamins",
    "directMerchantUrl": "https://www.cvs.com/shop/vitamins",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "FREE_WITH_PURCHASE",
    "freeRequirementNote": "Buy 1 bottle at regular price ($16.99), get 2nd bottle 100% Free at register.",
    "originalPrice": 33.98,
    "currentPrice": 16.99,
    "outOfPocketPrice": 13.99,
    "estimatedFinalPrice": 13.99,
    "estimatedSavingsDollar": 19.99,
    "estimatedSavingsPercent": 58.8,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "2x Nature Made D3, Fish Oil, or Melatonin Gummies",
      "quantityRequired": 2,
      "regularUnitPrice": 16.99,
      "regularTotalPrice": 33.98,
      "saleUnitPrice": 8.49,
      "saleTotalPrice": 16.99,
      "salePromotionType": "BOGO",
      "coupons": [
        {
          "title": "$3.00 off 2 Nature Made Digital Manufacturer Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 3,
          "clipRequired": true,
          "source": "CVS App Send to Card"
        }
      ],
      "totalCouponsDiscount": 3,
      "outOfPocketToday": 13.99,
      "rewardsEarned": [],
      "totalRewardsEarned": 0,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 13.99,
      "effectiveNetPerUnit": 7,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0
    },
    "stacking": {
      "isStackable": true,
      "originalPrice": 33.98,
      "currentSalePrice": 16.99,
      "actualCheckoutPrice": 13.99,
      "estimatedEffectivePrice": 13.99,
      "totalSaved": 19.99,
      "totalSavedPercentage": 58.8,
      "components": [
        {
          "title": "BOGO Free Markdown",
          "type": "sale",
          "discountAmount": 16.99,
          "permitted": true,
          "confidence": 100
        },
        {
          "title": "$3.00 off 2 Nature Made Digital Manufacturer Coupon",
          "type": "mfr_coupon",
          "discountAmount": 3,
          "description": "CVS App Send to Card ",
          "permitted": true,
          "confidence": 99
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Wellness Circular (Page 3)",
      "startDate": "2026-08-30",
      "endDate": "2026-09-05",
      "pageNumber": 3,
      "featuredCategory": "Vitamins & Supplements BOGO",
      "inStoreOnly": false
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Wellness Circular (Page 3)",
      "startDate": "2026-08-30",
      "endDate": "2026-09-05",
      "pageNumber": 3,
      "featuredCategory": "Vitamins & Supplements BOGO",
      "inStoreOnly": false
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-09-13T03:12:38.309Z",
      "lastSuccessful": "2026-09-13T03:12:38.309Z",
      "method": "official_api_feed",
      "source": "Official CVS ExtraCare & Circular Feed",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-09-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 99,
      "label": "Weekly Ad (Ends Saturday)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 16.99,
      "originalPrice": 33.98,
      "lowestObserved": 13.99,
      "highestObserved": 33.98,
      "typicalHistoricalPrice": 30.58,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "ALL_TIME_LOW",
      "verdictReason": "Legitimate stacked deal: regular retail $33.98 dropped to $13.99 at register, then receiving $0.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 33.98,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-08-30",
          "price": 13.99,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "Clip the digital coupons: $3.00 off 2 Nature Made Digital Manufacturer Coupon.",
      "Add 2x qualifying item(s) to your cart.",
      "Pay $13.99 at the register or online checkout."
    ],
    "createdAt": "2026-09-13T03:12:38.309Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "nature made",
      "vitamins",
      "bogo",
      "health",
      "digital coupon"
    ]
  },
  {
    "id": "deal-cvs-neutrogena-hydroboost",
    "title": "Neutrogena Hydro Boost Water Gel: $9.99 Net (Reg $24.99) after Coupons & $5 ExtraBucks",
    "description": "On sale for $19.99 (Reg $24.99). Stack the $3.00 manufacturer digital coupon and $2.00 CVS facial skincare coupon to pay $14.99 at register. You receive $5.00 in ExtraBucks, making your effective net cost just $9.99 (60% total savings)!",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "EXTRABUCKS",
    "discountDisplay": "$9.99 (60% Off)",
    "category": "Beauty",
    "subcategory": "Skin Care",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/beauty/skin-care",
    "directMerchantUrl": "https://www.cvs.com/shop/beauty/skin-care",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 24.99,
    "currentPrice": 19.99,
    "outOfPocketPrice": 14.99,
    "estimatedFinalPrice": 9.99,
    "estimatedSavingsDollar": 15,
    "estimatedSavingsPercent": 60,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "1x Neutrogena Hydro Boost Water Gel Moisturizer (1.7 oz)",
      "quantityRequired": 1,
      "regularUnitPrice": 24.99,
      "regularTotalPrice": 24.99,
      "saleUnitPrice": 19.99,
      "saleTotalPrice": 19.99,
      "salePromotionType": "SALE_PRICE",
      "coupons": [
        {
          "title": "$3.00 off Neutrogena Facial Moisturizer Digital Manufacturer Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 3,
          "clipRequired": true,
          "source": "CVS App Send to Card"
        },
        {
          "title": "$2.00 off Facial Skincare CVS Store Coupon",
          "type": "STORE_CRT",
          "discountAmount": 2,
          "clipRequired": true,
          "source": "CVS App Clip"
        }
      ],
      "totalCouponsDiscount": 5,
      "outOfPocketToday": 14.99,
      "rewardsEarned": [
        {
          "name": "$5.00 CVS ExtraBucks Rewards",
          "type": "EXTRABUCKS",
          "amount": 5,
          "timing": "EARNED_FOR_NEXT_TRANSACTION",
          "expirationDays": 14,
          "rollingAllowed": true
        }
      ],
      "totalRewardsEarned": 5,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 9.99,
      "effectiveNetPerUnit": 9.99,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0,
      "rollingRewardScenario": {
        "transaction1": {
          "title": "Transaction 1: 1x Neutrogena Hydro Boost Water Gel Moisturizer (1.7 oz)",
          "items": "1x qualifying items",
          "retailPrice": 19.99,
          "couponsApplied": 5,
          "payToday": 14.99,
          "earnRewards": 5,
          "rewardName": "$5.00 CVS ExtraBucks",
          "instructions": "Pay $14.99 at the register. Your receipt will print $5.00 in ExtraBucks immediately."
        },
        "transaction2": {
          "title": "Transaction 2: Roll into Next Item (e.g. Shampoo or Groceries)",
          "items": "Second transaction items (valued at $6.00+)",
          "retailPrice": 7,
          "rollRewardUsed": 5,
          "additionalCoupons": 1,
          "finalPayToday": 1,
          "netEffectiveBoth": 10.99,
          "instructions": "Scan the $5.00 ExtraBucks earned from Transaction 1 to pay for Transaction 2, reducing your out-of-pocket to near $0!"
        }
      }
    },
    "stacking": {
      "isStackable": true,
      "originalPrice": 24.99,
      "currentSalePrice": 19.99,
      "actualCheckoutPrice": 14.99,
      "estimatedEffectivePrice": 9.99,
      "totalSaved": 15,
      "totalSavedPercentage": 60,
      "components": [
        {
          "title": "Store Sale Markdown",
          "type": "sale",
          "discountAmount": 5,
          "permitted": true,
          "confidence": 100
        },
        {
          "title": "$3.00 off Neutrogena Facial Moisturizer Digital Manufacturer Coupon",
          "type": "mfr_coupon",
          "discountAmount": 3,
          "description": "CVS App Send to Card ",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$2.00 off Facial Skincare CVS Store Coupon",
          "type": "store_coupon",
          "discountAmount": 2,
          "description": "CVS App Clip ",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$5.00 CVS ExtraBucks Rewards",
          "type": "rebate",
          "discountAmount": 5,
          "description": "Store reward earned (EARNED FOR NEXT TRANSACTION)",
          "permitted": true,
          "confidence": 99
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Beauty Circular (Page 5)",
      "startDate": "2026-08-30",
      "endDate": "2026-09-05",
      "pageNumber": 5,
      "featuredCategory": "Dermatologist Recommended Skincare",
      "inStoreOnly": false
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Beauty Circular (Page 5)",
      "startDate": "2026-08-30",
      "endDate": "2026-09-05",
      "pageNumber": 5,
      "featuredCategory": "Dermatologist Recommended Skincare",
      "inStoreOnly": false
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-09-13T03:12:38.309Z",
      "lastSuccessful": "2026-09-13T03:12:38.309Z",
      "method": "official_api_feed",
      "source": "Official CVS ExtraCare & Circular Feed",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-09-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 99,
      "label": "Weekly Ad (Ends Saturday)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 19.99,
      "originalPrice": 24.99,
      "lowestObserved": 9.99,
      "highestObserved": 24.99,
      "typicalHistoricalPrice": 22.49,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "ALL_TIME_LOW",
      "verdictReason": "Legitimate stacked deal: regular retail $24.99 dropped to $14.99 at register, then receiving $5.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 24.99,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-08-30",
          "price": 9.99,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "Clip the digital coupons: $3.00 off Neutrogena Facial Moisturizer Digital Manufacturer Coupon, $2.00 off Facial Skincare CVS Store Coupon.",
      "Add 1x qualifying item(s) to your cart.",
      "Pay $14.99 at the register or online checkout.",
      "Your receipt will print $5.00 in ExtraBucks immediately."
    ],
    "createdAt": "2026-09-13T03:12:38.309Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "neutrogena",
      "skincare",
      "extrabucks",
      "beauty",
      "store coupon"
    ]
  },
  {
    "id": "deal-cvs-hallmark-cards-free",
    "title": "Hallmark Greeting Cards (3-Pack): 100% FREE ($0.00 Net after $3 Store Coupon & $3 ExtraBucks)",
    "description": "Buy 3 Hallmark cards priced at $2.00 each ($6.00 total). Clip the $3.00 off 3 CVS store coupon in your CVS app to pay $3.00 at checkout. Receive $3.00 ExtraBucks back, making all 3 cards 100% FREE!",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "STORE_REWARD",
    "discountDisplay": "$0.00 100% FREE after Stacking",
    "category": "General Retail",
    "subcategory": "Gifts & Stationery",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/gifts",
    "directMerchantUrl": "https://www.cvs.com/shop/gifts",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "$0_FREE",
    "freeRequirementNote": "Buy 3 $2 cards, apply $3 store coupon to pay $3, receive $3 ExtraBucks back for $0 net.",
    "originalPrice": 6,
    "currentPrice": 6,
    "outOfPocketPrice": 3,
    "estimatedFinalPrice": 0,
    "estimatedSavingsDollar": 6,
    "estimatedSavingsPercent": 100,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "3x Hallmark Greeting Cards ($2.00 each)",
      "quantityRequired": 3,
      "regularUnitPrice": 2,
      "regularTotalPrice": 6,
      "saleUnitPrice": 2,
      "saleTotalPrice": 6,
      "salePromotionType": "STANDARD",
      "coupons": [
        {
          "title": "$3.00 off 3 Hallmark Cards CVS Store Coupon",
          "type": "STORE_CRT",
          "discountAmount": 3,
          "clipRequired": true,
          "source": "CVS App Send to Card",
          "restrictions": "CVS Store Coupon. Must purchase 3 cards."
        }
      ],
      "totalCouponsDiscount": 3,
      "outOfPocketToday": 3,
      "rewardsEarned": [
        {
          "name": "$3.00 CVS ExtraBucks Rewards (Buy 3 Get $3)",
          "type": "EXTRABUCKS",
          "amount": 3,
          "timing": "EARNED_FOR_NEXT_TRANSACTION",
          "expirationDays": 14,
          "rollingAllowed": true
        }
      ],
      "totalRewardsEarned": 3,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 0,
      "effectiveNetPerUnit": 0,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0,
      "transactionScenario": {
        "thresholdType": "QUANTITY",
        "thresholdAmount": 3,
        "currentProgress": 3,
        "optimalQuantity": 3,
        "savingsExplanation": "Buy exactly 3 qualifying items to receive maximum reward."
      },
      "rollingRewardScenario": {
        "transaction1": {
          "title": "Transaction 1: 3x Hallmark Greeting Cards ($2.00 each)",
          "items": "3x qualifying items",
          "retailPrice": 6,
          "couponsApplied": 3,
          "payToday": 3,
          "earnRewards": 3,
          "rewardName": "$3.00 CVS ExtraBucks",
          "instructions": "Pay $3.00 at the register. Your receipt will print $3.00 in ExtraBucks immediately."
        },
        "transaction2": {
          "title": "Transaction 2: Roll into Next Item (e.g. Shampoo or Groceries)",
          "items": "Second transaction items (valued at $4.00+)",
          "retailPrice": 5,
          "rollRewardUsed": 3,
          "additionalCoupons": 1,
          "finalPayToday": 1,
          "netEffectiveBoth": 1,
          "instructions": "Scan the $3.00 ExtraBucks earned from Transaction 1 to pay for Transaction 2, reducing your out-of-pocket to near $0!"
        }
      }
    },
    "stacking": {
      "isStackable": true,
      "originalPrice": 6,
      "currentSalePrice": 6,
      "actualCheckoutPrice": 3,
      "estimatedEffectivePrice": 0,
      "totalSaved": 6,
      "totalSavedPercentage": 100,
      "components": [
        {
          "title": "$3.00 off 3 Hallmark Cards CVS Store Coupon",
          "type": "store_coupon",
          "discountAmount": 3,
          "description": "CVS App Send to Card • CVS Store Coupon. Must purchase 3 cards.",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$3.00 CVS ExtraBucks Rewards (Buy 3 Get $3)",
          "type": "rebate",
          "discountAmount": 3,
          "description": "Store reward earned (EARNED FOR NEXT TRANSACTION)",
          "permitted": true,
          "confidence": 99
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Weekly Ad (Page 6)",
      "startDate": "2026-08-30",
      "endDate": "2026-09-05",
      "pageNumber": 6,
      "featuredCategory": "Seasonal Cards & Stationery",
      "inStoreOnly": true
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Weekly Ad (Page 6)",
      "startDate": "2026-08-30",
      "endDate": "2026-09-05",
      "pageNumber": 6,
      "featuredCategory": "Seasonal Cards & Stationery",
      "inStoreOnly": true
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-09-13T03:12:38.309Z",
      "lastSuccessful": "2026-09-13T03:12:38.309Z",
      "method": "official_api_feed",
      "source": "Official CVS ExtraCare & Circular Feed",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-09-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 99,
      "label": "Weekly Ad (Ends Saturday)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 6,
      "originalPrice": 6,
      "lowestObserved": 0,
      "highestObserved": 6,
      "typicalHistoricalPrice": 5.4,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "ALL_TIME_LOW",
      "verdictReason": "Legitimate stacked deal: regular retail $6.00 dropped to $3.00 at register, then receiving $3.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 6,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-08-30",
          "price": 0,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "Clip the digital coupons: $3.00 off 3 Hallmark Cards CVS Store Coupon.",
      "Add 3x qualifying item(s) to your cart.",
      "Pay $3.00 at the register or online checkout.",
      "Your receipt will print $3.00 in ExtraBucks immediately."
    ],
    "createdAt": "2026-09-13T03:12:38.309Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "hallmark",
      "cards",
      "stationery",
      "extrabucks",
      "free",
      "store coupon"
    ],
    "isFeatured": true
  },
  {
    "id": "deal-cvs-health-ibuprofen-bogo50",
    "title": "CVS Health Brand Pain Relief & First Aid: Buy 1 Get 1 50% Off + $2 Store Coupon ($4.99 Each)",
    "description": "Buy 1 CVS Health Ibuprofen or Bandage pack at $7.99, get the 2nd at $3.99 ($11.98 total). Clip the $2.00 CVS Health app coupon to pay just $9.98 for both bottles ($4.99 each)!",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "BOGO_PERCENT",
    "discountDisplay": "$9.98 for 2 ($4.99 ea)",
    "category": "Health & Pharmacy",
    "subcategory": "First Aid & Medicine",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/health-medicine",
    "directMerchantUrl": "https://www.cvs.com/shop/health-medicine",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 15.98,
    "currentPrice": 11.98,
    "outOfPocketPrice": 9.98,
    "estimatedFinalPrice": 9.98,
    "estimatedSavingsDollar": 6,
    "estimatedSavingsPercent": 37.5,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "2x CVS Health Ibuprofen 200mg (100 Caplets) or Bandages",
      "quantityRequired": 2,
      "regularUnitPrice": 7.99,
      "regularTotalPrice": 15.98,
      "saleUnitPrice": 5.99,
      "saleTotalPrice": 11.98,
      "salePromotionType": "BOGO_50",
      "coupons": [
        {
          "title": "$2.00 off CVS Health Brand Pain Relief In-App Coupon",
          "type": "STORE_CRT",
          "discountAmount": 2,
          "clipRequired": true,
          "source": "CVS ExtraCare App"
        }
      ],
      "totalCouponsDiscount": 2,
      "outOfPocketToday": 9.98,
      "rewardsEarned": [],
      "totalRewardsEarned": 0,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 9.98,
      "effectiveNetPerUnit": 4.99,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0
    },
    "stacking": {
      "isStackable": true,
      "originalPrice": 15.98,
      "currentSalePrice": 11.98,
      "actualCheckoutPrice": 9.98,
      "estimatedEffectivePrice": 9.98,
      "totalSaved": 6,
      "totalSavedPercentage": 37.5,
      "components": [
        {
          "title": "Store Sale Markdown",
          "type": "sale",
          "discountAmount": 4,
          "permitted": true,
          "confidence": 100
        },
        {
          "title": "$2.00 off CVS Health Brand Pain Relief In-App Coupon",
          "type": "store_coupon",
          "discountAmount": 2,
          "description": "CVS ExtraCare App ",
          "permitted": true,
          "confidence": 99
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Health & Wellness Circular",
      "startDate": "2026-08-30",
      "endDate": "2026-09-05",
      "pageNumber": 4,
      "featuredCategory": "CVS Health Brand Essentials",
      "inStoreOnly": false
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Health & Wellness Circular",
      "startDate": "2026-08-30",
      "endDate": "2026-09-05",
      "pageNumber": 4,
      "featuredCategory": "CVS Health Brand Essentials",
      "inStoreOnly": false
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-09-13T03:12:38.310Z",
      "lastSuccessful": "2026-09-13T03:12:38.310Z",
      "method": "official_api_feed",
      "source": "Official CVS ExtraCare & Circular Feed",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-09-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 99,
      "label": "Weekly Ad (Ends Saturday)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 11.98,
      "originalPrice": 15.98,
      "lowestObserved": 9.98,
      "highestObserved": 15.98,
      "typicalHistoricalPrice": 14.38,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "ALL_TIME_LOW",
      "verdictReason": "Legitimate stacked deal: regular retail $15.98 dropped to $9.98 at register, then receiving $0.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 15.98,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-08-30",
          "price": 9.98,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "Clip the digital coupons: $2.00 off CVS Health Brand Pain Relief In-App Coupon.",
      "Add 2x qualifying item(s) to your cart.",
      "Pay $9.98 at the register or online checkout."
    ],
    "createdAt": "2026-09-13T03:12:38.310Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "cvs health",
      "ibuprofen",
      "first aid",
      "medicine",
      "bogo",
      "health"
    ]
  },
  {
    "id": "deal-cvs-general-mills-cereal",
    "title": "General Mills Cereals (Cheerios & Cinnamon Toast Crunch): $1.24 Each (Reg $5.49)",
    "description": "Weekly special: $1.99 each when you buy 2 boxes ($3.98 total). Clip the $1.00 off 2 digital manufacturer coupon to pay $2.98 at register. Claim a 50¢ Ibotta rebate, bringing the net cost to $2.48 for both boxes ($1.24 ea)!",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "WEEKLY_AD",
    "discountDisplay": "$2.48 for 2 ($1.24 ea)",
    "category": "Groceries & Food",
    "subcategory": "Breakfast & Cereal",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/grocery/breakfast-cereal",
    "directMerchantUrl": "https://www.cvs.com/shop/grocery/breakfast-cereal",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 10.98,
    "currentPrice": 3.98,
    "outOfPocketPrice": 2.98,
    "estimatedFinalPrice": 2.48,
    "estimatedSavingsDollar": 8.5,
    "estimatedSavingsPercent": 77.4,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "2x General Mills Cheerios or Cinnamon Toast Crunch Cereal (8.9-10.8 oz)",
      "quantityRequired": 2,
      "regularUnitPrice": 5.49,
      "regularTotalPrice": 10.98,
      "saleUnitPrice": 1.99,
      "saleTotalPrice": 3.98,
      "salePromotionType": "SALE_PRICE",
      "coupons": [
        {
          "title": "$1.00 off 2 General Mills Cereals Digital Manufacturer Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 1,
          "clipRequired": true,
          "source": "CVS App Send to Card"
        }
      ],
      "totalCouponsDiscount": 1,
      "outOfPocketToday": 2.98,
      "rewardsEarned": [],
      "totalRewardsEarned": 0,
      "cashbackRebates": [
        {
          "provider": "Ibotta",
          "amount": 0.5,
          "type": "RECEIPT_SCAN",
          "submissionRequirement": "$0.50 back on General Mills cereals in Ibotta app",
          "verificationStatus": "ACTIVE"
        }
      ],
      "totalCashbackRebates": 0.5,
      "effectiveNetCost": 2.48,
      "effectiveNetPerUnit": 1.24,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0
    },
    "stacking": {
      "isStackable": true,
      "originalPrice": 10.98,
      "currentSalePrice": 3.98,
      "actualCheckoutPrice": 2.98,
      "estimatedEffectivePrice": 2.48,
      "totalSaved": 8.5,
      "totalSavedPercentage": 77.4,
      "components": [
        {
          "title": "Store Sale Markdown",
          "type": "sale",
          "discountAmount": 7,
          "permitted": true,
          "confidence": 100
        },
        {
          "title": "$1.00 off 2 General Mills Cereals Digital Manufacturer Coupon",
          "type": "mfr_coupon",
          "discountAmount": 1,
          "description": "CVS App Send to Card ",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "Ibotta Rebate",
          "type": "cashback",
          "discountAmount": 0.5,
          "description": "$0.50 back on General Mills cereals in Ibotta app",
          "permitted": true,
          "confidence": 95
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Weekly Circular Pantry Page",
      "startDate": "2026-08-30",
      "endDate": "2026-09-05",
      "pageNumber": 7,
      "featuredCategory": "Grocery & Breakfast Deals",
      "inStoreOnly": false,
      "unitPriceComparison": "$1.24 per box vs $5.49 grocery store retail"
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Weekly Circular Pantry Page",
      "startDate": "2026-08-30",
      "endDate": "2026-09-05",
      "pageNumber": 7,
      "featuredCategory": "Grocery & Breakfast Deals",
      "inStoreOnly": false,
      "unitPriceComparison": "$1.24 per box vs $5.49 grocery store retail"
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-09-13T03:12:38.310Z",
      "lastSuccessful": "2026-09-13T03:12:38.310Z",
      "method": "official_api_feed",
      "source": "Official CVS ExtraCare & Circular Feed",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-09-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 99,
      "label": "Weekly Ad (Ends Saturday)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 3.98,
      "originalPrice": 10.98,
      "lowestObserved": 2.48,
      "highestObserved": 10.98,
      "typicalHistoricalPrice": 9.88,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "ALL_TIME_LOW",
      "verdictReason": "Legitimate stacked deal: regular retail $10.98 dropped to $2.98 at register, then receiving $0.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 10.98,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-08-30",
          "price": 2.48,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "Clip the digital coupons: $1.00 off 2 General Mills Cereals Digital Manufacturer Coupon.",
      "Add 2x qualifying item(s) to your cart.",
      "Pay $2.98 at the register or online checkout.",
      "Submit your receipt in the rebate app to claim $0.50 cashback."
    ],
    "createdAt": "2026-09-13T03:12:38.310Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "cereal",
      "cheerios",
      "breakfast",
      "grocery",
      "ibotta",
      "digital coupon",
      "weekly ad"
    ]
  },
  {
    "id": "deal-cvs-seasonal-clearance-suncare",
    "title": "CVS Seasonal Clearance: 75% Off Suncare & Summer Essentials ($1.74 after Coupon)",
    "description": "In-store seasonal clearance marked down 75% to $3.24 (Reg $12.99). Clip the active $1.50 digital manufacturer coupon in the CVS app to pay just $1.74 out of pocket for premium SPF 50 sun lotion!",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "CLEARANCE",
    "discountDisplay": "$1.74 (86.6% Off)",
    "category": "Beauty",
    "subcategory": "Suncare & Clearance",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/sun-tanning",
    "directMerchantUrl": "https://www.cvs.com/shop/sun-tanning",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 12.99,
    "currentPrice": 3.24,
    "outOfPocketPrice": 1.74,
    "estimatedFinalPrice": 1.74,
    "estimatedSavingsDollar": 11.25,
    "estimatedSavingsPercent": 86.6,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "1x Banana Boat or Hawaiian Tropic Suncare Lotion (8 oz) - Seasonal Clearance",
      "quantityRequired": 1,
      "regularUnitPrice": 12.99,
      "regularTotalPrice": 12.99,
      "saleUnitPrice": 3.24,
      "saleTotalPrice": 3.24,
      "salePromotionType": "CLEARANCE",
      "coupons": [
        {
          "title": "$1.50 off Banana Boat Suncare Digital Manufacturer Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 1.5,
          "clipRequired": true,
          "source": "CVS App Send to Card"
        }
      ],
      "totalCouponsDiscount": 1.5,
      "outOfPocketToday": 1.74,
      "rewardsEarned": [],
      "totalRewardsEarned": 0,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 1.74,
      "effectiveNetPerUnit": 1.74,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0
    },
    "stacking": {
      "isStackable": true,
      "originalPrice": 12.99,
      "currentSalePrice": 3.24,
      "actualCheckoutPrice": 1.74,
      "estimatedEffectivePrice": 1.74,
      "totalSaved": 11.25,
      "totalSavedPercentage": 86.6,
      "components": [
        {
          "title": "Store Sale Markdown",
          "type": "sale",
          "discountAmount": 9.75,
          "permitted": true,
          "confidence": 100
        },
        {
          "title": "$1.50 off Banana Boat Suncare Digital Manufacturer Coupon",
          "type": "mfr_coupon",
          "discountAmount": 1.5,
          "description": "CVS App Send to Card ",
          "permitted": true,
          "confidence": 99
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "isWeeklyAdDeal": false,
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-09-13T03:12:38.310Z",
      "lastSuccessful": "2026-09-13T03:12:38.310Z",
      "method": "official_api_feed",
      "source": "Official CVS ExtraCare & Circular Feed",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-09-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 99,
      "label": "Weekly Ad (Ends Saturday)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 3.24,
      "originalPrice": 12.99,
      "lowestObserved": 1.74,
      "highestObserved": 12.99,
      "typicalHistoricalPrice": 11.69,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "ALL_TIME_LOW",
      "verdictReason": "Legitimate stacked deal: regular retail $12.99 dropped to $1.74 at register, then receiving $0.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 12.99,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-08-30",
          "price": 1.74,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "Clip the digital coupons: $1.50 off Banana Boat Suncare Digital Manufacturer Coupon.",
      "Add 1x qualifying item(s) to your cart.",
      "Pay $1.74 at the register or online checkout."
    ],
    "createdAt": "2026-09-13T03:12:38.310Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "clearance",
      "suncare",
      "summer",
      "banana boat",
      "in store",
      "digital coupon"
    ]
  },
  {
    "id": "deal-walmart-greatvalue-grocery-bundle",
    "title": "Great Value Pantry Essentials: Flour, Sugar, Oats & Pasta Staples Rollback",
    "description": "Official Walmart Rollback across everyday baking and kitchen staples. Get 5lb unbleached flour ($2.12), 4lb pure cane sugar ($2.84), and 16oz pasta ($0.98).",
    "storeId": "store-walmart",
    "storeName": "Walmart",
    "storeLogo": "https://images.unsplash.com/photo-1580910051074-3eb694886505?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "walmart.com",
    "dealType": "sale",
    "discountDisplay": "Rollback up to 30% Off",
    "category": "Groceries & Food",
    "subcategory": "Pantry Staples",
    "retailerCategory": "GROCERY",
    "targetUrl": "https://www.walmart.com/browse/food/pantry-staples",
    "directMerchantUrl": "https://www.walmart.com/browse/food/pantry-staples",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Available at all Walmart Supercenters and Walmart Neighborhood Markets nationwide",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 12.49,
    "currentPrice": 8.74,
    "estimatedFinalPrice": 8.74,
    "estimatedSavingsDollar": 3.75,
    "estimatedSavingsPercent": 30,
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "scoreFactors": {
      "discountDepth": 88,
      "reliability": 100,
      "priceHistoryAdvantage": 98,
      "stackPotential": 80,
      "communityTrust": 98
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-09-13T03:12:38.310Z",
      "lastSuccessful": "2026-09-13T03:12:38.310Z",
      "method": "official_api_feed",
      "source": "Walmart Direct Inventory Price Feed",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 0,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.05,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-09-30T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 95,
      "label": "Seasonal Rollback",
      "isExpiringSoon": false,
      "isExpired": false
    },
    "priceAnalysis": {
      "currentPrice": 8.74,
      "originalPrice": 12.49,
      "lowestObserved": 8.74,
      "highestObserved": 13.99,
      "typicalHistoricalPrice": 11.89,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Moderate",
      "verdict": "ALL_TIME_LOW",
      "verdictReason": "Consistently the lowest per-ounce cost for household staple ingredients nationwide.",
      "history": [
        {
          "date": "2026-05-01",
          "price": 12.49,
          "retailer": "Walmart"
        },
        {
          "date": "2026-08-30",
          "price": 8.74,
          "retailer": "Walmart",
          "event": "Rollback Event"
        }
      ]
    },
    "createdAt": "2026-09-13T03:12:38.310Z",
    "popularityCount": 0,
    "tags": [
      "walmart",
      "grocery",
      "rollback",
      "food",
      "baking",
      "great value",
      "staples",
      "pantry"
    ],
    "isFeatured": true
  },
  {
    "id": "deal-walmart-tide-cash-back",
    "title": "Tide PODS Free & Gentle Liquid Detergent (112 Ct) + $4 Walmart Cash",
    "description": "Large family size Tide Pods on sale for $21.44 (Reg $27.99). Clip the in-app $4 Walmart Cash offer to earn $4 back in your Walmart account or bank account.",
    "storeId": "store-walmart",
    "storeName": "Walmart",
    "storeLogo": "https://images.unsplash.com/photo-1580910051074-3eb694886505?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "walmart.com",
    "dealType": "REBATE",
    "discountDisplay": "$17.44 Net (Reg $27.99)",
    "category": "Household & Cleaning",
    "subcategory": "Laundry Care",
    "retailerCategory": "GENERAL RETAIL",
    "targetUrl": "https://www.walmart.com/browse/household-essentials/laundry-detergent",
    "directMerchantUrl": "https://www.walmart.com/browse/household-essentials/laundry-detergent",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at Walmart and online with free pickup",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 27.99,
    "currentPrice": 21.44,
    "estimatedFinalPrice": 17.44,
    "estimatedSavingsDollar": 10.55,
    "estimatedSavingsPercent": 37.7,
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "Walmart Cash",
    "loyaltyActionText": "Tap \"Get $4.00 Walmart Cash\" on Walmart product page or in the app before checkout.",
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-09-13T03:12:38.310Z",
      "lastSuccessful": "2026-09-13T03:12:38.310Z",
      "method": "official_api_feed",
      "source": "Walmart Cash Manufacturer Promotion Sync",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 2,
      "lastUserConfirmedAgo": "14 minutes ago",
      "verificationAgeHours": 0.2,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-09-12T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 96,
      "label": "Expires in 13 days",
      "isExpiringSoon": false,
      "isExpired": false
    },
    "createdAt": "2026-09-13T03:12:38.310Z",
    "popularityCount": 0,
    "tags": [
      "walmart",
      "laundry",
      "tide",
      "walmart cash",
      "household",
      "cleaning",
      "essentials"
    ]
  },
  {
    "id": "deal-walgreens-weekly-paper-towels",
    "title": "Complete Home Paper Towels (6 Big Rolls) & Bath Tissue (9 Rolls)",
    "description": "myWalgreens Weekly Special: 6 Big Rolls paper towels on sale for $3.99 (Reg $6.99) with clipped $1.25 digital store coupon.",
    "storeId": "store-walgreens",
    "storeName": "Walgreens",
    "storeLogo": "https://images.unsplash.com/photo-1576602976047-174e57a47881?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "walgreens.com",
    "dealType": "WEEKLY_AD",
    "discountDisplay": "$2.74 with myWalgreens (60% Off)",
    "category": "Household & Cleaning",
    "subcategory": "Paper Products",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.walgreens.com/store/c/paper-towels",
    "directMerchantUrl": "https://www.walgreens.com/store/c/paper-towels",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at participating Walgreens stores and for 30-minute curbside pickup",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 6.99,
    "currentPrice": 3.99,
    "estimatedFinalPrice": 2.74,
    "estimatedSavingsDollar": 4.25,
    "estimatedSavingsPercent": 60.8,
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "myWalgreens",
    "loyaltyActionText": "Clip $1.25 digital coupon on walgreens.com or the Walgreens app. Enter phone number at register.",
    "weeklyAd": {
      "circularName": "Walgreens Weekly Ad Circular",
      "startDate": "2026-08-30",
      "endDate": "2026-09-05",
      "pageNumber": 2,
      "featuredCategory": "Household Essentials",
      "inStoreOnly": false,
      "unitPriceComparison": "$0.45 per roll vs $1.15 national brand average"
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-09-13T03:12:38.310Z",
      "lastSuccessful": "2026-09-13T03:12:38.310Z",
      "method": "official_api_feed",
      "source": "Walgreens Circular & Digital Coupons Feed",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "8 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-09-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 99,
      "label": "Weekly Ad (Ends Sat)",
      "isExpiringSoon": false,
      "isExpired": false
    },
    "createdAt": "2026-09-13T03:12:38.310Z",
    "popularityCount": 0,
    "tags": [
      "walgreens",
      "mywalgreens",
      "paper towels",
      "household",
      "weekly ad",
      "pharmacy",
      "coupons"
    ],
    "isFeatured": true
  },
  {
    "id": "deal-kroger-fresh-chicken-weekly",
    "title": "Heritage Farm Fresh Boneless Skinless Chicken Breasts ($1.89/lb)",
    "description": "Kroger Weekly Digital Ad: Fresh boneless chicken breasts 3lb+ value pack on sale for $1.89/lb (Reg $3.99/lb) with digital coupon. Earn 4x Fuel Points on weekend groceries.",
    "storeId": "store-kroger",
    "storeName": "Kroger",
    "storeLogo": "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "kroger.com",
    "dealType": "WEEKLY_AD",
    "discountDisplay": "$1.89 / lb (Reg $3.99 / lb)",
    "category": "Groceries & Food",
    "subcategory": "Meat & Seafood",
    "retailerCategory": "GROCERY",
    "targetUrl": "https://www.kroger.com/d/meat-seafood",
    "directMerchantUrl": "https://www.kroger.com/d/meat-seafood",
    "isAffiliateLink": false,
    "channel": "IN_STORE",
    "geoAvailabilityText": "Available at all Kroger, Ralphs, Fry’s, Fred Meyer, King Soopers & QFC stores",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 11.97,
    "currentPrice": 5.67,
    "estimatedFinalPrice": 5.67,
    "estimatedSavingsDollar": 6.3,
    "estimatedSavingsPercent": 52.6,
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "Kroger Plus Card",
    "loyaltyActionText": "Clip the Weekly Digital Coupon in your Kroger app. Limit 5 packages in one transaction.",
    "weeklyAd": {
      "circularName": "Kroger Weekly Digital Circular",
      "startDate": "2026-08-30",
      "endDate": "2026-09-05",
      "pageNumber": 1,
      "featuredCategory": "Fresh Meat & Produce",
      "quantityRequirements": "Limit 5 per account with digital coupon",
      "inStoreOnly": true,
      "unitPriceComparison": "$1.89/lb vs $3.49/lb regional average"
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-09-13T03:12:38.310Z",
      "lastSuccessful": "2026-09-13T03:12:38.310Z",
      "method": "official_api_feed",
      "source": "Kroger Official Direct Digital Feed",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 0,
      "lastUserConfirmedAgo": "2 minutes ago",
      "verificationAgeHours": 0.05,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-09-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 99,
      "label": "Weekly Ad (Ends Tuesday/Saturday depending on region)",
      "isExpiringSoon": false,
      "isExpired": false
    },
    "createdAt": "2026-09-13T03:12:38.310Z",
    "popularityCount": 0,
    "tags": [
      "kroger",
      "grocery",
      "meat",
      "chicken",
      "weekly ad",
      "kroger plus",
      "fuel points",
      "digital coupon"
    ],
    "isFeatured": true
  },
  {
    "id": "deal-homedepot-milwaukee-m18-bundle",
    "title": "Milwaukee M18 FUEL Brushless Hammer Drill & Impact Driver Combo Kit",
    "description": "Special Buy of the Week: Milwaukee 2-tool combo kit with two REDLITHIUM XC5.0 extended capacity batteries, charger, and contractor carrying case for $299 (Reg $399). Includes free $149 bare tool with purchase.",
    "storeId": "store-homedepot",
    "storeName": "The Home Depot",
    "storeLogo": "https://images.unsplash.com/photo-1581783342308-f792dbdd27c5?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "homedepot.com",
    "dealType": "SALE",
    "discountDisplay": "$100 OFF + Free Tool ($249 Value)",
    "category": "Home & Garden",
    "subcategory": "Power Tools & Hardware",
    "retailerCategory": "HOME IMPROVEMENT",
    "targetUrl": "https://www.homedepot.com/b/Tools-Power-Tools/Special-Buys/N-5yc1vZc298",
    "directMerchantUrl": "https://www.homedepot.com/b/Tools-Power-Tools/Special-Buys/N-5yc1vZc298",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all Home Depot stores and online with free delivery",
    "country": "US",
    "currency": "USD",
    "freeClassification": "FREE_WITH_PURCHASE",
    "freeRequirementNote": "Select qualifying bonus bare tool (Sawzall, Grinder, or Multi-tool) at checkout ($0 added).",
    "originalPrice": 548,
    "currentPrice": 299,
    "estimatedFinalPrice": 299,
    "estimatedSavingsDollar": 249,
    "estimatedSavingsPercent": 45.4,
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-09-13T03:12:38.310Z",
      "lastSuccessful": "2026-09-13T03:12:38.310Z",
      "method": "official_api_feed",
      "source": "Home Depot Special Buy Daily Feed",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "20 minutes ago",
      "verificationAgeHours": 0.3,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-09-08T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 96,
      "label": "Special Buy of the Week",
      "isExpiringSoon": false,
      "isExpired": false
    },
    "createdAt": "2026-09-13T03:12:38.310Z",
    "popularityCount": 0,
    "tags": [
      "home depot",
      "tools",
      "milwaukee",
      "drill",
      "hardware",
      "home improvement",
      "special buy"
    ],
    "isFeatured": true
  },
  {
    "id": "deal-autozone-mobil1-oil-bundle",
    "title": "Mobil 1 Full Synthetic Motor Oil (5 Quarts) + Mobil 1 Extended Performance Filter Bundle",
    "description": "DIY Auto Special: Get 5 quarts of Mobil 1 Advanced Full Synthetic Motor Oil plus high-efficiency Mobil 1 oil filter for $36.99 (Reg $54.99). Includes free used oil recycling and 1 credit toward $20 AutoZone Reward.",
    "storeId": "store-autozone",
    "storeName": "AutoZone",
    "storeLogo": "https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "autozone.com",
    "dealType": "BUNDLE",
    "discountDisplay": "$36.99 Oil + Filter ($18 Savings)",
    "category": "Automotive & Hardware",
    "subcategory": "Fluids & Maintenance",
    "retailerCategory": "AUTOMOTIVE",
    "targetUrl": "https://www.autozone.com/specials/oil-change-specials",
    "directMerchantUrl": "https://www.autozone.com/specials/oil-change-specials",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Available at all 6,000+ AutoZone store locations nationwide and online with Free Next Day Delivery",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 54.99,
    "currentPrice": 36.99,
    "estimatedFinalPrice": 36.99,
    "estimatedSavingsDollar": 18,
    "estimatedSavingsPercent": 32.7,
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": false,
    "loyaltyProgramName": "AutoZone Rewards",
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-09-13T03:12:38.310Z",
      "lastSuccessful": "2026-09-13T03:12:38.310Z",
      "method": "official_api_feed",
      "source": "AutoZone Store Promotions Feed",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 0,
      "lastUserConfirmedAgo": "25 minutes ago",
      "verificationAgeHours": 0.4,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-09-22T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 95,
      "label": "Monthly Circular",
      "isExpiringSoon": false,
      "isExpired": false
    },
    "createdAt": "2026-09-13T03:12:38.310Z",
    "popularityCount": 0,
    "tags": [
      "autozone",
      "oil change",
      "mobil 1",
      "automotive",
      "car maintenance",
      "filter",
      "bundle"
    ]
  },
  {
    "id": "deal-dollargeneral-saturday-5off25",
    "title": "Dollar General: $5 OFF Any $25 Purchase Store Coupon (Saturday Event)",
    "description": "Exclusive Saturday DG Digital Coupon: Take $5.00 off your total in-store purchase of $25.00 or more (pre-tax). Stacks with manufacturer coupons and sales on food, cleaning supplies, and paper products.",
    "storeId": "store-dollargeneral",
    "storeName": "Dollar General",
    "storeLogo": "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "dollargeneral.com",
    "dealType": "SPEND_X_GET_Y",
    "discountDisplay": "$5 OFF $25 (Stacks with coupons)",
    "category": "Household & Cleaning",
    "subcategory": "General Merchandise",
    "retailerCategory": "GENERAL RETAIL",
    "targetUrl": "https://www.dollargeneral.com/coupons",
    "directMerchantUrl": "https://www.dollargeneral.com/coupons",
    "isAffiliateLink": false,
    "channel": "IN_STORE",
    "geoAvailabilityText": "Valid at all 19,000+ Dollar General stores nationwide",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 25,
    "currentPrice": 20,
    "estimatedFinalPrice": 15,
    "estimatedSavingsDollar": 10,
    "estimatedSavingsPercent": 40,
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "DG Digital Coupons",
    "loyaltyActionText": "Clip the \"$5 OFF $25\" coupon in the DG App and enter your phone number at the pin pad.",
    "stacking": {
      "isStackable": true,
      "originalPrice": 25,
      "actualCheckoutPrice": 15,
      "estimatedEffectivePrice": 15,
      "totalSaved": 10,
      "totalSavedPercentage": 40,
      "components": [
        {
          "title": "$5 OFF $25 DG Digital Store Coupon",
          "type": "store_coupon",
          "discountAmount": 5,
          "permitted": true,
          "confidence": 100
        },
        {
          "title": "Tide / Gain / Gain Fabric Softener Clip Coupons",
          "type": "mfr_coupon",
          "discountAmount": 5,
          "permitted": true,
          "confidence": 95
        }
      ]
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-09-13T03:12:38.310Z",
      "lastSuccessful": "2026-09-13T03:12:38.310Z",
      "method": "official_api_feed",
      "source": "Dollar General Official Digital System",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 0,
      "lastUserConfirmedAgo": "6 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-09-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 99,
      "label": "Valid Saturday Only",
      "isExpiringSoon": false,
      "isExpired": false
    },
    "createdAt": "2026-09-13T03:12:38.310Z",
    "popularityCount": 0,
    "tags": [
      "dollar general",
      "dg coupons",
      "5 off 25",
      "household",
      "groceries",
      "cleaning",
      "saturday coupon"
    ],
    "isFeatured": true
  },
  {
    "id": "deal-costco-kirkland-paper-towels",
    "title": "Kirkland Signature Create-a-Size Paper Towels (12 Rolls, 160 Sheets/Roll)",
    "description": "Monthly Warehouse Member Savings: Kirkland Signature ultra-absorbent 2-ply paper towels on instant manufacturer markdown for $19.99 ($3.50 instant coupon auto-deducted at register).",
    "storeId": "store-costco",
    "storeName": "Costco Wholesale",
    "storeLogo": "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "costco.com",
    "dealType": "MEMBER_PRICE",
    "discountDisplay": "$3.50 Instant Savings ($19.99)",
    "category": "Household & Cleaning",
    "subcategory": "Bulk Paper Products",
    "retailerCategory": "GROCERY",
    "targetUrl": "https://www.costco.com/paper-towels.html",
    "directMerchantUrl": "https://www.costco.com/paper-towels.html",
    "isAffiliateLink": false,
    "channel": "IN_STORE",
    "geoAvailabilityText": "Available at all US Costco Warehouses with active membership",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 23.49,
    "currentPrice": 19.99,
    "estimatedFinalPrice": 19.99,
    "estimatedSavingsDollar": 3.5,
    "estimatedSavingsPercent": 14.9,
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "Costco Membership",
    "loyaltyActionText": "Requires active Costco membership card. Instant savings automatically applied at checkout.",
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-09-13T03:12:38.311Z",
      "lastSuccessful": "2026-09-13T03:12:38.311Z",
      "method": "official_api_feed",
      "source": "Costco Member Savings Book Feed",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 0,
      "lastUserConfirmedAgo": "10 minutes ago",
      "verificationAgeHours": 0.15,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-09-27T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 99,
      "label": "Monthly Member Savings Book",
      "isExpiringSoon": false,
      "isExpired": false
    },
    "createdAt": "2026-09-13T03:12:38.311Z",
    "popularityCount": 0,
    "tags": [
      "costco",
      "kirkland",
      "paper towels",
      "bulk",
      "wholesale",
      "grocery",
      "household",
      "member savings"
    ]
  },
  {
    "id": "deal-aldi-fresh-berries-weekly",
    "title": "Fresh Strawberries (1 lb) & Blueberries (Pint) - ALDI Weekly Fresh Produce Drop",
    "description": "ALDI Weekly Produce Special: 1lb organic fresh California strawberries for $1.49 (Reg $3.49) and 1 pint fresh blueberries for $1.89. No coupons or loyalty card needed.",
    "storeId": "store-aldi",
    "storeName": "ALDI",
    "storeLogo": "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "aldi.us",
    "dealType": "WEEKLY_AD",
    "discountDisplay": "$1.49 / lb Strawberries (57% Off)",
    "category": "Groceries & Food",
    "subcategory": "Fresh Produce",
    "retailerCategory": "GROCERY",
    "targetUrl": "https://www.aldi.us/weekly-specials/our-weekly-ads/",
    "directMerchantUrl": "https://www.aldi.us/weekly-specials/our-weekly-ads/",
    "isAffiliateLink": false,
    "channel": "IN_STORE",
    "geoAvailabilityText": "Available at all ALDI US store locations",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 3.49,
    "currentPrice": 1.49,
    "estimatedFinalPrice": 1.49,
    "estimatedSavingsDollar": 2,
    "estimatedSavingsPercent": 57.3,
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": false,
    "weeklyAd": {
      "circularName": "ALDI Weekly Fresh Ad",
      "startDate": "2026-08-30",
      "endDate": "2026-09-05",
      "pageNumber": 1,
      "featuredCategory": "Fresh Produce of the Week",
      "inStoreOnly": true,
      "unitPriceComparison": "$1.49/lb vs $3.49/lb national grocery chain average"
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-09-13T03:12:38.311Z",
      "lastSuccessful": "2026-09-13T03:12:38.311Z",
      "method": "official_api_feed",
      "source": "ALDI Official Weekly Fresh Circular",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 0,
      "lastUserConfirmedAgo": "4 minutes ago",
      "verificationAgeHours": 0.08,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-09-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 99,
      "label": "Weekly Ad (Ends Tuesday/Wednesday)",
      "isExpiringSoon": false,
      "isExpired": false
    },
    "createdAt": "2026-09-13T03:12:38.311Z",
    "popularityCount": 0,
    "tags": [
      "aldi",
      "groceries",
      "strawberries",
      "fruit",
      "produce",
      "weekly ad",
      "food"
    ],
    "isFeatured": true
  },
  {
    "id": "deal-cvs-gain-4prod-nov29",
    "title": "Gain Laundry Bundle (4 Items): $19.96 total ($4.99 each) after $10 Coupons & $10 ExtraBucks",
    "description": "Buy 4 Gain laundry items at $9.99 each ($39.96 total): Fireworks Beads, Flings and 2x Liquid. Clip the $5 beads, $3 flings and $2 liquid digitals ($10 off) to pay $29.96 at register. You earn $10 ExtraBucks (Spend $30 Get $10, limit 1) — net $19.96 total, $4.99 each.",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "SPEND_X_GET_Y",
    "discountDisplay": "$19.96 for 4 ($4.99 ea)",
    "category": "Household & Cleaning",
    "subcategory": "Laundry & Dish",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/household/laundry",
    "directMerchantUrl": "https://www.cvs.com/shop/household/laundry",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 39.96,
    "currentPrice": 39.96,
    "outOfPocketPrice": 29.96,
    "estimatedFinalPrice": 19.96,
    "estimatedSavingsDollar": 20,
    "estimatedSavingsPercent": 50.1,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "Gain Fireworks In-Wash Scent Beads (10.7-12.2 oz) + Gain Flings (31 ct) + 2x Gain Liquid Laundry Detergent (60 oz)",
      "quantityRequired": 4,
      "regularUnitPrice": 9.99,
      "regularTotalPrice": 39.96,
      "saleUnitPrice": 9.99,
      "saleTotalPrice": 39.96,
      "salePromotionType": "SALE_PRICE",
      "coupons": [
        {
          "title": "$5.00 off Gain Fireworks In-Wash Scent Beads Digital Manufacturer Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 5,
          "clipRequired": true,
          "source": "CVS App Send to Card",
          "restrictions": "Limit 1 coupon per purchase"
        },
        {
          "title": "$3.00 off Gain Flings Laundry Detergent 31 ct Digital Manufacturer Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 3,
          "clipRequired": true,
          "source": "CVS App Send to Card",
          "restrictions": "Limit 1 coupon per purchase"
        },
        {
          "title": "$2.00 off Gain Liquid Laundry Detergent 60 oz Digital Manufacturer Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 2,
          "clipRequired": true,
          "source": "CVS App Send to Card",
          "restrictions": "Limit 1 coupon per purchase"
        }
      ],
      "totalCouponsDiscount": 10,
      "outOfPocketToday": 29.96,
      "rewardsEarned": [
        {
          "name": "$10.00 CVS ExtraBucks Rewards (Spend $30 Get $10)",
          "type": "EXTRABUCKS",
          "amount": 10,
          "timing": "EARNED_FOR_NEXT_TRANSACTION",
          "expirationDays": 14,
          "rollingAllowed": true
        }
      ],
      "totalRewardsEarned": 10,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 19.96,
      "effectiveNetPerUnit": 4.99,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0,
      "transactionScenario": {
        "thresholdType": "SPEND",
        "thresholdAmount": 30,
        "currentProgress": 39.96,
        "optimalQuantity": 4,
        "savingsExplanation": "Reach $30 qualifying spend before coupons to trigger $10 in rewards."
      },
      "rollingRewardScenario": {
        "transaction1": {
          "title": "Transaction 1: Gain Fireworks In-Wash Scent Beads (10.7-12.2 oz) + Gain Flings (31 ct) + 2x Gain Liquid Laundry Detergent (60 oz)",
          "items": "4x qualifying items",
          "retailPrice": 39.96,
          "couponsApplied": 10,
          "payToday": 29.96,
          "earnRewards": 10,
          "rewardName": "$10.00 CVS ExtraBucks",
          "instructions": "Pay $29.96 at the register. Your receipt will print $10.00 in ExtraBucks immediately."
        },
        "transaction2": {
          "title": "Transaction 2: Roll into Next Item (e.g. Shampoo or Groceries)",
          "items": "Second transaction items (valued at $11.00+)",
          "retailPrice": 12,
          "rollRewardUsed": 10,
          "additionalCoupons": 1,
          "finalPayToday": 1,
          "netEffectiveBoth": 20.96,
          "instructions": "Scan the $10.00 ExtraBucks earned from Transaction 1 to pay for Transaction 2, reducing your out-of-pocket to near $0!"
        }
      }
    },
    "stacking": {
      "isStackable": true,
      "originalPrice": 39.96,
      "currentSalePrice": 39.96,
      "actualCheckoutPrice": 29.96,
      "estimatedEffectivePrice": 19.96,
      "totalSaved": 20,
      "totalSavedPercentage": 50.1,
      "components": [
        {
          "title": "$5.00 off Gain Fireworks In-Wash Scent Beads Digital Manufacturer Coupon",
          "type": "mfr_coupon",
          "discountAmount": 5,
          "description": "CVS App Send to Card • Limit 1 coupon per purchase",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$3.00 off Gain Flings Laundry Detergent 31 ct Digital Manufacturer Coupon",
          "type": "mfr_coupon",
          "discountAmount": 3,
          "description": "CVS App Send to Card • Limit 1 coupon per purchase",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$2.00 off Gain Liquid Laundry Detergent 60 oz Digital Manufacturer Coupon",
          "type": "mfr_coupon",
          "discountAmount": 2,
          "description": "CVS App Send to Card • Limit 1 coupon per purchase",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$10.00 CVS ExtraBucks Rewards (Spend $30 Get $10)",
          "type": "rebate",
          "discountAmount": 10,
          "description": "Store reward earned (EARNED FOR NEXT TRANSACTION)",
          "permitted": true,
          "confidence": 99
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "P&G Household Event: Spend $30 Get $10 ExtraBucks",
      "inStoreOnly": false
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "P&G Household Event: Spend $30 Get $10 ExtraBucks",
      "inStoreOnly": false
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-11-29T00:00:00Z",
      "lastSuccessful": "2026-11-29T00:00:00Z",
      "method": "official_api_feed",
      "source": "Krazy Coupon Lady / Southern Savers — CVS ad Nov 29–Dec 5, 2026",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-12-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 98,
      "label": "Weekly Ad (Ends Dec 5, 2026)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 39.96,
      "originalPrice": 39.96,
      "lowestObserved": 19.96,
      "highestObserved": 39.96,
      "typicalHistoricalPrice": 35.96,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "EXCELLENT_DEAL",
      "verdictReason": "Legitimate stacked deal: regular retail $39.96 dropped to $29.96 at register, then receiving $10.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 39.96,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-11-29",
          "price": 19.96,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "Clip the digital coupons: $5.00 off Gain Fireworks In-Wash Scent Beads Digital Manufacturer Coupon, $3.00 off Gain Flings Laundry Detergent 31 ct Digital Manufacturer Coupon, $2.00 off Gain Liquid Laundry Detergent 60 oz Digital Manufacturer Coupon.",
      "Add 4x qualifying item(s) to your cart.",
      "Pay $29.96 at the register or online checkout.",
      "Your receipt will print $10.00 in ExtraBucks immediately."
    ],
    "createdAt": "2026-11-29T00:00:00Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "gain",
      "laundry",
      "extrabucks",
      "spend 30 get 10",
      "household",
      "digital coupon"
    ],
    "isFeatured": true
  },
  {
    "id": "deal-cvs-softsoap-bodywash-nov29",
    "title": "Softsoap Body Wash (2-Pack): $3.50 total ($1.75 each) after $3.50 Coupon & $3 ExtraBucks",
    "description": "Buy 2 Softsoap or Irish Spring Body Wash (20 oz) at 2 for $10.00. Clip the $3.50/2 digital manufacturer coupon to pay $6.50 at register. You earn $3.00 ExtraBucks (limit 1) — net $3.50 total, $1.75 each.",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "EXTRABUCKS",
    "discountDisplay": "$3.50 for 2 ($1.75 ea)",
    "category": "Health & Pharmacy",
    "subcategory": "Bath & Body",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/personal-care/bath-body",
    "directMerchantUrl": "https://www.cvs.com/shop/personal-care/bath-body",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 10,
    "currentPrice": 10,
    "outOfPocketPrice": 6.5,
    "estimatedFinalPrice": 3.5,
    "estimatedSavingsDollar": 6.5,
    "estimatedSavingsPercent": 65,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "2x Softsoap or Irish Spring Body Wash (20 oz)",
      "quantityRequired": 2,
      "regularUnitPrice": 5,
      "regularTotalPrice": 10,
      "saleUnitPrice": 5,
      "saleTotalPrice": 10,
      "salePromotionType": "SALE_PRICE",
      "coupons": [
        {
          "title": "$3.50 off 2 Softsoap or Irish Spring Body Wash Digital Manufacturer Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 3.5,
          "clipRequired": true,
          "source": "CVS App Send to Card",
          "restrictions": "Limit 1 coupon per 2 items"
        }
      ],
      "totalCouponsDiscount": 3.5,
      "outOfPocketToday": 6.5,
      "rewardsEarned": [
        {
          "name": "$3.00 CVS ExtraBucks Rewards (Buy 2 Get $3)",
          "type": "EXTRABUCKS",
          "amount": 3,
          "timing": "EARNED_FOR_NEXT_TRANSACTION",
          "expirationDays": 14,
          "rollingAllowed": true
        }
      ],
      "totalRewardsEarned": 3,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 3.5,
      "effectiveNetPerUnit": 1.75,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0,
      "transactionScenario": {
        "thresholdType": "QUANTITY",
        "thresholdAmount": 2,
        "currentProgress": 2,
        "optimalQuantity": 2,
        "savingsExplanation": "Buy exactly 2 qualifying items to receive maximum reward."
      },
      "rollingRewardScenario": {
        "transaction1": {
          "title": "Transaction 1: 2x Softsoap or Irish Spring Body Wash (20 oz)",
          "items": "2x qualifying items",
          "retailPrice": 10,
          "couponsApplied": 3.5,
          "payToday": 6.5,
          "earnRewards": 3,
          "rewardName": "$3.00 CVS ExtraBucks",
          "instructions": "Pay $6.50 at the register. Your receipt will print $3.00 in ExtraBucks immediately."
        },
        "transaction2": {
          "title": "Transaction 2: Roll into Next Item (e.g. Shampoo or Groceries)",
          "items": "Second transaction items (valued at $4.00+)",
          "retailPrice": 5,
          "rollRewardUsed": 3,
          "additionalCoupons": 1,
          "finalPayToday": 1,
          "netEffectiveBoth": 4.5,
          "instructions": "Scan the $3.00 ExtraBucks earned from Transaction 1 to pay for Transaction 2, reducing your out-of-pocket to near $0!"
        }
      }
    },
    "stacking": {
      "isStackable": true,
      "originalPrice": 10,
      "currentSalePrice": 10,
      "actualCheckoutPrice": 6.5,
      "estimatedEffectivePrice": 3.5,
      "totalSaved": 6.5,
      "totalSavedPercentage": 65,
      "components": [
        {
          "title": "$3.50 off 2 Softsoap or Irish Spring Body Wash Digital Manufacturer Coupon",
          "type": "mfr_coupon",
          "discountAmount": 3.5,
          "description": "CVS App Send to Card • Limit 1 coupon per 2 items",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$3.00 CVS ExtraBucks Rewards (Buy 2 Get $3)",
          "type": "rebate",
          "discountAmount": 3,
          "description": "Store reward earned (EARNED FOR NEXT TRANSACTION)",
          "permitted": true,
          "confidence": 99
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Personal Care: Buy 2 Get $3 ExtraBucks",
      "inStoreOnly": false
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Personal Care: Buy 2 Get $3 ExtraBucks",
      "inStoreOnly": false
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-11-29T00:00:00Z",
      "lastSuccessful": "2026-11-29T00:00:00Z",
      "method": "official_api_feed",
      "source": "Krazy Coupon Lady / Southern Savers — CVS ad Nov 29–Dec 5, 2026",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-12-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 98,
      "label": "Weekly Ad (Ends Dec 5, 2026)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 10,
      "originalPrice": 10,
      "lowestObserved": 3.5,
      "highestObserved": 10,
      "typicalHistoricalPrice": 9,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "EXCELLENT_DEAL",
      "verdictReason": "Legitimate stacked deal: regular retail $10.00 dropped to $6.50 at register, then receiving $3.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 10,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-11-29",
          "price": 3.5,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "Clip the digital coupons: $3.50 off 2 Softsoap or Irish Spring Body Wash Digital Manufacturer Coupon.",
      "Add 2x qualifying item(s) to your cart.",
      "Pay $6.50 at the register or online checkout.",
      "Your receipt will print $3.00 in ExtraBucks immediately."
    ],
    "createdAt": "2026-11-29T00:00:00Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "softsoap",
      "body wash",
      "extrabucks",
      "digital coupon"
    ]
  },
  {
    "id": "deal-cvs-nivea-bodywash-nov29",
    "title": "Nivea Body Wash (2-Pack): $2.98 total ($1.49 each) after Coupons & $5 ExtraBucks",
    "description": "Buy 2 Nivea Men Sensitive Body Wash (16.9 oz) at $5.99 each ($11.98 total). Clip two $2.00 digital coupons to pay $7.98 at register. You earn $5.00 ExtraBucks (WYB $10, limit 1) — net $2.98 total, $1.49 each.",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "EXTRABUCKS",
    "discountDisplay": "$2.98 for 2 ($1.49 ea)",
    "category": "Health & Pharmacy",
    "subcategory": "Bath & Body",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/personal-care/bath-body",
    "directMerchantUrl": "https://www.cvs.com/shop/personal-care/bath-body",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 11.98,
    "currentPrice": 11.98,
    "outOfPocketPrice": 7.98,
    "estimatedFinalPrice": 2.98,
    "estimatedSavingsDollar": 9,
    "estimatedSavingsPercent": 75.1,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "2x Nivea Men Sensitive Body Wash (16.9 oz)",
      "quantityRequired": 2,
      "regularUnitPrice": 5.99,
      "regularTotalPrice": 11.98,
      "saleUnitPrice": 5.99,
      "saleTotalPrice": 11.98,
      "salePromotionType": "SALE_PRICE",
      "coupons": [
        {
          "title": "$2.00 off Nivea Women’s or Men’s Body Wash Digital Manufacturer Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 2,
          "clipRequired": true,
          "source": "CVS App Send to Card",
          "restrictions": "Limit 1 coupon per purchase"
        },
        {
          "title": "$2.00 off Nivea Women’s or Men’s Body Wash Printable Manufacturer Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 2,
          "clipRequired": true,
          "source": "Coupons.com Printable",
          "restrictions": "Limit 1 coupon per purchase"
        }
      ],
      "totalCouponsDiscount": 4,
      "outOfPocketToday": 7.98,
      "rewardsEarned": [
        {
          "name": "$5.00 CVS ExtraBucks Rewards (WYB $10 Nivea Body Wash)",
          "type": "EXTRABUCKS",
          "amount": 5,
          "timing": "EARNED_FOR_NEXT_TRANSACTION",
          "expirationDays": 14,
          "rollingAllowed": true
        }
      ],
      "totalRewardsEarned": 5,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 2.98,
      "effectiveNetPerUnit": 1.49,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0,
      "transactionScenario": {
        "thresholdType": "SPEND",
        "thresholdAmount": 10,
        "currentProgress": 11.98,
        "optimalQuantity": 2,
        "savingsExplanation": "Reach $10 qualifying spend before coupons to trigger $5 in rewards."
      },
      "rollingRewardScenario": {
        "transaction1": {
          "title": "Transaction 1: 2x Nivea Men Sensitive Body Wash (16.9 oz)",
          "items": "2x qualifying items",
          "retailPrice": 11.98,
          "couponsApplied": 4,
          "payToday": 7.98,
          "earnRewards": 5,
          "rewardName": "$5.00 CVS ExtraBucks",
          "instructions": "Pay $7.98 at the register. Your receipt will print $5.00 in ExtraBucks immediately."
        },
        "transaction2": {
          "title": "Transaction 2: Roll into Next Item (e.g. Shampoo or Groceries)",
          "items": "Second transaction items (valued at $6.00+)",
          "retailPrice": 7,
          "rollRewardUsed": 5,
          "additionalCoupons": 1,
          "finalPayToday": 1,
          "netEffectiveBoth": 3.98,
          "instructions": "Scan the $5.00 ExtraBucks earned from Transaction 1 to pay for Transaction 2, reducing your out-of-pocket to near $0!"
        }
      }
    },
    "stacking": {
      "isStackable": true,
      "originalPrice": 11.98,
      "currentSalePrice": 11.98,
      "actualCheckoutPrice": 7.98,
      "estimatedEffectivePrice": 2.98,
      "totalSaved": 9,
      "totalSavedPercentage": 75.1,
      "components": [
        {
          "title": "$2.00 off Nivea Women’s or Men’s Body Wash Digital Manufacturer Coupon",
          "type": "mfr_coupon",
          "discountAmount": 2,
          "description": "CVS App Send to Card • Limit 1 coupon per purchase",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$2.00 off Nivea Women’s or Men’s Body Wash Printable Manufacturer Coupon",
          "type": "mfr_coupon",
          "discountAmount": 2,
          "description": "Coupons.com Printable • Limit 1 coupon per purchase",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$5.00 CVS ExtraBucks Rewards (WYB $10 Nivea Body Wash)",
          "type": "rebate",
          "discountAmount": 5,
          "description": "Store reward earned (EARNED FOR NEXT TRANSACTION)",
          "permitted": true,
          "confidence": 99
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Personal Care: $5 ExtraBucks WYB $10",
      "inStoreOnly": false
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Personal Care: $5 ExtraBucks WYB $10",
      "inStoreOnly": false
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-11-29T00:00:00Z",
      "lastSuccessful": "2026-11-29T00:00:00Z",
      "method": "official_api_feed",
      "source": "Krazy Coupon Lady / Southern Savers — CVS ad Nov 29–Dec 5, 2026",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-12-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 98,
      "label": "Weekly Ad (Ends Dec 5, 2026)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 11.98,
      "originalPrice": 11.98,
      "lowestObserved": 2.98,
      "highestObserved": 11.98,
      "typicalHistoricalPrice": 10.78,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "EXCELLENT_DEAL",
      "verdictReason": "Legitimate stacked deal: regular retail $11.98 dropped to $7.98 at register, then receiving $5.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 11.98,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-11-29",
          "price": 2.98,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "Clip the digital coupons: $2.00 off Nivea Women’s or Men’s Body Wash Digital Manufacturer Coupon, $2.00 off Nivea Women’s or Men’s Body Wash Printable Manufacturer Coupon.",
      "Add 2x qualifying item(s) to your cart.",
      "Pay $7.98 at the register or online checkout.",
      "Your receipt will print $5.00 in ExtraBucks immediately."
    ],
    "createdAt": "2026-11-29T00:00:00Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "nivea",
      "body wash",
      "extrabucks",
      "digital coupon"
    ]
  },
  {
    "id": "deal-cvs-crest-3dwhite-3pack-nov29",
    "title": "Crest 3D White Toothpaste (3-Pack): $4.97 total ($1.66 each) after $5 Coupon & $5 ExtraBucks",
    "description": "Buy 3 Crest 3D White, Scope, Pro-Health or Clean Breath Toothpaste at $4.99 each ($14.97 total). Clip the $5.00/3 digital manufacturer coupon to pay $9.97 at register. You earn $5.00 ExtraBucks (limit 1) — net $4.97 total, $1.66 each.",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "EXTRABUCKS",
    "discountDisplay": "$4.97 for 3 ($1.66 ea)",
    "category": "Health & Pharmacy",
    "subcategory": "Oral Care",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/personal-care/oral-care",
    "directMerchantUrl": "https://www.cvs.com/shop/personal-care/oral-care",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 16.77,
    "currentPrice": 14.97,
    "outOfPocketPrice": 9.97,
    "estimatedFinalPrice": 4.97,
    "estimatedSavingsDollar": 11.8,
    "estimatedSavingsPercent": 70.4,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "3x Crest 3D White, Scope, Pro-Health or Clean Breath Toothpaste (3-3.3 oz)",
      "quantityRequired": 3,
      "regularUnitPrice": 5.59,
      "regularTotalPrice": 16.77,
      "saleUnitPrice": 4.99,
      "saleTotalPrice": 14.97,
      "salePromotionType": "SALE_PRICE",
      "coupons": [
        {
          "title": "$5.00 off 3 Crest Toothpaste Digital Manufacturer Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 5,
          "clipRequired": true,
          "source": "CVS App Send to Card",
          "restrictions": "Limit 1 coupon per 3 items"
        }
      ],
      "totalCouponsDiscount": 5,
      "outOfPocketToday": 9.97,
      "rewardsEarned": [
        {
          "name": "$5.00 CVS ExtraBucks Rewards (WYB 3 Crest Toothpaste)",
          "type": "EXTRABUCKS",
          "amount": 5,
          "timing": "EARNED_FOR_NEXT_TRANSACTION",
          "expirationDays": 14,
          "rollingAllowed": true
        }
      ],
      "totalRewardsEarned": 5,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 4.97,
      "effectiveNetPerUnit": 1.66,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0,
      "transactionScenario": {
        "thresholdType": "QUANTITY",
        "thresholdAmount": 3,
        "currentProgress": 3,
        "optimalQuantity": 3,
        "savingsExplanation": "Buy exactly 3 qualifying items to receive maximum reward."
      },
      "rollingRewardScenario": {
        "transaction1": {
          "title": "Transaction 1: 3x Crest 3D White, Scope, Pro-Health or Clean Breath Toothpaste (3-3.3 oz)",
          "items": "3x qualifying items",
          "retailPrice": 14.97,
          "couponsApplied": 5,
          "payToday": 9.97,
          "earnRewards": 5,
          "rewardName": "$5.00 CVS ExtraBucks",
          "instructions": "Pay $9.97 at the register. Your receipt will print $5.00 in ExtraBucks immediately."
        },
        "transaction2": {
          "title": "Transaction 2: Roll into Next Item (e.g. Shampoo or Groceries)",
          "items": "Second transaction items (valued at $6.00+)",
          "retailPrice": 7,
          "rollRewardUsed": 5,
          "additionalCoupons": 1,
          "finalPayToday": 1,
          "netEffectiveBoth": 5.97,
          "instructions": "Scan the $5.00 ExtraBucks earned from Transaction 1 to pay for Transaction 2, reducing your out-of-pocket to near $0!"
        }
      }
    },
    "stacking": {
      "isStackable": true,
      "originalPrice": 16.77,
      "currentSalePrice": 14.97,
      "actualCheckoutPrice": 9.97,
      "estimatedEffectivePrice": 4.97,
      "totalSaved": 11.8,
      "totalSavedPercentage": 70.4,
      "components": [
        {
          "title": "Store Sale Markdown",
          "type": "sale",
          "discountAmount": 1.8,
          "permitted": true,
          "confidence": 100
        },
        {
          "title": "$5.00 off 3 Crest Toothpaste Digital Manufacturer Coupon",
          "type": "mfr_coupon",
          "discountAmount": 5,
          "description": "CVS App Send to Card • Limit 1 coupon per 3 items",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$5.00 CVS ExtraBucks Rewards (WYB 3 Crest Toothpaste)",
          "type": "rebate",
          "discountAmount": 5,
          "description": "Store reward earned (EARNED FOR NEXT TRANSACTION)",
          "permitted": true,
          "confidence": 99
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Oral Care: $5 ExtraBucks WYB 3",
      "inStoreOnly": false,
      "unitPriceComparison": "$1.66 each vs $5.59 regular price"
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Oral Care: $5 ExtraBucks WYB 3",
      "inStoreOnly": false,
      "unitPriceComparison": "$1.66 each vs $5.59 regular price"
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-11-29T00:00:00Z",
      "lastSuccessful": "2026-11-29T00:00:00Z",
      "method": "official_api_feed",
      "source": "Krazy Coupon Lady / Southern Savers — CVS ad Nov 29–Dec 5, 2026",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-12-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 98,
      "label": "Weekly Ad (Ends Dec 5, 2026)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 14.97,
      "originalPrice": 16.77,
      "lowestObserved": 4.97,
      "highestObserved": 16.77,
      "typicalHistoricalPrice": 15.09,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "EXCELLENT_DEAL",
      "verdictReason": "Legitimate stacked deal: regular retail $16.77 dropped to $9.97 at register, then receiving $5.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 16.77,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-11-29",
          "price": 4.97,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "Clip the digital coupons: $5.00 off 3 Crest Toothpaste Digital Manufacturer Coupon.",
      "Add 3x qualifying item(s) to your cart.",
      "Pay $9.97 at the register or online checkout.",
      "Your receipt will print $5.00 in ExtraBucks immediately."
    ],
    "createdAt": "2026-11-29T00:00:00Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "crest",
      "toothpaste",
      "extrabucks",
      "oral care",
      "digital coupon"
    ],
    "isFeatured": true
  },
  {
    "id": "deal-cvs-bounty-charmin-nov29",
    "title": "Bounty Paper Towels + Charmin Toilet Paper: $15.98 total ($7.99 each) after $4 Coupons & $10 ExtraBucks",
    "description": "Buy Charmin Ultra 12 Mega Rolls and Bounty 6 Double Rolls at $14.99 each ($29.98 total). Clip the $2.00 Charmin and $2.00 Bounty digitals to pay $25.98 at register. You earn $10.00 ExtraBucks (Spend $30 Get $10 P&G, limit 1) — net $15.98 total, $7.99 each.",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "SPEND_X_GET_Y",
    "discountDisplay": "$15.98 for 2 ($7.99 ea)",
    "category": "Household & Cleaning",
    "subcategory": "Paper Products",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/household/paper-plastic",
    "directMerchantUrl": "https://www.cvs.com/shop/household/paper-plastic",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 29.98,
    "currentPrice": 29.98,
    "outOfPocketPrice": 25.98,
    "estimatedFinalPrice": 15.98,
    "estimatedSavingsDollar": 14,
    "estimatedSavingsPercent": 46.7,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "Charmin Ultra 12 Mega Rolls Toilet Paper + Bounty 6 Double Rolls Paper Towels",
      "quantityRequired": 2,
      "regularUnitPrice": 14.99,
      "regularTotalPrice": 29.98,
      "saleUnitPrice": 14.99,
      "saleTotalPrice": 29.98,
      "salePromotionType": "SALE_PRICE",
      "coupons": [
        {
          "title": "$2.00 off Charmin Ultra Toilet Paper Digital Manufacturer Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 2,
          "clipRequired": true,
          "source": "CVS App Send to Card",
          "restrictions": "Limit 1 coupon per purchase"
        },
        {
          "title": "$2.00 off Bounty Paper Towel Product Digital Manufacturer Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 2,
          "clipRequired": true,
          "source": "CVS App Send to Card",
          "restrictions": "Limit 1 coupon per purchase"
        }
      ],
      "totalCouponsDiscount": 4,
      "outOfPocketToday": 25.98,
      "rewardsEarned": [
        {
          "name": "$10.00 CVS ExtraBucks Rewards (Spend $30 Get $10)",
          "type": "EXTRABUCKS",
          "amount": 10,
          "timing": "EARNED_FOR_NEXT_TRANSACTION",
          "expirationDays": 14,
          "rollingAllowed": true
        }
      ],
      "totalRewardsEarned": 10,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 15.98,
      "effectiveNetPerUnit": 7.99,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0,
      "transactionScenario": {
        "thresholdType": "SPEND",
        "thresholdAmount": 30,
        "currentProgress": 29.98,
        "optimalQuantity": 2,
        "savingsExplanation": "Reach $30 qualifying spend before coupons to trigger $10 in rewards."
      },
      "rollingRewardScenario": {
        "transaction1": {
          "title": "Transaction 1: Charmin Ultra 12 Mega Rolls Toilet Paper + Bounty 6 Double Rolls Paper Towels",
          "items": "2x qualifying items",
          "retailPrice": 29.98,
          "couponsApplied": 4,
          "payToday": 25.98,
          "earnRewards": 10,
          "rewardName": "$10.00 CVS ExtraBucks",
          "instructions": "Pay $25.98 at the register. Your receipt will print $10.00 in ExtraBucks immediately."
        },
        "transaction2": {
          "title": "Transaction 2: Roll into Next Item (e.g. Shampoo or Groceries)",
          "items": "Second transaction items (valued at $11.00+)",
          "retailPrice": 12,
          "rollRewardUsed": 10,
          "additionalCoupons": 1,
          "finalPayToday": 1,
          "netEffectiveBoth": 16.98,
          "instructions": "Scan the $10.00 ExtraBucks earned from Transaction 1 to pay for Transaction 2, reducing your out-of-pocket to near $0!"
        }
      }
    },
    "stacking": {
      "isStackable": true,
      "originalPrice": 29.98,
      "currentSalePrice": 29.98,
      "actualCheckoutPrice": 25.98,
      "estimatedEffectivePrice": 15.98,
      "totalSaved": 14,
      "totalSavedPercentage": 46.7,
      "components": [
        {
          "title": "$2.00 off Charmin Ultra Toilet Paper Digital Manufacturer Coupon",
          "type": "mfr_coupon",
          "discountAmount": 2,
          "description": "CVS App Send to Card • Limit 1 coupon per purchase",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$2.00 off Bounty Paper Towel Product Digital Manufacturer Coupon",
          "type": "mfr_coupon",
          "discountAmount": 2,
          "description": "CVS App Send to Card • Limit 1 coupon per purchase",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$10.00 CVS ExtraBucks Rewards (Spend $30 Get $10)",
          "type": "rebate",
          "discountAmount": 10,
          "description": "Store reward earned (EARNED FOR NEXT TRANSACTION)",
          "permitted": true,
          "confidence": 99
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "P&G Household Event: Spend $30 Get $10 ExtraBucks",
      "inStoreOnly": false
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "P&G Household Event: Spend $30 Get $10 ExtraBucks",
      "inStoreOnly": false
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-11-29T00:00:00Z",
      "lastSuccessful": "2026-11-29T00:00:00Z",
      "method": "official_api_feed",
      "source": "Krazy Coupon Lady / Southern Savers — CVS ad Nov 29–Dec 5, 2026",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-12-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 98,
      "label": "Weekly Ad (Ends Dec 5, 2026)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 29.98,
      "originalPrice": 29.98,
      "lowestObserved": 15.98,
      "highestObserved": 29.98,
      "typicalHistoricalPrice": 26.98,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "EXCELLENT_DEAL",
      "verdictReason": "Legitimate stacked deal: regular retail $29.98 dropped to $25.98 at register, then receiving $10.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 29.98,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-11-29",
          "price": 15.98,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "Clip the digital coupons: $2.00 off Charmin Ultra Toilet Paper Digital Manufacturer Coupon, $2.00 off Bounty Paper Towel Product Digital Manufacturer Coupon.",
      "Add 2x qualifying item(s) to your cart.",
      "Pay $25.98 at the register or online checkout.",
      "Your receipt will print $10.00 in ExtraBucks immediately."
    ],
    "createdAt": "2026-11-29T00:00:00Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "bounty",
      "charmin",
      "paper towels",
      "toilet paper",
      "extrabucks",
      "spend 30 get 10",
      "household",
      "digital coupon"
    ]
  },
  {
    "id": "deal-cvs-quaker-cereal-nov29",
    "title": "Quaker Ready to Eat Cereal: $1.99 (Weekly Sale)",
    "description": "Quaker Ready to Eat Cereals on sale for $1.99 in the CVS weekly ad (Nov 29–Dec 5, 2026). No coupon or ExtraBucks on this one — just the shelf sale price.",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "WEEKLY_AD",
    "discountDisplay": "$1.99 (0% Off)",
    "category": "Groceries & Food",
    "subcategory": "Breakfast & Cereal",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/grocery/breakfast-cereal",
    "directMerchantUrl": "https://www.cvs.com/shop/grocery/breakfast-cereal",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 1.99,
    "currentPrice": 1.99,
    "outOfPocketPrice": 1.99,
    "estimatedFinalPrice": 1.99,
    "estimatedSavingsDollar": 0,
    "estimatedSavingsPercent": 0,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "1x Quaker Ready to Eat Cereal (Cap'n Crunch, Life or Oatmeal Squares)",
      "quantityRequired": 1,
      "regularUnitPrice": 1.99,
      "regularTotalPrice": 1.99,
      "saleUnitPrice": 1.99,
      "saleTotalPrice": 1.99,
      "salePromotionType": "SALE_PRICE",
      "coupons": [],
      "totalCouponsDiscount": 0,
      "outOfPocketToday": 1.99,
      "rewardsEarned": [],
      "totalRewardsEarned": 0,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 1.99,
      "effectiveNetPerUnit": 1.99,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0
    },
    "stacking": {
      "isStackable": false,
      "originalPrice": 1.99,
      "currentSalePrice": 1.99,
      "actualCheckoutPrice": 1.99,
      "estimatedEffectivePrice": 1.99,
      "totalSaved": 0,
      "totalSavedPercentage": 0,
      "components": []
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Grocery: $1.99 Cereal Sale",
      "inStoreOnly": false
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Grocery: $1.99 Cereal Sale",
      "inStoreOnly": false
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-11-29T00:00:00Z",
      "lastSuccessful": "2026-11-29T00:00:00Z",
      "method": "official_api_feed",
      "source": "Krazy Coupon Lady / Southern Savers — CVS ad Nov 29–Dec 5, 2026",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-12-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 98,
      "label": "Weekly Ad (Ends Dec 5, 2026)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 1.99,
      "originalPrice": 1.99,
      "lowestObserved": 1.99,
      "highestObserved": 1.99,
      "typicalHistoricalPrice": 1.79,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "EXCELLENT_DEAL",
      "verdictReason": "Legitimate stacked deal: regular retail $1.99 dropped to $1.99 at register, then receiving $0.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 1.99,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-11-29",
          "price": 1.99,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "No clipping required — just scan your ExtraCare card.",
      "Add 1x qualifying item(s) to your cart.",
      "Pay $1.99 at the register or online checkout."
    ],
    "createdAt": "2026-11-29T00:00:00Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "cereal",
      "quaker",
      "breakfast",
      "grocery",
      "weekly ad"
    ]
  },
  {
    "id": "deal-cvs-cottonelle-nov29",
    "title": "Cottonelle Bath Tissue (3-Pack): $21.97 total ($7.32 each) after $8 ExtraBucks",
    "description": "Buy 3 Cottonelle 9 Mega Rolls Bath Tissue at $9.99 each ($29.97 total). No coupon needed — you earn $8.00 ExtraBucks (WYB $25 Kimberly-Clark Paper Products, limit 1), so the net is $21.97 total, $7.32 each.",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "SPEND_X_GET_Y",
    "discountDisplay": "$21.97 for 3 ($7.32 ea)",
    "category": "Household & Cleaning",
    "subcategory": "Paper Products",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/household/paper-plastic",
    "directMerchantUrl": "https://www.cvs.com/shop/household/paper-plastic",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 29.97,
    "currentPrice": 29.97,
    "outOfPocketPrice": 29.97,
    "estimatedFinalPrice": 21.97,
    "estimatedSavingsDollar": 8,
    "estimatedSavingsPercent": 26.7,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "3x Cottonelle 9 Mega Rolls Bath Tissue",
      "quantityRequired": 3,
      "regularUnitPrice": 9.99,
      "regularTotalPrice": 29.97,
      "saleUnitPrice": 9.99,
      "saleTotalPrice": 29.97,
      "salePromotionType": "SALE_PRICE",
      "coupons": [],
      "totalCouponsDiscount": 0,
      "outOfPocketToday": 29.97,
      "rewardsEarned": [
        {
          "name": "$8.00 CVS ExtraBucks Rewards (WYB $25 Kimberly-Clark Paper Products)",
          "type": "EXTRABUCKS",
          "amount": 8,
          "timing": "EARNED_FOR_NEXT_TRANSACTION",
          "expirationDays": 14,
          "rollingAllowed": true
        }
      ],
      "totalRewardsEarned": 8,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 21.97,
      "effectiveNetPerUnit": 7.32,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0,
      "transactionScenario": {
        "thresholdType": "SPEND",
        "thresholdAmount": 25,
        "currentProgress": 29.97,
        "optimalQuantity": 3,
        "savingsExplanation": "Reach $25 qualifying spend before coupons to trigger $8 in rewards."
      },
      "rollingRewardScenario": {
        "transaction1": {
          "title": "Transaction 1: 3x Cottonelle 9 Mega Rolls Bath Tissue",
          "items": "3x qualifying items",
          "retailPrice": 29.97,
          "couponsApplied": 0,
          "payToday": 29.97,
          "earnRewards": 8,
          "rewardName": "$8.00 CVS ExtraBucks",
          "instructions": "Pay $29.97 at the register. Your receipt will print $8.00 in ExtraBucks immediately."
        },
        "transaction2": {
          "title": "Transaction 2: Roll into Next Item (e.g. Shampoo or Groceries)",
          "items": "Second transaction items (valued at $9.00+)",
          "retailPrice": 10,
          "rollRewardUsed": 8,
          "additionalCoupons": 1,
          "finalPayToday": 1,
          "netEffectiveBoth": 22.97,
          "instructions": "Scan the $8.00 ExtraBucks earned from Transaction 1 to pay for Transaction 2, reducing your out-of-pocket to near $0!"
        }
      }
    },
    "stacking": {
      "isStackable": false,
      "originalPrice": 29.97,
      "currentSalePrice": 29.97,
      "actualCheckoutPrice": 29.97,
      "estimatedEffectivePrice": 21.97,
      "totalSaved": 8,
      "totalSavedPercentage": 26.7,
      "components": [
        {
          "title": "$8.00 CVS ExtraBucks Rewards (WYB $25 Kimberly-Clark Paper Products)",
          "type": "rebate",
          "discountAmount": 8,
          "description": "Store reward earned (EARNED FOR NEXT TRANSACTION)",
          "permitted": true,
          "confidence": 99
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Paper Essentials: $8 ExtraBucks WYB $25",
      "inStoreOnly": false
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Paper Essentials: $8 ExtraBucks WYB $25",
      "inStoreOnly": false
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-11-29T00:00:00Z",
      "lastSuccessful": "2026-11-29T00:00:00Z",
      "method": "official_api_feed",
      "source": "Krazy Coupon Lady / Southern Savers — CVS ad Nov 29–Dec 5, 2026",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-12-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 98,
      "label": "Weekly Ad (Ends Dec 5, 2026)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 29.97,
      "originalPrice": 29.97,
      "lowestObserved": 21.97,
      "highestObserved": 29.97,
      "typicalHistoricalPrice": 26.97,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "EXCELLENT_DEAL",
      "verdictReason": "Legitimate stacked deal: regular retail $29.97 dropped to $29.97 at register, then receiving $8.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 29.97,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-11-29",
          "price": 21.97,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "No clipping required — just scan your ExtraCare card.",
      "Add 3x qualifying item(s) to your cart.",
      "Pay $29.97 at the register or online checkout.",
      "Your receipt will print $8.00 in ExtraBucks immediately."
    ],
    "createdAt": "2026-11-29T00:00:00Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "cottonelle",
      "toilet paper",
      "bath tissue",
      "extrabucks",
      "household"
    ]
  },
  {
    "id": "deal-cvs-neutrogena-mascara-nov29",
    "title": "Neutrogena Healthy Volume Mascara: $4.99 after $3 Coupon & $3 ExtraBucks",
    "description": "Buy 1 Neutrogena Healthy Volume Mascara at $10.99. Clip the $3.00 Neutrogena Cosmetics digital coupon to pay $7.99 at register. You earn $3.00 ExtraBucks (WYB $10 Neutrogena Cosmetics, limit 1) — net $4.99.",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "EXTRABUCKS",
    "discountDisplay": "$4.99 (54.6% Off)",
    "category": "Beauty",
    "subcategory": "Cosmetics",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/beauty/makeup",
    "directMerchantUrl": "https://www.cvs.com/shop/beauty/makeup",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 10.99,
    "currentPrice": 10.99,
    "outOfPocketPrice": 7.99,
    "estimatedFinalPrice": 4.99,
    "estimatedSavingsDollar": 6,
    "estimatedSavingsPercent": 54.6,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "1x Neutrogena Healthy Volume Mascara",
      "quantityRequired": 1,
      "regularUnitPrice": 10.99,
      "regularTotalPrice": 10.99,
      "saleUnitPrice": 10.99,
      "saleTotalPrice": 10.99,
      "salePromotionType": "SALE_PRICE",
      "coupons": [
        {
          "title": "$3.00 off Neutrogena Cosmetics Digital Manufacturer Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 3,
          "clipRequired": true,
          "source": "CVS App Send to Card",
          "restrictions": "Limit 1 coupon per purchase"
        }
      ],
      "totalCouponsDiscount": 3,
      "outOfPocketToday": 7.99,
      "rewardsEarned": [
        {
          "name": "$3.00 CVS ExtraBucks Rewards (WYB $10 Neutrogena Cosmetics)",
          "type": "EXTRABUCKS",
          "amount": 3,
          "timing": "EARNED_FOR_NEXT_TRANSACTION",
          "expirationDays": 14,
          "rollingAllowed": true
        }
      ],
      "totalRewardsEarned": 3,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 4.99,
      "effectiveNetPerUnit": 4.99,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0,
      "transactionScenario": {
        "thresholdType": "SPEND",
        "thresholdAmount": 10,
        "currentProgress": 10.99,
        "optimalQuantity": 1,
        "savingsExplanation": "Reach $10 qualifying spend before coupons to trigger $3 in rewards."
      },
      "rollingRewardScenario": {
        "transaction1": {
          "title": "Transaction 1: 1x Neutrogena Healthy Volume Mascara",
          "items": "1x qualifying items",
          "retailPrice": 10.99,
          "couponsApplied": 3,
          "payToday": 7.99,
          "earnRewards": 3,
          "rewardName": "$3.00 CVS ExtraBucks",
          "instructions": "Pay $7.99 at the register. Your receipt will print $3.00 in ExtraBucks immediately."
        },
        "transaction2": {
          "title": "Transaction 2: Roll into Next Item (e.g. Shampoo or Groceries)",
          "items": "Second transaction items (valued at $4.00+)",
          "retailPrice": 5,
          "rollRewardUsed": 3,
          "additionalCoupons": 1,
          "finalPayToday": 1,
          "netEffectiveBoth": 5.99,
          "instructions": "Scan the $3.00 ExtraBucks earned from Transaction 1 to pay for Transaction 2, reducing your out-of-pocket to near $0!"
        }
      }
    },
    "stacking": {
      "isStackable": true,
      "originalPrice": 10.99,
      "currentSalePrice": 10.99,
      "actualCheckoutPrice": 7.99,
      "estimatedEffectivePrice": 4.99,
      "totalSaved": 6,
      "totalSavedPercentage": 54.6,
      "components": [
        {
          "title": "$3.00 off Neutrogena Cosmetics Digital Manufacturer Coupon",
          "type": "mfr_coupon",
          "discountAmount": 3,
          "description": "CVS App Send to Card • Limit 1 coupon per purchase",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$3.00 CVS ExtraBucks Rewards (WYB $10 Neutrogena Cosmetics)",
          "type": "rebate",
          "discountAmount": 3,
          "description": "Store reward earned (EARNED FOR NEXT TRANSACTION)",
          "permitted": true,
          "confidence": 99
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Beauty: $3 ExtraBucks WYB $10",
      "inStoreOnly": false
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Beauty: $3 ExtraBucks WYB $10",
      "inStoreOnly": false
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-11-29T00:00:00Z",
      "lastSuccessful": "2026-11-29T00:00:00Z",
      "method": "official_api_feed",
      "source": "Krazy Coupon Lady / Southern Savers — CVS ad Nov 29–Dec 5, 2026",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-12-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 98,
      "label": "Weekly Ad (Ends Dec 5, 2026)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 10.99,
      "originalPrice": 10.99,
      "lowestObserved": 4.99,
      "highestObserved": 10.99,
      "typicalHistoricalPrice": 9.89,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "EXCELLENT_DEAL",
      "verdictReason": "Legitimate stacked deal: regular retail $10.99 dropped to $7.99 at register, then receiving $3.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 10.99,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-11-29",
          "price": 4.99,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "Clip the digital coupons: $3.00 off Neutrogena Cosmetics Digital Manufacturer Coupon.",
      "Add 1x qualifying item(s) to your cart.",
      "Pay $7.99 at the register or online checkout.",
      "Your receipt will print $3.00 in ExtraBucks immediately."
    ],
    "createdAt": "2026-11-29T00:00:00Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "neutrogena",
      "mascara",
      "extrabucks",
      "beauty",
      "digital coupon"
    ]
  },
  {
    "id": "deal-cvs-venus-comfortglide-nov29",
    "title": "Gillette Venus ComfortGlide Razors (2-Pack): $13.98 total ($6.99 each) after $6 ExtraBucks",
    "description": "Buy 2 Gillette Venus ComfortGlide Freesia Razors at $9.99 each ($19.98 total). No coupon needed — you earn $6.00 ExtraBucks (Buy 2 Get $6, limit 1), so the net is $13.98 total, $6.99 each.",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "EXTRABUCKS",
    "discountDisplay": "$13.98 for 2 ($6.99 ea)",
    "category": "Health & Pharmacy",
    "subcategory": "Shaving & Hair Removal",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/personal-care/shaving",
    "directMerchantUrl": "https://www.cvs.com/shop/personal-care/shaving",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 19.98,
    "currentPrice": 19.98,
    "outOfPocketPrice": 19.98,
    "estimatedFinalPrice": 13.98,
    "estimatedSavingsDollar": 6,
    "estimatedSavingsPercent": 30,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "2x Gillette Venus ComfortGlide Freesia Razors",
      "quantityRequired": 2,
      "regularUnitPrice": 9.99,
      "regularTotalPrice": 19.98,
      "saleUnitPrice": 9.99,
      "saleTotalPrice": 19.98,
      "salePromotionType": "SALE_PRICE",
      "coupons": [],
      "totalCouponsDiscount": 0,
      "outOfPocketToday": 19.98,
      "rewardsEarned": [
        {
          "name": "$6.00 CVS ExtraBucks Rewards (Buy 2 Get $6)",
          "type": "EXTRABUCKS",
          "amount": 6,
          "timing": "EARNED_FOR_NEXT_TRANSACTION",
          "expirationDays": 14,
          "rollingAllowed": true
        }
      ],
      "totalRewardsEarned": 6,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 13.98,
      "effectiveNetPerUnit": 6.99,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0,
      "transactionScenario": {
        "thresholdType": "QUANTITY",
        "thresholdAmount": 2,
        "currentProgress": 2,
        "optimalQuantity": 2,
        "savingsExplanation": "Buy exactly 2 qualifying items to receive maximum reward."
      },
      "rollingRewardScenario": {
        "transaction1": {
          "title": "Transaction 1: 2x Gillette Venus ComfortGlide Freesia Razors",
          "items": "2x qualifying items",
          "retailPrice": 19.98,
          "couponsApplied": 0,
          "payToday": 19.98,
          "earnRewards": 6,
          "rewardName": "$6.00 CVS ExtraBucks",
          "instructions": "Pay $19.98 at the register. Your receipt will print $6.00 in ExtraBucks immediately."
        },
        "transaction2": {
          "title": "Transaction 2: Roll into Next Item (e.g. Shampoo or Groceries)",
          "items": "Second transaction items (valued at $7.00+)",
          "retailPrice": 8,
          "rollRewardUsed": 6,
          "additionalCoupons": 1,
          "finalPayToday": 1,
          "netEffectiveBoth": 14.98,
          "instructions": "Scan the $6.00 ExtraBucks earned from Transaction 1 to pay for Transaction 2, reducing your out-of-pocket to near $0!"
        }
      }
    },
    "stacking": {
      "isStackable": false,
      "originalPrice": 19.98,
      "currentSalePrice": 19.98,
      "actualCheckoutPrice": 19.98,
      "estimatedEffectivePrice": 13.98,
      "totalSaved": 6,
      "totalSavedPercentage": 30,
      "components": [
        {
          "title": "$6.00 CVS ExtraBucks Rewards (Buy 2 Get $6)",
          "type": "rebate",
          "discountAmount": 6,
          "description": "Store reward earned (EARNED FOR NEXT TRANSACTION)",
          "permitted": true,
          "confidence": 99
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Shave: $6 ExtraBucks WYB 2",
      "inStoreOnly": false
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Shave: $6 ExtraBucks WYB 2",
      "inStoreOnly": false
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-11-29T00:00:00Z",
      "lastSuccessful": "2026-11-29T00:00:00Z",
      "method": "official_api_feed",
      "source": "Krazy Coupon Lady / Southern Savers — CVS ad Nov 29–Dec 5, 2026",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-12-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 98,
      "label": "Weekly Ad (Ends Dec 5, 2026)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 19.98,
      "originalPrice": 19.98,
      "lowestObserved": 13.98,
      "highestObserved": 19.98,
      "typicalHistoricalPrice": 17.98,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "EXCELLENT_DEAL",
      "verdictReason": "Legitimate stacked deal: regular retail $19.98 dropped to $19.98 at register, then receiving $6.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 19.98,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-11-29",
          "price": 13.98,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "No clipping required — just scan your ExtraCare card.",
      "Add 2x qualifying item(s) to your cart.",
      "Pay $19.98 at the register or online checkout.",
      "Your receipt will print $6.00 in ExtraBucks immediately."
    ],
    "createdAt": "2026-11-29T00:00:00Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "venus",
      "gillette",
      "razors",
      "extrabucks"
    ],
    "isFeatured": true
  },
  {
    "id": "deal-cvs-honey-bunches-nov29",
    "title": "Post Honey Bunches of Oats Cereal: $0.99 after $1 Ibotta Rebate",
    "description": "Post Honey Bunches of Oats Cereal (11-16 oz) on sale for $1.99 in the CVS weekly ad. Submit your receipt to Ibotta for $1.00 back (limit 5) — net $0.99.",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "WEEKLY_AD",
    "discountDisplay": "$0.99 (50.3% Off)",
    "category": "Groceries & Food",
    "subcategory": "Breakfast & Cereal",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/grocery/breakfast-cereal",
    "directMerchantUrl": "https://www.cvs.com/shop/grocery/breakfast-cereal",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 1.99,
    "currentPrice": 1.99,
    "outOfPocketPrice": 1.99,
    "estimatedFinalPrice": 0.99,
    "estimatedSavingsDollar": 1,
    "estimatedSavingsPercent": 50.3,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "1x Post Honey Bunches of Oats Cereal (11-16 oz)",
      "quantityRequired": 1,
      "regularUnitPrice": 1.99,
      "regularTotalPrice": 1.99,
      "saleUnitPrice": 1.99,
      "saleTotalPrice": 1.99,
      "salePromotionType": "SALE_PRICE",
      "coupons": [],
      "totalCouponsDiscount": 0,
      "outOfPocketToday": 1.99,
      "rewardsEarned": [],
      "totalRewardsEarned": 0,
      "cashbackRebates": [
        {
          "provider": "Ibotta",
          "amount": 1,
          "type": "RECEIPT_SCAN",
          "submissionRequirement": "$1.00 back on Post Honey Bunches of Oats in Ibotta app (limit 5)",
          "verificationStatus": "ACTIVE"
        }
      ],
      "totalCashbackRebates": 1,
      "effectiveNetCost": 0.99,
      "effectiveNetPerUnit": 0.99,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0
    },
    "stacking": {
      "isStackable": false,
      "originalPrice": 1.99,
      "currentSalePrice": 1.99,
      "actualCheckoutPrice": 1.99,
      "estimatedEffectivePrice": 0.99,
      "totalSaved": 1,
      "totalSavedPercentage": 50.3,
      "components": [
        {
          "title": "Ibotta Rebate",
          "type": "cashback",
          "discountAmount": 1,
          "description": "$1.00 back on Post Honey Bunches of Oats in Ibotta app (limit 5)",
          "permitted": true,
          "confidence": 95
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Grocery: $1.99 Cereal Sale",
      "inStoreOnly": false
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Grocery: $1.99 Cereal Sale",
      "inStoreOnly": false
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-11-29T00:00:00Z",
      "lastSuccessful": "2026-11-29T00:00:00Z",
      "method": "official_api_feed",
      "source": "Krazy Coupon Lady / Southern Savers — CVS ad Nov 29–Dec 5, 2026",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-12-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 98,
      "label": "Weekly Ad (Ends Dec 5, 2026)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 1.99,
      "originalPrice": 1.99,
      "lowestObserved": 0.99,
      "highestObserved": 1.99,
      "typicalHistoricalPrice": 1.79,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "EXCELLENT_DEAL",
      "verdictReason": "Legitimate stacked deal: regular retail $1.99 dropped to $1.99 at register, then receiving $0.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 1.99,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-11-29",
          "price": 0.99,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "No clipping required — just scan your ExtraCare card.",
      "Add 1x qualifying item(s) to your cart.",
      "Pay $1.99 at the register or online checkout.",
      "Submit your receipt in the rebate app to claim $1.00 cashback."
    ],
    "createdAt": "2026-11-29T00:00:00Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "cereal",
      "honey bunches of oats",
      "breakfast",
      "grocery",
      "ibotta",
      "weekly ad"
    ]
  },
  {
    "id": "deal-cvs-softsoap-refill-nov29",
    "title": "Softsoap Hand Soap Refill (2-Pack): $9.78 total ($4.89 each) after $3 ExtraBucks",
    "description": "Buy 2 Softsoap Hand Soap Refills (50 oz) at $7.99 each with Buy 1 Get 1 40% Off ($12.78 for both). You earn $3.00 ExtraBucks (limit 1) — net $9.78 total, $4.89 each.",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "EXTRABUCKS",
    "discountDisplay": "$9.78 for 2 ($4.89 ea)",
    "category": "Health & Pharmacy",
    "subcategory": "Bath & Body",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/personal-care/bath-body",
    "directMerchantUrl": "https://www.cvs.com/shop/personal-care/bath-body",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 15.98,
    "currentPrice": 12.78,
    "outOfPocketPrice": 12.78,
    "estimatedFinalPrice": 9.78,
    "estimatedSavingsDollar": 6.2,
    "estimatedSavingsPercent": 38.8,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "2x Softsoap Hand Soap Refill (50 oz)",
      "quantityRequired": 2,
      "regularUnitPrice": 7.99,
      "regularTotalPrice": 15.98,
      "saleUnitPrice": 6.39,
      "saleTotalPrice": 12.78,
      "salePromotionType": "SALE_PRICE",
      "coupons": [],
      "totalCouponsDiscount": 0,
      "outOfPocketToday": 12.78,
      "rewardsEarned": [
        {
          "name": "$3.00 CVS ExtraBucks Rewards (Buy 2 Get $3)",
          "type": "EXTRABUCKS",
          "amount": 3,
          "timing": "EARNED_FOR_NEXT_TRANSACTION",
          "expirationDays": 14,
          "rollingAllowed": true
        }
      ],
      "totalRewardsEarned": 3,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 9.78,
      "effectiveNetPerUnit": 4.89,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0,
      "transactionScenario": {
        "thresholdType": "QUANTITY",
        "thresholdAmount": 2,
        "currentProgress": 2,
        "optimalQuantity": 2,
        "savingsExplanation": "Buy exactly 2 qualifying items to receive maximum reward."
      },
      "rollingRewardScenario": {
        "transaction1": {
          "title": "Transaction 1: 2x Softsoap Hand Soap Refill (50 oz)",
          "items": "2x qualifying items",
          "retailPrice": 12.78,
          "couponsApplied": 0,
          "payToday": 12.78,
          "earnRewards": 3,
          "rewardName": "$3.00 CVS ExtraBucks",
          "instructions": "Pay $12.78 at the register. Your receipt will print $3.00 in ExtraBucks immediately."
        },
        "transaction2": {
          "title": "Transaction 2: Roll into Next Item (e.g. Shampoo or Groceries)",
          "items": "Second transaction items (valued at $4.00+)",
          "retailPrice": 5,
          "rollRewardUsed": 3,
          "additionalCoupons": 1,
          "finalPayToday": 1,
          "netEffectiveBoth": 10.78,
          "instructions": "Scan the $3.00 ExtraBucks earned from Transaction 1 to pay for Transaction 2, reducing your out-of-pocket to near $0!"
        }
      }
    },
    "stacking": {
      "isStackable": true,
      "originalPrice": 15.98,
      "currentSalePrice": 12.78,
      "actualCheckoutPrice": 12.78,
      "estimatedEffectivePrice": 9.78,
      "totalSaved": 6.2,
      "totalSavedPercentage": 38.8,
      "components": [
        {
          "title": "Store Sale Markdown",
          "type": "sale",
          "discountAmount": 3.2,
          "permitted": true,
          "confidence": 100
        },
        {
          "title": "$3.00 CVS ExtraBucks Rewards (Buy 2 Get $3)",
          "type": "rebate",
          "discountAmount": 3,
          "description": "Store reward earned (EARNED FOR NEXT TRANSACTION)",
          "permitted": true,
          "confidence": 99
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Personal Care: Buy 2 Get $3 ExtraBucks",
      "inStoreOnly": false,
      "unitPriceComparison": "$4.89 each vs $7.99 regular price"
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Personal Care: Buy 2 Get $3 ExtraBucks",
      "inStoreOnly": false,
      "unitPriceComparison": "$4.89 each vs $7.99 regular price"
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-11-29T00:00:00Z",
      "lastSuccessful": "2026-11-29T00:00:00Z",
      "method": "official_api_feed",
      "source": "Krazy Coupon Lady / Southern Savers — CVS ad Nov 29–Dec 5, 2026",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-12-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 98,
      "label": "Weekly Ad (Ends Dec 5, 2026)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 12.78,
      "originalPrice": 15.98,
      "lowestObserved": 9.78,
      "highestObserved": 15.98,
      "typicalHistoricalPrice": 14.38,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "EXCELLENT_DEAL",
      "verdictReason": "Legitimate stacked deal: regular retail $15.98 dropped to $12.78 at register, then receiving $3.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 15.98,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-11-29",
          "price": 9.78,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "No clipping required — just scan your ExtraCare card.",
      "Add 2x qualifying item(s) to your cart.",
      "Pay $12.78 at the register or online checkout.",
      "Your receipt will print $3.00 in ExtraBucks immediately."
    ],
    "createdAt": "2026-11-29T00:00:00Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "softsoap",
      "hand soap",
      "extrabucks"
    ]
  },
  {
    "id": "deal-cvs-neutrogena-wipes-nov29",
    "title": "Neutrogena Makeup Remover Wipes (2-Pack): $5.98 total ($2.99 each) after $4 Coupon & $4 ExtraBucks",
    "description": "Buy 2 Neutrogena Makeup Remover Facial Cleansing Towelettes (25 ct) at $6.99 each ($13.98 total). Clip the $4.00/2 digital manufacturer coupon to pay $9.98 at register. You earn $4.00 ExtraBucks (limit 1) — net $5.98 total, $2.99 each.",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "EXTRABUCKS",
    "discountDisplay": "$5.98 for 2 ($2.99 ea)",
    "category": "Beauty",
    "subcategory": "Skin Care",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/beauty/skin-care",
    "directMerchantUrl": "https://www.cvs.com/shop/beauty/skin-care",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 13.98,
    "currentPrice": 13.98,
    "outOfPocketPrice": 9.98,
    "estimatedFinalPrice": 5.98,
    "estimatedSavingsDollar": 8,
    "estimatedSavingsPercent": 57.2,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "2x Neutrogena Makeup Remover Facial Cleansing Towelettes (25 ct)",
      "quantityRequired": 2,
      "regularUnitPrice": 6.99,
      "regularTotalPrice": 13.98,
      "saleUnitPrice": 6.99,
      "saleTotalPrice": 13.98,
      "salePromotionType": "SALE_PRICE",
      "coupons": [
        {
          "title": "$4.00 off 2 Neutrogena Makeup Remover Digital Manufacturer Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 4,
          "clipRequired": true,
          "source": "CVS App Send to Card",
          "restrictions": "Limit 1 coupon per 2 items; excludes 7 and 21 ct"
        }
      ],
      "totalCouponsDiscount": 4,
      "outOfPocketToday": 9.98,
      "rewardsEarned": [
        {
          "name": "$4.00 CVS ExtraBucks Rewards (Buy 2 Get $4)",
          "type": "EXTRABUCKS",
          "amount": 4,
          "timing": "EARNED_FOR_NEXT_TRANSACTION",
          "expirationDays": 14,
          "rollingAllowed": true
        }
      ],
      "totalRewardsEarned": 4,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 5.98,
      "effectiveNetPerUnit": 2.99,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0,
      "transactionScenario": {
        "thresholdType": "QUANTITY",
        "thresholdAmount": 2,
        "currentProgress": 2,
        "optimalQuantity": 2,
        "savingsExplanation": "Buy exactly 2 qualifying items to receive maximum reward."
      },
      "rollingRewardScenario": {
        "transaction1": {
          "title": "Transaction 1: 2x Neutrogena Makeup Remover Facial Cleansing Towelettes (25 ct)",
          "items": "2x qualifying items",
          "retailPrice": 13.98,
          "couponsApplied": 4,
          "payToday": 9.98,
          "earnRewards": 4,
          "rewardName": "$4.00 CVS ExtraBucks",
          "instructions": "Pay $9.98 at the register. Your receipt will print $4.00 in ExtraBucks immediately."
        },
        "transaction2": {
          "title": "Transaction 2: Roll into Next Item (e.g. Shampoo or Groceries)",
          "items": "Second transaction items (valued at $5.00+)",
          "retailPrice": 6,
          "rollRewardUsed": 4,
          "additionalCoupons": 1,
          "finalPayToday": 1,
          "netEffectiveBoth": 6.98,
          "instructions": "Scan the $4.00 ExtraBucks earned from Transaction 1 to pay for Transaction 2, reducing your out-of-pocket to near $0!"
        }
      }
    },
    "stacking": {
      "isStackable": true,
      "originalPrice": 13.98,
      "currentSalePrice": 13.98,
      "actualCheckoutPrice": 9.98,
      "estimatedEffectivePrice": 5.98,
      "totalSaved": 8,
      "totalSavedPercentage": 57.2,
      "components": [
        {
          "title": "$4.00 off 2 Neutrogena Makeup Remover Digital Manufacturer Coupon",
          "type": "mfr_coupon",
          "discountAmount": 4,
          "description": "CVS App Send to Card • Limit 1 coupon per 2 items; excludes 7 and 21 ct",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$4.00 CVS ExtraBucks Rewards (Buy 2 Get $4)",
          "type": "rebate",
          "discountAmount": 4,
          "description": "Store reward earned (EARNED FOR NEXT TRANSACTION)",
          "permitted": true,
          "confidence": 99
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Skin Care: $4 ExtraBucks WYB 2",
      "inStoreOnly": false
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Skin Care: $4 ExtraBucks WYB 2",
      "inStoreOnly": false
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-11-29T00:00:00Z",
      "lastSuccessful": "2026-11-29T00:00:00Z",
      "method": "official_api_feed",
      "source": "Krazy Coupon Lady / Southern Savers — CVS ad Nov 29–Dec 5, 2026",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-12-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 98,
      "label": "Weekly Ad (Ends Dec 5, 2026)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 13.98,
      "originalPrice": 13.98,
      "lowestObserved": 5.98,
      "highestObserved": 13.98,
      "typicalHistoricalPrice": 12.58,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "EXCELLENT_DEAL",
      "verdictReason": "Legitimate stacked deal: regular retail $13.98 dropped to $9.98 at register, then receiving $4.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 13.98,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-11-29",
          "price": 5.98,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "Clip the digital coupons: $4.00 off 2 Neutrogena Makeup Remover Digital Manufacturer Coupon.",
      "Add 2x qualifying item(s) to your cart.",
      "Pay $9.98 at the register or online checkout.",
      "Your receipt will print $4.00 in ExtraBucks immediately."
    ],
    "createdAt": "2026-11-29T00:00:00Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "neutrogena",
      "makeup remover",
      "wipes",
      "extrabucks",
      "beauty",
      "digital coupon"
    ]
  },
  {
    "id": "deal-cvs-nature-valley-nov29",
    "title": "Nature Valley Granola Bars: $1.99 (Weekly Sale)",
    "description": "Nature Valley Biscuits or Granola Bars (5-6 ct) on sale for $1.99 in the CVS weekly ad (Nov 29–Dec 5, 2026). No coupon or ExtraBucks on this one — just the shelf sale price.",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "WEEKLY_AD",
    "discountDisplay": "$1.99 (0% Off)",
    "category": "Groceries & Food",
    "subcategory": "Snacks",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/grocery/snacks-candy",
    "directMerchantUrl": "https://www.cvs.com/shop/grocery/snacks-candy",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 1.99,
    "currentPrice": 1.99,
    "outOfPocketPrice": 1.99,
    "estimatedFinalPrice": 1.99,
    "estimatedSavingsDollar": 0,
    "estimatedSavingsPercent": 0,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "1x Nature Valley Biscuits or Granola Bars (5-6 ct)",
      "quantityRequired": 1,
      "regularUnitPrice": 1.99,
      "regularTotalPrice": 1.99,
      "saleUnitPrice": 1.99,
      "saleTotalPrice": 1.99,
      "salePromotionType": "SALE_PRICE",
      "coupons": [],
      "totalCouponsDiscount": 0,
      "outOfPocketToday": 1.99,
      "rewardsEarned": [],
      "totalRewardsEarned": 0,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 1.99,
      "effectiveNetPerUnit": 1.99,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0
    },
    "stacking": {
      "isStackable": false,
      "originalPrice": 1.99,
      "currentSalePrice": 1.99,
      "actualCheckoutPrice": 1.99,
      "estimatedEffectivePrice": 1.99,
      "totalSaved": 0,
      "totalSavedPercentage": 0,
      "components": []
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Grocery: $1.99 Snack Sale",
      "inStoreOnly": false
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Grocery: $1.99 Snack Sale",
      "inStoreOnly": false
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-11-29T00:00:00Z",
      "lastSuccessful": "2026-11-29T00:00:00Z",
      "method": "official_api_feed",
      "source": "Krazy Coupon Lady / Southern Savers — CVS ad Nov 29–Dec 5, 2026",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-12-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 98,
      "label": "Weekly Ad (Ends Dec 5, 2026)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 1.99,
      "originalPrice": 1.99,
      "lowestObserved": 1.99,
      "highestObserved": 1.99,
      "typicalHistoricalPrice": 1.79,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "EXCELLENT_DEAL",
      "verdictReason": "Legitimate stacked deal: regular retail $1.99 dropped to $1.99 at register, then receiving $0.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 1.99,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-11-29",
          "price": 1.99,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "No clipping required — just scan your ExtraCare card.",
      "Add 1x qualifying item(s) to your cart.",
      "Pay $1.99 at the register or online checkout."
    ],
    "createdAt": "2026-11-29T00:00:00Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "nature valley",
      "granola bars",
      "snacks",
      "grocery",
      "weekly ad"
    ]
  },
  {
    "id": "deal-cvs-therabreath-nov29",
    "title": "TheraBreath Whitening Toothpaste: $2.99 after $4 ExtraBucks",
    "description": "Buy 1 TheraBreath Whitening Toothpaste (4 oz) at $6.99. No coupon needed — you earn $4.00 ExtraBucks (limit 1), so the net is $2.99.",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "EXTRABUCKS",
    "discountDisplay": "$2.99 (57.2% Off)",
    "category": "Health & Pharmacy",
    "subcategory": "Oral Care",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/personal-care/oral-care",
    "directMerchantUrl": "https://www.cvs.com/shop/personal-care/oral-care",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 6.99,
    "currentPrice": 6.99,
    "outOfPocketPrice": 6.99,
    "estimatedFinalPrice": 2.99,
    "estimatedSavingsDollar": 4,
    "estimatedSavingsPercent": 57.2,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "1x TheraBreath Whitening Toothpaste (4 oz)",
      "quantityRequired": 1,
      "regularUnitPrice": 6.99,
      "regularTotalPrice": 6.99,
      "saleUnitPrice": 6.99,
      "saleTotalPrice": 6.99,
      "salePromotionType": "SALE_PRICE",
      "coupons": [],
      "totalCouponsDiscount": 0,
      "outOfPocketToday": 6.99,
      "rewardsEarned": [
        {
          "name": "$4.00 CVS ExtraBucks Rewards (WYB 1 TheraBreath)",
          "type": "EXTRABUCKS",
          "amount": 4,
          "timing": "EARNED_FOR_NEXT_TRANSACTION",
          "expirationDays": 14,
          "rollingAllowed": true
        }
      ],
      "totalRewardsEarned": 4,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 2.99,
      "effectiveNetPerUnit": 2.99,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0,
      "rollingRewardScenario": {
        "transaction1": {
          "title": "Transaction 1: 1x TheraBreath Whitening Toothpaste (4 oz)",
          "items": "1x qualifying items",
          "retailPrice": 6.99,
          "couponsApplied": 0,
          "payToday": 6.99,
          "earnRewards": 4,
          "rewardName": "$4.00 CVS ExtraBucks",
          "instructions": "Pay $6.99 at the register. Your receipt will print $4.00 in ExtraBucks immediately."
        },
        "transaction2": {
          "title": "Transaction 2: Roll into Next Item (e.g. Shampoo or Groceries)",
          "items": "Second transaction items (valued at $5.00+)",
          "retailPrice": 6,
          "rollRewardUsed": 4,
          "additionalCoupons": 1,
          "finalPayToday": 1,
          "netEffectiveBoth": 3.99,
          "instructions": "Scan the $4.00 ExtraBucks earned from Transaction 1 to pay for Transaction 2, reducing your out-of-pocket to near $0!"
        }
      }
    },
    "stacking": {
      "isStackable": false,
      "originalPrice": 6.99,
      "currentSalePrice": 6.99,
      "actualCheckoutPrice": 6.99,
      "estimatedEffectivePrice": 2.99,
      "totalSaved": 4,
      "totalSavedPercentage": 57.2,
      "components": [
        {
          "title": "$4.00 CVS ExtraBucks Rewards (WYB 1 TheraBreath)",
          "type": "rebate",
          "discountAmount": 4,
          "description": "Store reward earned (EARNED FOR NEXT TRANSACTION)",
          "permitted": true,
          "confidence": 99
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Oral Care: $4 ExtraBucks",
      "inStoreOnly": false
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Oral Care: $4 ExtraBucks",
      "inStoreOnly": false
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-11-29T00:00:00Z",
      "lastSuccessful": "2026-11-29T00:00:00Z",
      "method": "official_api_feed",
      "source": "Krazy Coupon Lady / Southern Savers — CVS ad Nov 29–Dec 5, 2026",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-12-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 98,
      "label": "Weekly Ad (Ends Dec 5, 2026)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 6.99,
      "originalPrice": 6.99,
      "lowestObserved": 2.99,
      "highestObserved": 6.99,
      "typicalHistoricalPrice": 6.29,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "EXCELLENT_DEAL",
      "verdictReason": "Legitimate stacked deal: regular retail $6.99 dropped to $6.99 at register, then receiving $4.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 6.99,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-11-29",
          "price": 2.99,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "No clipping required — just scan your ExtraCare card.",
      "Add 1x qualifying item(s) to your cart.",
      "Pay $6.99 at the register or online checkout.",
      "Your receipt will print $4.00 in ExtraBucks immediately."
    ],
    "createdAt": "2026-11-29T00:00:00Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "therabreath",
      "toothpaste",
      "extrabucks",
      "oral care"
    ]
  },
  {
    "id": "deal-cvs-revlon-nail-nov29",
    "title": "Revlon Nail Color (2-Pack): $4.98 total ($2.49 each) after $3 Coupon & $5 ExtraBucks",
    "description": "Buy 2 Revlon Nail Color at $6.49 each ($12.98 total). Clip the $3.00 Revlon Cosmetics digital coupon to pay $9.98 at register. You earn $5.00 ExtraBucks (Buy 2 Get $5, limit 1) — net $4.98 total, $2.49 each.",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "EXTRABUCKS",
    "discountDisplay": "$4.98 for 2 ($2.49 ea)",
    "category": "Beauty",
    "subcategory": "Cosmetics",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/beauty/makeup",
    "directMerchantUrl": "https://www.cvs.com/shop/beauty/makeup",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 12.98,
    "currentPrice": 12.98,
    "outOfPocketPrice": 9.98,
    "estimatedFinalPrice": 4.98,
    "estimatedSavingsDollar": 8,
    "estimatedSavingsPercent": 61.6,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "2x Revlon Nail Color",
      "quantityRequired": 2,
      "regularUnitPrice": 6.49,
      "regularTotalPrice": 12.98,
      "saleUnitPrice": 6.49,
      "saleTotalPrice": 12.98,
      "salePromotionType": "SALE_PRICE",
      "coupons": [
        {
          "title": "$3.00 off Revlon Cosmetics Digital Manufacturer Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 3,
          "clipRequired": true,
          "source": "CVS App Send to Card",
          "restrictions": "Limit 1 coupon per 2 items; excludes holiday gift sets"
        }
      ],
      "totalCouponsDiscount": 3,
      "outOfPocketToday": 9.98,
      "rewardsEarned": [
        {
          "name": "$5.00 CVS ExtraBucks Rewards (Buy 2 Get $5)",
          "type": "EXTRABUCKS",
          "amount": 5,
          "timing": "EARNED_FOR_NEXT_TRANSACTION",
          "expirationDays": 14,
          "rollingAllowed": true
        }
      ],
      "totalRewardsEarned": 5,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 4.98,
      "effectiveNetPerUnit": 2.49,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0,
      "transactionScenario": {
        "thresholdType": "QUANTITY",
        "thresholdAmount": 2,
        "currentProgress": 2,
        "optimalQuantity": 2,
        "savingsExplanation": "Buy exactly 2 qualifying items to receive maximum reward."
      },
      "rollingRewardScenario": {
        "transaction1": {
          "title": "Transaction 1: 2x Revlon Nail Color",
          "items": "2x qualifying items",
          "retailPrice": 12.98,
          "couponsApplied": 3,
          "payToday": 9.98,
          "earnRewards": 5,
          "rewardName": "$5.00 CVS ExtraBucks",
          "instructions": "Pay $9.98 at the register. Your receipt will print $5.00 in ExtraBucks immediately."
        },
        "transaction2": {
          "title": "Transaction 2: Roll into Next Item (e.g. Shampoo or Groceries)",
          "items": "Second transaction items (valued at $6.00+)",
          "retailPrice": 7,
          "rollRewardUsed": 5,
          "additionalCoupons": 1,
          "finalPayToday": 1,
          "netEffectiveBoth": 5.98,
          "instructions": "Scan the $5.00 ExtraBucks earned from Transaction 1 to pay for Transaction 2, reducing your out-of-pocket to near $0!"
        }
      }
    },
    "stacking": {
      "isStackable": true,
      "originalPrice": 12.98,
      "currentSalePrice": 12.98,
      "actualCheckoutPrice": 9.98,
      "estimatedEffectivePrice": 4.98,
      "totalSaved": 8,
      "totalSavedPercentage": 61.6,
      "components": [
        {
          "title": "$3.00 off Revlon Cosmetics Digital Manufacturer Coupon",
          "type": "mfr_coupon",
          "discountAmount": 3,
          "description": "CVS App Send to Card • Limit 1 coupon per 2 items; excludes holiday gift sets",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$5.00 CVS ExtraBucks Rewards (Buy 2 Get $5)",
          "type": "rebate",
          "discountAmount": 5,
          "description": "Store reward earned (EARNED FOR NEXT TRANSACTION)",
          "permitted": true,
          "confidence": 99
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Beauty: $5 ExtraBucks WYB 2",
      "inStoreOnly": false
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Beauty: $5 ExtraBucks WYB 2",
      "inStoreOnly": false
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-11-29T00:00:00Z",
      "lastSuccessful": "2026-11-29T00:00:00Z",
      "method": "official_api_feed",
      "source": "Krazy Coupon Lady / Southern Savers — CVS ad Nov 29–Dec 5, 2026",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-12-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 98,
      "label": "Weekly Ad (Ends Dec 5, 2026)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 12.98,
      "originalPrice": 12.98,
      "lowestObserved": 4.98,
      "highestObserved": 12.98,
      "typicalHistoricalPrice": 11.68,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "EXCELLENT_DEAL",
      "verdictReason": "Legitimate stacked deal: regular retail $12.98 dropped to $9.98 at register, then receiving $5.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 12.98,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-11-29",
          "price": 4.98,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "Clip the digital coupons: $3.00 off Revlon Cosmetics Digital Manufacturer Coupon.",
      "Add 2x qualifying item(s) to your cart.",
      "Pay $9.98 at the register or online checkout.",
      "Your receipt will print $5.00 in ExtraBucks immediately."
    ],
    "createdAt": "2026-11-29T00:00:00Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "revlon",
      "nail polish",
      "extrabucks",
      "beauty",
      "digital coupon"
    ]
  },
  {
    "id": "deal-cvs-gillette-deo-3x-nov29",
    "title": "Gillette Antiperspirant & Deodorant (3-Pack): $12.97 total ($4.32 each) after $5 Coupon & $3 ExtraBucks",
    "description": "Buy 3 Gillette Clear Gel Antiperspirant & Deodorant at $6.99 each ($20.97 total). Clip the $5.00/3 digital manufacturer coupon to pay $15.97 at register. You earn $3.00 ExtraBucks (WYB 2, limit 1) — net $12.97 total, $4.32 each.",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "EXTRABUCKS",
    "discountDisplay": "$12.97 for 3 ($4.32 ea)",
    "category": "Health & Pharmacy",
    "subcategory": "Deodorant",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/personal-care/deodorant-antiperspirant",
    "directMerchantUrl": "https://www.cvs.com/shop/personal-care/deodorant-antiperspirant",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 20.97,
    "currentPrice": 20.97,
    "outOfPocketPrice": 15.97,
    "estimatedFinalPrice": 12.97,
    "estimatedSavingsDollar": 8,
    "estimatedSavingsPercent": 38.1,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "3x Gillette Clear Gel Antiperspirant & Deodorant (3.8 oz)",
      "quantityRequired": 3,
      "regularUnitPrice": 6.99,
      "regularTotalPrice": 20.97,
      "saleUnitPrice": 6.99,
      "saleTotalPrice": 20.97,
      "salePromotionType": "SALE_PRICE",
      "coupons": [
        {
          "title": "$5.00 off 3 Gillette Deodorant Digital Manufacturer Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 5,
          "clipRequired": true,
          "source": "CVS App Send to Card",
          "restrictions": "Limit 1 coupon per 3 items"
        }
      ],
      "totalCouponsDiscount": 5,
      "outOfPocketToday": 15.97,
      "rewardsEarned": [
        {
          "name": "$3.00 CVS ExtraBucks Rewards (WYB 2 Gillette or Old Spice Deodorant)",
          "type": "EXTRABUCKS",
          "amount": 3,
          "timing": "EARNED_FOR_NEXT_TRANSACTION",
          "expirationDays": 14,
          "rollingAllowed": true
        }
      ],
      "totalRewardsEarned": 3,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 12.97,
      "effectiveNetPerUnit": 4.32,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0,
      "transactionScenario": {
        "thresholdType": "QUANTITY",
        "thresholdAmount": 3,
        "currentProgress": 3,
        "optimalQuantity": 3,
        "savingsExplanation": "Buy exactly 3 qualifying items to receive maximum reward."
      },
      "rollingRewardScenario": {
        "transaction1": {
          "title": "Transaction 1: 3x Gillette Clear Gel Antiperspirant & Deodorant (3.8 oz)",
          "items": "3x qualifying items",
          "retailPrice": 20.97,
          "couponsApplied": 5,
          "payToday": 15.97,
          "earnRewards": 3,
          "rewardName": "$3.00 CVS ExtraBucks",
          "instructions": "Pay $15.97 at the register. Your receipt will print $3.00 in ExtraBucks immediately."
        },
        "transaction2": {
          "title": "Transaction 2: Roll into Next Item (e.g. Shampoo or Groceries)",
          "items": "Second transaction items (valued at $4.00+)",
          "retailPrice": 5,
          "rollRewardUsed": 3,
          "additionalCoupons": 1,
          "finalPayToday": 1,
          "netEffectiveBoth": 13.97,
          "instructions": "Scan the $3.00 ExtraBucks earned from Transaction 1 to pay for Transaction 2, reducing your out-of-pocket to near $0!"
        }
      }
    },
    "stacking": {
      "isStackable": true,
      "originalPrice": 20.97,
      "currentSalePrice": 20.97,
      "actualCheckoutPrice": 15.97,
      "estimatedEffectivePrice": 12.97,
      "totalSaved": 8,
      "totalSavedPercentage": 38.1,
      "components": [
        {
          "title": "$5.00 off 3 Gillette Deodorant Digital Manufacturer Coupon",
          "type": "mfr_coupon",
          "discountAmount": 5,
          "description": "CVS App Send to Card • Limit 1 coupon per 3 items",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$3.00 CVS ExtraBucks Rewards (WYB 2 Gillette or Old Spice Deodorant)",
          "type": "rebate",
          "discountAmount": 3,
          "description": "Store reward earned (EARNED FOR NEXT TRANSACTION)",
          "permitted": true,
          "confidence": 99
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Personal Care: $3 ExtraBucks WYB 2",
      "inStoreOnly": false
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Personal Care: $3 ExtraBucks WYB 2",
      "inStoreOnly": false
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-11-29T00:00:00Z",
      "lastSuccessful": "2026-11-29T00:00:00Z",
      "method": "official_api_feed",
      "source": "Krazy Coupon Lady / Southern Savers — CVS ad Nov 29–Dec 5, 2026",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-12-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 98,
      "label": "Weekly Ad (Ends Dec 5, 2026)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 20.97,
      "originalPrice": 20.97,
      "lowestObserved": 12.97,
      "highestObserved": 20.97,
      "typicalHistoricalPrice": 18.87,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "EXCELLENT_DEAL",
      "verdictReason": "Legitimate stacked deal: regular retail $20.97 dropped to $15.97 at register, then receiving $3.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 20.97,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-11-29",
          "price": 12.97,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "Clip the digital coupons: $5.00 off 3 Gillette Deodorant Digital Manufacturer Coupon.",
      "Add 3x qualifying item(s) to your cart.",
      "Pay $15.97 at the register or online checkout.",
      "Your receipt will print $3.00 in ExtraBucks immediately."
    ],
    "createdAt": "2026-11-29T00:00:00Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "gillette",
      "deodorant",
      "extrabucks",
      "digital coupon"
    ]
  },
  {
    "id": "deal-cvs-digiorno-nov29",
    "title": "DiGiorno Rising Crust Pizza: $4.99 (Weekly Sale)",
    "description": "DiGiorno Rising Crust Pepperoni Pizza on sale for $4.99 in the CVS weekly ad (Nov 29–Dec 5, 2026). No coupon or ExtraBucks on this one — just the shelf sale price.",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "WEEKLY_AD",
    "discountDisplay": "$4.99 (0% Off)",
    "category": "Groceries & Food",
    "subcategory": "Frozen Foods",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/grocery/frozen-foods",
    "directMerchantUrl": "https://www.cvs.com/shop/grocery/frozen-foods",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 4.99,
    "currentPrice": 4.99,
    "outOfPocketPrice": 4.99,
    "estimatedFinalPrice": 4.99,
    "estimatedSavingsDollar": 0,
    "estimatedSavingsPercent": 0,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "1x DiGiorno Rising Crust Pepperoni Pizza",
      "quantityRequired": 1,
      "regularUnitPrice": 4.99,
      "regularTotalPrice": 4.99,
      "saleUnitPrice": 4.99,
      "saleTotalPrice": 4.99,
      "salePromotionType": "SALE_PRICE",
      "coupons": [],
      "totalCouponsDiscount": 0,
      "outOfPocketToday": 4.99,
      "rewardsEarned": [],
      "totalRewardsEarned": 0,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 4.99,
      "effectiveNetPerUnit": 4.99,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0
    },
    "stacking": {
      "isStackable": false,
      "originalPrice": 4.99,
      "currentSalePrice": 4.99,
      "actualCheckoutPrice": 4.99,
      "estimatedEffectivePrice": 4.99,
      "totalSaved": 0,
      "totalSavedPercentage": 0,
      "components": []
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Grocery: $4.99 Pizza Sale",
      "inStoreOnly": false
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Grocery: $4.99 Pizza Sale",
      "inStoreOnly": false
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-11-29T00:00:00Z",
      "lastSuccessful": "2026-11-29T00:00:00Z",
      "method": "official_api_feed",
      "source": "Krazy Coupon Lady / Southern Savers — CVS ad Nov 29–Dec 5, 2026",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-12-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 98,
      "label": "Weekly Ad (Ends Dec 5, 2026)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 4.99,
      "originalPrice": 4.99,
      "lowestObserved": 4.99,
      "highestObserved": 4.99,
      "typicalHistoricalPrice": 4.49,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "EXCELLENT_DEAL",
      "verdictReason": "Legitimate stacked deal: regular retail $4.99 dropped to $4.99 at register, then receiving $0.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 4.99,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-11-29",
          "price": 4.99,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "No clipping required — just scan your ExtraCare card.",
      "Add 1x qualifying item(s) to your cart.",
      "Pay $4.99 at the register or online checkout."
    ],
    "createdAt": "2026-11-29T00:00:00Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "digiorno",
      "pizza",
      "frozen",
      "grocery",
      "weekly ad"
    ]
  },
  {
    "id": "deal-cvs-dr-pepper-nov29",
    "title": "Dr Pepper 10-Pack Mini Cans (3-Pack): $16.18 total ($5.39 each) after $3 ExtraBucks",
    "description": "Buy 3 Dr Pepper 10 pk 7.5 oz Mini Cans at $9.59 each with Buy 2 Get 3rd FREE — you only pay for 2 ($19.18). You earn $3.00 ExtraBucks (WYB 2, limit 1) — net $16.18 total, $5.39 each.",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "BOGO",
    "discountDisplay": "$16.18 for 3 ($5.39 ea)",
    "category": "Groceries & Food",
    "subcategory": "Beverages",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/grocery/beverages",
    "directMerchantUrl": "https://www.cvs.com/shop/grocery/beverages",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 28.77,
    "currentPrice": 19.18,
    "outOfPocketPrice": 19.18,
    "estimatedFinalPrice": 16.18,
    "estimatedSavingsDollar": 12.59,
    "estimatedSavingsPercent": 43.8,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "3x Dr Pepper 10 pk 7.5 oz Mini Cans (Buy 2 Get 3rd FREE)",
      "quantityRequired": 3,
      "regularUnitPrice": 9.59,
      "regularTotalPrice": 28.77,
      "saleUnitPrice": 6.39,
      "saleTotalPrice": 19.18,
      "salePromotionType": "BOGO",
      "coupons": [],
      "totalCouponsDiscount": 0,
      "outOfPocketToday": 19.18,
      "rewardsEarned": [
        {
          "name": "$3.00 CVS ExtraBucks Rewards (WYB 2 Soda 10-Packs)",
          "type": "EXTRABUCKS",
          "amount": 3,
          "timing": "EARNED_FOR_NEXT_TRANSACTION",
          "expirationDays": 14,
          "rollingAllowed": true
        }
      ],
      "totalRewardsEarned": 3,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 16.18,
      "effectiveNetPerUnit": 5.39,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0,
      "transactionScenario": {
        "thresholdType": "QUANTITY",
        "thresholdAmount": 2,
        "currentProgress": 3,
        "optimalQuantity": 3,
        "savingsExplanation": "Buy exactly 2 qualifying items to receive maximum reward."
      },
      "rollingRewardScenario": {
        "transaction1": {
          "title": "Transaction 1: 3x Dr Pepper 10 pk 7.5 oz Mini Cans (Buy 2 Get 3rd FREE)",
          "items": "3x qualifying items",
          "retailPrice": 19.18,
          "couponsApplied": 0,
          "payToday": 19.18,
          "earnRewards": 3,
          "rewardName": "$3.00 CVS ExtraBucks",
          "instructions": "Pay $19.18 at the register. Your receipt will print $3.00 in ExtraBucks immediately."
        },
        "transaction2": {
          "title": "Transaction 2: Roll into Next Item (e.g. Shampoo or Groceries)",
          "items": "Second transaction items (valued at $4.00+)",
          "retailPrice": 5,
          "rollRewardUsed": 3,
          "additionalCoupons": 1,
          "finalPayToday": 1,
          "netEffectiveBoth": 17.18,
          "instructions": "Scan the $3.00 ExtraBucks earned from Transaction 1 to pay for Transaction 2, reducing your out-of-pocket to near $0!"
        }
      }
    },
    "stacking": {
      "isStackable": true,
      "originalPrice": 28.77,
      "currentSalePrice": 19.18,
      "actualCheckoutPrice": 19.18,
      "estimatedEffectivePrice": 16.18,
      "totalSaved": 12.59,
      "totalSavedPercentage": 43.8,
      "components": [
        {
          "title": "BOGO Free Markdown",
          "type": "sale",
          "discountAmount": 9.59,
          "permitted": true,
          "confidence": 100
        },
        {
          "title": "$3.00 CVS ExtraBucks Rewards (WYB 2 Soda 10-Packs)",
          "type": "rebate",
          "discountAmount": 3,
          "description": "Store reward earned (EARNED FOR NEXT TRANSACTION)",
          "permitted": true,
          "confidence": 99
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Grocery: Buy 2 Get 3rd FREE + $3 ExtraBucks",
      "inStoreOnly": false
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Grocery: Buy 2 Get 3rd FREE + $3 ExtraBucks",
      "inStoreOnly": false
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-11-29T00:00:00Z",
      "lastSuccessful": "2026-11-29T00:00:00Z",
      "method": "official_api_feed",
      "source": "Krazy Coupon Lady / Southern Savers — CVS ad Nov 29–Dec 5, 2026",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-12-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 98,
      "label": "Weekly Ad (Ends Dec 5, 2026)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 19.18,
      "originalPrice": 28.77,
      "lowestObserved": 16.18,
      "highestObserved": 28.77,
      "typicalHistoricalPrice": 25.89,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "EXCELLENT_DEAL",
      "verdictReason": "Legitimate stacked deal: regular retail $28.77 dropped to $19.18 at register, then receiving $3.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 28.77,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-11-29",
          "price": 16.18,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "No clipping required — just scan your ExtraCare card.",
      "Add 3x qualifying item(s) to your cart.",
      "Pay $19.18 at the register or online checkout.",
      "Your receipt will print $3.00 in ExtraBucks immediately."
    ],
    "createdAt": "2026-11-29T00:00:00Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "dr pepper",
      "soda",
      "bogo",
      "extrabucks",
      "grocery"
    ]
  },
  {
    "id": "deal-cvs-special-k-nov29",
    "title": "Kellogg's Special K Cereal (2-Pack): $6.69 total ($3.35 each) after $1 Coupon",
    "description": "Buy 2 Kellogg's Special K Cereal (9.6-13.3 oz) with Buy 1 Get 1 FREE — you only pay for 1 ($7.69). Clip the $1.00/2 Kellogg's printable coupon to pay $6.69 at register — net $6.69 total, $3.35 each.",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "BOGO",
    "discountDisplay": "$6.69 for 2 ($3.35 ea)",
    "category": "Groceries & Food",
    "subcategory": "Breakfast & Cereal",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/grocery/breakfast-cereal",
    "directMerchantUrl": "https://www.cvs.com/shop/grocery/breakfast-cereal",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 15.38,
    "currentPrice": 7.69,
    "outOfPocketPrice": 6.69,
    "estimatedFinalPrice": 6.69,
    "estimatedSavingsDollar": 8.69,
    "estimatedSavingsPercent": 56.5,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "2x Kellogg's Special K Cereal (9.6-13.3 oz) (Buy 1 Get 1 FREE)",
      "quantityRequired": 2,
      "regularUnitPrice": 7.69,
      "regularTotalPrice": 15.38,
      "saleUnitPrice": 3.85,
      "saleTotalPrice": 7.69,
      "salePromotionType": "BOGO",
      "coupons": [
        {
          "title": "$1.00 off 2 Kellogg's or Kashi Cereals Printable Manufacturer Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 1,
          "clipRequired": true,
          "source": "WK Kellogg Printable",
          "restrictions": "Limit 1 coupon per 2 items"
        }
      ],
      "totalCouponsDiscount": 1,
      "outOfPocketToday": 6.69,
      "rewardsEarned": [],
      "totalRewardsEarned": 0,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 6.69,
      "effectiveNetPerUnit": 3.35,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0
    },
    "stacking": {
      "isStackable": true,
      "originalPrice": 15.38,
      "currentSalePrice": 7.69,
      "actualCheckoutPrice": 6.69,
      "estimatedEffectivePrice": 6.69,
      "totalSaved": 8.69,
      "totalSavedPercentage": 56.5,
      "components": [
        {
          "title": "BOGO Free Markdown",
          "type": "sale",
          "discountAmount": 7.69,
          "permitted": true,
          "confidence": 100
        },
        {
          "title": "$1.00 off 2 Kellogg's or Kashi Cereals Printable Manufacturer Coupon",
          "type": "mfr_coupon",
          "discountAmount": 1,
          "description": "WK Kellogg Printable • Limit 1 coupon per 2 items",
          "permitted": true,
          "confidence": 99
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Grocery: Buy 1 Get 1 FREE Cereal",
      "inStoreOnly": false
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Grocery: Buy 1 Get 1 FREE Cereal",
      "inStoreOnly": false
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-11-29T00:00:00Z",
      "lastSuccessful": "2026-11-29T00:00:00Z",
      "method": "official_api_feed",
      "source": "Krazy Coupon Lady / Southern Savers — CVS ad Nov 29–Dec 5, 2026",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-12-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 98,
      "label": "Weekly Ad (Ends Dec 5, 2026)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 7.69,
      "originalPrice": 15.38,
      "lowestObserved": 6.69,
      "highestObserved": 15.38,
      "typicalHistoricalPrice": 13.84,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "EXCELLENT_DEAL",
      "verdictReason": "Legitimate stacked deal: regular retail $15.38 dropped to $6.69 at register, then receiving $0.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 15.38,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-11-29",
          "price": 6.69,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "Clip the digital coupons: $1.00 off 2 Kellogg's or Kashi Cereals Printable Manufacturer Coupon.",
      "Add 2x qualifying item(s) to your cart.",
      "Pay $6.69 at the register or online checkout."
    ],
    "createdAt": "2026-11-29T00:00:00Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "special k",
      "cereal",
      "bogo",
      "breakfast",
      "grocery"
    ]
  },
  {
    "id": "deal-cvs-conair-dryer-nov29",
    "title": "Conair InfinitiPRO Hair Dryer: $25.69 after $15 ExtraBucks",
    "description": "Buy 1 Conair InfinitiPRO Hair Dryer at $40.69. No coupon needed — you earn $15.00 ExtraBucks (WYB $40 Conair Hair Appliances, limit 1), so the net is $25.69.",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "SPEND_X_GET_Y",
    "discountDisplay": "$25.69 (36.9% Off)",
    "category": "Beauty",
    "subcategory": "Hair Care",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/beauty/hair-care",
    "directMerchantUrl": "https://www.cvs.com/shop/beauty/hair-care",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 40.69,
    "currentPrice": 40.69,
    "outOfPocketPrice": 40.69,
    "estimatedFinalPrice": 25.69,
    "estimatedSavingsDollar": 15,
    "estimatedSavingsPercent": 36.9,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "1x Conair InfinitiPRO Hair Dryer",
      "quantityRequired": 1,
      "regularUnitPrice": 40.69,
      "regularTotalPrice": 40.69,
      "saleUnitPrice": 40.69,
      "saleTotalPrice": 40.69,
      "salePromotionType": "SALE_PRICE",
      "coupons": [],
      "totalCouponsDiscount": 0,
      "outOfPocketToday": 40.69,
      "rewardsEarned": [
        {
          "name": "$15.00 CVS ExtraBucks Rewards (WYB $40 Conair Hair Appliances)",
          "type": "EXTRABUCKS",
          "amount": 15,
          "timing": "EARNED_FOR_NEXT_TRANSACTION",
          "expirationDays": 14,
          "rollingAllowed": true
        }
      ],
      "totalRewardsEarned": 15,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 25.69,
      "effectiveNetPerUnit": 25.69,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0,
      "transactionScenario": {
        "thresholdType": "SPEND",
        "thresholdAmount": 40,
        "currentProgress": 40.69,
        "optimalQuantity": 1,
        "savingsExplanation": "Reach $40 qualifying spend before coupons to trigger $15 in rewards."
      },
      "rollingRewardScenario": {
        "transaction1": {
          "title": "Transaction 1: 1x Conair InfinitiPRO Hair Dryer",
          "items": "1x qualifying items",
          "retailPrice": 40.69,
          "couponsApplied": 0,
          "payToday": 40.69,
          "earnRewards": 15,
          "rewardName": "$15.00 CVS ExtraBucks",
          "instructions": "Pay $40.69 at the register. Your receipt will print $15.00 in ExtraBucks immediately."
        },
        "transaction2": {
          "title": "Transaction 2: Roll into Next Item (e.g. Shampoo or Groceries)",
          "items": "Second transaction items (valued at $16.00+)",
          "retailPrice": 17,
          "rollRewardUsed": 15,
          "additionalCoupons": 1,
          "finalPayToday": 1,
          "netEffectiveBoth": 26.69,
          "instructions": "Scan the $15.00 ExtraBucks earned from Transaction 1 to pay for Transaction 2, reducing your out-of-pocket to near $0!"
        }
      }
    },
    "stacking": {
      "isStackable": false,
      "originalPrice": 40.69,
      "currentSalePrice": 40.69,
      "actualCheckoutPrice": 40.69,
      "estimatedEffectivePrice": 25.69,
      "totalSaved": 15,
      "totalSavedPercentage": 36.9,
      "components": [
        {
          "title": "$15.00 CVS ExtraBucks Rewards (WYB $40 Conair Hair Appliances)",
          "type": "rebate",
          "discountAmount": 15,
          "description": "Store reward earned (EARNED FOR NEXT TRANSACTION)",
          "permitted": true,
          "confidence": 99
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Beauty Tools: $15 ExtraBucks WYB $40",
      "inStoreOnly": false
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Beauty Tools: $15 ExtraBucks WYB $40",
      "inStoreOnly": false
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-11-29T00:00:00Z",
      "lastSuccessful": "2026-11-29T00:00:00Z",
      "method": "official_api_feed",
      "source": "Krazy Coupon Lady / Southern Savers — CVS ad Nov 29–Dec 5, 2026",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-12-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 98,
      "label": "Weekly Ad (Ends Dec 5, 2026)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 40.69,
      "originalPrice": 40.69,
      "lowestObserved": 25.69,
      "highestObserved": 40.69,
      "typicalHistoricalPrice": 36.62,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "EXCELLENT_DEAL",
      "verdictReason": "Legitimate stacked deal: regular retail $40.69 dropped to $40.69 at register, then receiving $15.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 40.69,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-11-29",
          "price": 25.69,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "No clipping required — just scan your ExtraCare card.",
      "Add 1x qualifying item(s) to your cart.",
      "Pay $40.69 at the register or online checkout.",
      "Your receipt will print $15.00 in ExtraBucks immediately."
    ],
    "createdAt": "2026-11-29T00:00:00Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "conair",
      "hair dryer",
      "extrabucks",
      "beauty"
    ]
  },
  {
    "id": "deal-cvs-pampers-nov29",
    "title": "Pampers Swaddlers Diapers (3-Pack): $22.00 total ($7.33 each) after $1 Coupon & $10 ExtraBucks",
    "description": "Buy 3 Pampers Swaddlers Diapers (Jumbo Bag) at 3 for $33.00. Clip the $1.00 Pampers digital coupon to pay $32.00 at register. You earn $10.00 ExtraBucks (WYB $30 Pampers, limit 1) — net $22.00 total, $7.33 each.",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "SPEND_X_GET_Y",
    "discountDisplay": "$22.00 for 3 ($7.33 ea)",
    "category": "Baby",
    "subcategory": "Diapers",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/baby/diapers",
    "directMerchantUrl": "https://www.cvs.com/shop/baby/diapers",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 33,
    "currentPrice": 33,
    "outOfPocketPrice": 32,
    "estimatedFinalPrice": 22,
    "estimatedSavingsDollar": 11,
    "estimatedSavingsPercent": 33.3,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "3x Pampers Swaddlers Diapers (Jumbo Bag)",
      "quantityRequired": 3,
      "regularUnitPrice": 11,
      "regularTotalPrice": 33,
      "saleUnitPrice": 11,
      "saleTotalPrice": 33,
      "salePromotionType": "SALE_PRICE",
      "coupons": [
        {
          "title": "$1.00 off Pampers Jumbo Bag Swaddlers Diapers Digital Manufacturer Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 1,
          "clipRequired": true,
          "source": "CVS App Send to Card",
          "restrictions": "Limit 1 coupon per purchase; excludes Swaddlers 360"
        }
      ],
      "totalCouponsDiscount": 1,
      "outOfPocketToday": 32,
      "rewardsEarned": [
        {
          "name": "$10.00 CVS ExtraBucks Rewards (WYB $30 Pampers)",
          "type": "EXTRABUCKS",
          "amount": 10,
          "timing": "EARNED_FOR_NEXT_TRANSACTION",
          "expirationDays": 14,
          "rollingAllowed": true
        }
      ],
      "totalRewardsEarned": 10,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 22,
      "effectiveNetPerUnit": 7.33,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0,
      "transactionScenario": {
        "thresholdType": "SPEND",
        "thresholdAmount": 30,
        "currentProgress": 33,
        "optimalQuantity": 3,
        "savingsExplanation": "Reach $30 qualifying spend before coupons to trigger $10 in rewards."
      },
      "rollingRewardScenario": {
        "transaction1": {
          "title": "Transaction 1: 3x Pampers Swaddlers Diapers (Jumbo Bag)",
          "items": "3x qualifying items",
          "retailPrice": 33,
          "couponsApplied": 1,
          "payToday": 32,
          "earnRewards": 10,
          "rewardName": "$10.00 CVS ExtraBucks",
          "instructions": "Pay $32.00 at the register. Your receipt will print $10.00 in ExtraBucks immediately."
        },
        "transaction2": {
          "title": "Transaction 2: Roll into Next Item (e.g. Shampoo or Groceries)",
          "items": "Second transaction items (valued at $11.00+)",
          "retailPrice": 12,
          "rollRewardUsed": 10,
          "additionalCoupons": 1,
          "finalPayToday": 1,
          "netEffectiveBoth": 23,
          "instructions": "Scan the $10.00 ExtraBucks earned from Transaction 1 to pay for Transaction 2, reducing your out-of-pocket to near $0!"
        }
      }
    },
    "stacking": {
      "isStackable": true,
      "originalPrice": 33,
      "currentSalePrice": 33,
      "actualCheckoutPrice": 32,
      "estimatedEffectivePrice": 22,
      "totalSaved": 11,
      "totalSavedPercentage": 33.3,
      "components": [
        {
          "title": "$1.00 off Pampers Jumbo Bag Swaddlers Diapers Digital Manufacturer Coupon",
          "type": "mfr_coupon",
          "discountAmount": 1,
          "description": "CVS App Send to Card • Limit 1 coupon per purchase; excludes Swaddlers 360",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$10.00 CVS ExtraBucks Rewards (WYB $30 Pampers)",
          "type": "rebate",
          "discountAmount": 10,
          "description": "Store reward earned (EARNED FOR NEXT TRANSACTION)",
          "permitted": true,
          "confidence": 99
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Baby: $10 ExtraBucks WYB $30",
      "inStoreOnly": false
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Baby: $10 ExtraBucks WYB $30",
      "inStoreOnly": false
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-11-29T00:00:00Z",
      "lastSuccessful": "2026-11-29T00:00:00Z",
      "method": "official_api_feed",
      "source": "Krazy Coupon Lady / Southern Savers — CVS ad Nov 29–Dec 5, 2026",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-12-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 98,
      "label": "Weekly Ad (Ends Dec 5, 2026)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 33,
      "originalPrice": 33,
      "lowestObserved": 22,
      "highestObserved": 33,
      "typicalHistoricalPrice": 29.7,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "EXCELLENT_DEAL",
      "verdictReason": "Legitimate stacked deal: regular retail $33.00 dropped to $32.00 at register, then receiving $10.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 33,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-11-29",
          "price": 22,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "Clip the digital coupons: $1.00 off Pampers Jumbo Bag Swaddlers Diapers Digital Manufacturer Coupon.",
      "Add 3x qualifying item(s) to your cart.",
      "Pay $32.00 at the register or online checkout.",
      "Your receipt will print $10.00 in ExtraBucks immediately."
    ],
    "createdAt": "2026-11-29T00:00:00Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "pampers",
      "diapers",
      "baby",
      "extrabucks",
      "spend 30 get 10",
      "digital coupon"
    ],
    "isFeatured": true
  },
  {
    "id": "deal-cvs-poise-liners-nov29",
    "title": "Poise Liners 24 ct (2-Pack): $1.48 total ($0.74 each) after $2.50 Coupon & $7 ExtraBucks",
    "description": "Buy 2 Poise Liners (24 ct) at $5.49 each ($10.98 total). Clip the $2.50 digital manufacturer coupon to pay $8.48 at register. You earn $7.00 ExtraBucks (Buy 2 Get $7, limit 1) — net $1.48 total, $0.74 each.",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "EXTRABUCKS",
    "discountDisplay": "$1.48 for 2 ($0.74 ea)",
    "category": "Health & Pharmacy",
    "subcategory": "Feminine Care",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/personal-care/feminine-care",
    "directMerchantUrl": "https://www.cvs.com/shop/personal-care/feminine-care",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 10.98,
    "currentPrice": 10.98,
    "outOfPocketPrice": 8.48,
    "estimatedFinalPrice": 1.48,
    "estimatedSavingsDollar": 9.5,
    "estimatedSavingsPercent": 86.5,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "2x Poise Liners (24 ct)",
      "quantityRequired": 2,
      "regularUnitPrice": 5.49,
      "regularTotalPrice": 10.98,
      "saleUnitPrice": 5.49,
      "saleTotalPrice": 10.98,
      "salePromotionType": "SALE_PRICE",
      "coupons": [
        {
          "title": "$2.50 off Depend or Poise Adult Care Digital Manufacturer Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 2.5,
          "clipRequired": true,
          "source": "CVS App Send to Card",
          "restrictions": "Limit 1 coupon per 2 items"
        }
      ],
      "totalCouponsDiscount": 2.5,
      "outOfPocketToday": 8.48,
      "rewardsEarned": [
        {
          "name": "$7.00 CVS ExtraBucks Rewards (Buy 2 Get $7)",
          "type": "EXTRABUCKS",
          "amount": 7,
          "timing": "EARNED_FOR_NEXT_TRANSACTION",
          "expirationDays": 14,
          "rollingAllowed": true
        }
      ],
      "totalRewardsEarned": 7,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 1.48,
      "effectiveNetPerUnit": 0.74,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0,
      "transactionScenario": {
        "thresholdType": "QUANTITY",
        "thresholdAmount": 2,
        "currentProgress": 2,
        "optimalQuantity": 2,
        "savingsExplanation": "Buy exactly 2 qualifying items to receive maximum reward."
      },
      "rollingRewardScenario": {
        "transaction1": {
          "title": "Transaction 1: 2x Poise Liners (24 ct)",
          "items": "2x qualifying items",
          "retailPrice": 10.98,
          "couponsApplied": 2.5,
          "payToday": 8.48,
          "earnRewards": 7,
          "rewardName": "$7.00 CVS ExtraBucks",
          "instructions": "Pay $8.48 at the register. Your receipt will print $7.00 in ExtraBucks immediately."
        },
        "transaction2": {
          "title": "Transaction 2: Roll into Next Item (e.g. Shampoo or Groceries)",
          "items": "Second transaction items (valued at $8.00+)",
          "retailPrice": 9,
          "rollRewardUsed": 7,
          "additionalCoupons": 1,
          "finalPayToday": 1,
          "netEffectiveBoth": 2.48,
          "instructions": "Scan the $7.00 ExtraBucks earned from Transaction 1 to pay for Transaction 2, reducing your out-of-pocket to near $0!"
        }
      }
    },
    "stacking": {
      "isStackable": true,
      "originalPrice": 10.98,
      "currentSalePrice": 10.98,
      "actualCheckoutPrice": 8.48,
      "estimatedEffectivePrice": 1.48,
      "totalSaved": 9.5,
      "totalSavedPercentage": 86.5,
      "components": [
        {
          "title": "$2.50 off Depend or Poise Adult Care Digital Manufacturer Coupon",
          "type": "mfr_coupon",
          "discountAmount": 2.5,
          "description": "CVS App Send to Card • Limit 1 coupon per 2 items",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$7.00 CVS ExtraBucks Rewards (Buy 2 Get $7)",
          "type": "rebate",
          "discountAmount": 7,
          "description": "Store reward earned (EARNED FOR NEXT TRANSACTION)",
          "permitted": true,
          "confidence": 99
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Personal Care: $7 ExtraBucks WYB 2",
      "inStoreOnly": false
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Personal Care: $7 ExtraBucks WYB 2",
      "inStoreOnly": false
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-11-29T00:00:00Z",
      "lastSuccessful": "2026-11-29T00:00:00Z",
      "method": "official_api_feed",
      "source": "Krazy Coupon Lady / Southern Savers — CVS ad Nov 29–Dec 5, 2026",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-12-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 98,
      "label": "Weekly Ad (Ends Dec 5, 2026)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 10.98,
      "originalPrice": 10.98,
      "lowestObserved": 1.48,
      "highestObserved": 10.98,
      "typicalHistoricalPrice": 9.88,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "EXCELLENT_DEAL",
      "verdictReason": "Legitimate stacked deal: regular retail $10.98 dropped to $8.48 at register, then receiving $7.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 10.98,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-11-29",
          "price": 1.48,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "Clip the digital coupons: $2.50 off Depend or Poise Adult Care Digital Manufacturer Coupon.",
      "Add 2x qualifying item(s) to your cart.",
      "Pay $8.48 at the register or online checkout.",
      "Your receipt will print $7.00 in ExtraBucks immediately."
    ],
    "createdAt": "2026-11-29T00:00:00Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "poise",
      "liners",
      "extrabucks",
      "digital coupon"
    ],
    "isFeatured": true
  },
  {
    "id": "deal-cvs-loreal-elvive-nov29",
    "title": "L'Oreal Elvive Shampoo or Conditioner (2-Pack): $5.98 total ($2.99 each) after $5 ExtraBucks",
    "description": "Buy 2 L'Oreal Elvive Shampoo or Conditioner (12.6 oz) at $5.49 each ($10.98 total). No coupon needed — you earn $5.00 ExtraBucks (Buy 2 Get $5, limit 1), so the net is $5.98 total, $2.99 each.",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "EXTRABUCKS",
    "discountDisplay": "$5.98 for 2 ($2.99 ea)",
    "category": "Beauty",
    "subcategory": "Hair Care",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/beauty/hair-care",
    "directMerchantUrl": "https://www.cvs.com/shop/beauty/hair-care",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 10.98,
    "currentPrice": 10.98,
    "outOfPocketPrice": 10.98,
    "estimatedFinalPrice": 5.98,
    "estimatedSavingsDollar": 5,
    "estimatedSavingsPercent": 45.5,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "2x L'Oreal Elvive Shampoo or Conditioner (12.6 oz)",
      "quantityRequired": 2,
      "regularUnitPrice": 5.49,
      "regularTotalPrice": 10.98,
      "saleUnitPrice": 5.49,
      "saleTotalPrice": 10.98,
      "salePromotionType": "SALE_PRICE",
      "coupons": [],
      "totalCouponsDiscount": 0,
      "outOfPocketToday": 10.98,
      "rewardsEarned": [
        {
          "name": "$5.00 CVS ExtraBucks Rewards (Buy 2 Get $5)",
          "type": "EXTRABUCKS",
          "amount": 5,
          "timing": "EARNED_FOR_NEXT_TRANSACTION",
          "expirationDays": 14,
          "rollingAllowed": true
        }
      ],
      "totalRewardsEarned": 5,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 5.98,
      "effectiveNetPerUnit": 2.99,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0,
      "transactionScenario": {
        "thresholdType": "QUANTITY",
        "thresholdAmount": 2,
        "currentProgress": 2,
        "optimalQuantity": 2,
        "savingsExplanation": "Buy exactly 2 qualifying items to receive maximum reward."
      },
      "rollingRewardScenario": {
        "transaction1": {
          "title": "Transaction 1: 2x L'Oreal Elvive Shampoo or Conditioner (12.6 oz)",
          "items": "2x qualifying items",
          "retailPrice": 10.98,
          "couponsApplied": 0,
          "payToday": 10.98,
          "earnRewards": 5,
          "rewardName": "$5.00 CVS ExtraBucks",
          "instructions": "Pay $10.98 at the register. Your receipt will print $5.00 in ExtraBucks immediately."
        },
        "transaction2": {
          "title": "Transaction 2: Roll into Next Item (e.g. Shampoo or Groceries)",
          "items": "Second transaction items (valued at $6.00+)",
          "retailPrice": 7,
          "rollRewardUsed": 5,
          "additionalCoupons": 1,
          "finalPayToday": 1,
          "netEffectiveBoth": 6.98,
          "instructions": "Scan the $5.00 ExtraBucks earned from Transaction 1 to pay for Transaction 2, reducing your out-of-pocket to near $0!"
        }
      }
    },
    "stacking": {
      "isStackable": false,
      "originalPrice": 10.98,
      "currentSalePrice": 10.98,
      "actualCheckoutPrice": 10.98,
      "estimatedEffectivePrice": 5.98,
      "totalSaved": 5,
      "totalSavedPercentage": 45.5,
      "components": [
        {
          "title": "$5.00 CVS ExtraBucks Rewards (Buy 2 Get $5)",
          "type": "rebate",
          "discountAmount": 5,
          "description": "Store reward earned (EARNED FOR NEXT TRANSACTION)",
          "permitted": true,
          "confidence": 99
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Hair Care: $5 ExtraBucks WYB 2",
      "inStoreOnly": false
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Hair Care: $5 ExtraBucks WYB 2",
      "inStoreOnly": false
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-11-29T00:00:00Z",
      "lastSuccessful": "2026-11-29T00:00:00Z",
      "method": "official_api_feed",
      "source": "Krazy Coupon Lady / Southern Savers — CVS ad Nov 29–Dec 5, 2026",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-12-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 98,
      "label": "Weekly Ad (Ends Dec 5, 2026)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 10.98,
      "originalPrice": 10.98,
      "lowestObserved": 5.98,
      "highestObserved": 10.98,
      "typicalHistoricalPrice": 9.88,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "EXCELLENT_DEAL",
      "verdictReason": "Legitimate stacked deal: regular retail $10.98 dropped to $10.98 at register, then receiving $5.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 10.98,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-11-29",
          "price": 5.98,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "No clipping required — just scan your ExtraCare card.",
      "Add 2x qualifying item(s) to your cart.",
      "Pay $10.98 at the register or online checkout.",
      "Your receipt will print $5.00 in ExtraBucks immediately."
    ],
    "createdAt": "2026-11-29T00:00:00Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "loreal",
      "elvive",
      "shampoo",
      "hair care",
      "extrabucks"
    ]
  },
  {
    "id": "deal-cvs-gain-liquid-3x-nov29",
    "title": "Gain Liquid Laundry Detergent (3-Pack): $13.97 total ($4.66 each) after $6 Coupons & $10 ExtraBucks",
    "description": "Buy 3 Gain Liquid Laundry Detergent (60 oz) at $9.99 each ($29.97 total). Clip three $2.00 Gain Liquid digitals ($6.00 off) to pay $23.97 at register. You earn $10.00 ExtraBucks (Spend $30 Get $10 P&G, limit 1) — net $13.97 total, $4.66 each.",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "SPEND_X_GET_Y",
    "discountDisplay": "$13.97 for 3 ($4.66 ea)",
    "category": "Household & Cleaning",
    "subcategory": "Laundry & Dish",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/household/laundry",
    "directMerchantUrl": "https://www.cvs.com/shop/household/laundry",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 29.97,
    "currentPrice": 29.97,
    "outOfPocketPrice": 23.97,
    "estimatedFinalPrice": 13.97,
    "estimatedSavingsDollar": 16,
    "estimatedSavingsPercent": 53.4,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "3x Gain Liquid Laundry Detergent (60 oz)",
      "quantityRequired": 3,
      "regularUnitPrice": 9.99,
      "regularTotalPrice": 29.97,
      "saleUnitPrice": 9.99,
      "saleTotalPrice": 29.97,
      "salePromotionType": "SALE_PRICE",
      "coupons": [
        {
          "title": "$2.00 off Gain Liquid Laundry Detergent 60 oz Digital Manufacturer Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 2,
          "clipRequired": true,
          "source": "CVS App Send to Card",
          "restrictions": "Limit 1 coupon per purchase"
        },
        {
          "title": "$2.00 off Gain Liquid Laundry Detergent 60 oz Digital Manufacturer Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 2,
          "clipRequired": true,
          "source": "CVS App Send to Card",
          "restrictions": "Limit 1 coupon per purchase"
        },
        {
          "title": "$2.00 off Gain Liquid Laundry Detergent 60 oz Digital Manufacturer Coupon",
          "type": "MANUFACTURER",
          "discountAmount": 2,
          "clipRequired": true,
          "source": "CVS App Send to Card",
          "restrictions": "Limit 1 coupon per purchase"
        }
      ],
      "totalCouponsDiscount": 6,
      "outOfPocketToday": 23.97,
      "rewardsEarned": [
        {
          "name": "$10.00 CVS ExtraBucks Rewards (Spend $30 Get $10)",
          "type": "EXTRABUCKS",
          "amount": 10,
          "timing": "EARNED_FOR_NEXT_TRANSACTION",
          "expirationDays": 14,
          "rollingAllowed": true
        }
      ],
      "totalRewardsEarned": 10,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 13.97,
      "effectiveNetPerUnit": 4.66,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0,
      "transactionScenario": {
        "thresholdType": "SPEND",
        "thresholdAmount": 30,
        "currentProgress": 29.97,
        "optimalQuantity": 3,
        "savingsExplanation": "Reach $30 qualifying spend before coupons to trigger $10 in rewards."
      },
      "rollingRewardScenario": {
        "transaction1": {
          "title": "Transaction 1: 3x Gain Liquid Laundry Detergent (60 oz)",
          "items": "3x qualifying items",
          "retailPrice": 29.97,
          "couponsApplied": 6,
          "payToday": 23.97,
          "earnRewards": 10,
          "rewardName": "$10.00 CVS ExtraBucks",
          "instructions": "Pay $23.97 at the register. Your receipt will print $10.00 in ExtraBucks immediately."
        },
        "transaction2": {
          "title": "Transaction 2: Roll into Next Item (e.g. Shampoo or Groceries)",
          "items": "Second transaction items (valued at $11.00+)",
          "retailPrice": 12,
          "rollRewardUsed": 10,
          "additionalCoupons": 1,
          "finalPayToday": 1,
          "netEffectiveBoth": 14.97,
          "instructions": "Scan the $10.00 ExtraBucks earned from Transaction 1 to pay for Transaction 2, reducing your out-of-pocket to near $0!"
        }
      }
    },
    "stacking": {
      "isStackable": true,
      "originalPrice": 29.97,
      "currentSalePrice": 29.97,
      "actualCheckoutPrice": 23.97,
      "estimatedEffectivePrice": 13.97,
      "totalSaved": 16,
      "totalSavedPercentage": 53.4,
      "components": [
        {
          "title": "$2.00 off Gain Liquid Laundry Detergent 60 oz Digital Manufacturer Coupon",
          "type": "mfr_coupon",
          "discountAmount": 2,
          "description": "CVS App Send to Card • Limit 1 coupon per purchase",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$2.00 off Gain Liquid Laundry Detergent 60 oz Digital Manufacturer Coupon",
          "type": "mfr_coupon",
          "discountAmount": 2,
          "description": "CVS App Send to Card • Limit 1 coupon per purchase",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$2.00 off Gain Liquid Laundry Detergent 60 oz Digital Manufacturer Coupon",
          "type": "mfr_coupon",
          "discountAmount": 2,
          "description": "CVS App Send to Card • Limit 1 coupon per purchase",
          "permitted": true,
          "confidence": 99
        },
        {
          "title": "$10.00 CVS ExtraBucks Rewards (Spend $30 Get $10)",
          "type": "rebate",
          "discountAmount": 10,
          "description": "Store reward earned (EARNED FOR NEXT TRANSACTION)",
          "permitted": true,
          "confidence": 99
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "P&G Household Event: Spend $30 Get $10 ExtraBucks",
      "inStoreOnly": false
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "P&G Household Event: Spend $30 Get $10 ExtraBucks",
      "inStoreOnly": false
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-11-29T00:00:00Z",
      "lastSuccessful": "2026-11-29T00:00:00Z",
      "method": "official_api_feed",
      "source": "Krazy Coupon Lady / Southern Savers — CVS ad Nov 29–Dec 5, 2026",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-12-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 98,
      "label": "Weekly Ad (Ends Dec 5, 2026)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 29.97,
      "originalPrice": 29.97,
      "lowestObserved": 13.97,
      "highestObserved": 29.97,
      "typicalHistoricalPrice": 26.97,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "EXCELLENT_DEAL",
      "verdictReason": "Legitimate stacked deal: regular retail $29.97 dropped to $23.97 at register, then receiving $10.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 29.97,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-11-29",
          "price": 13.97,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "Clip the digital coupons: $2.00 off Gain Liquid Laundry Detergent 60 oz Digital Manufacturer Coupon, $2.00 off Gain Liquid Laundry Detergent 60 oz Digital Manufacturer Coupon, $2.00 off Gain Liquid Laundry Detergent 60 oz Digital Manufacturer Coupon.",
      "Add 3x qualifying item(s) to your cart.",
      "Pay $23.97 at the register or online checkout.",
      "Your receipt will print $10.00 in ExtraBucks immediately."
    ],
    "createdAt": "2026-11-29T00:00:00Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "gain",
      "laundry",
      "extrabucks",
      "spend 30 get 10",
      "household",
      "digital coupon"
    ]
  },
  {
    "id": "deal-cvs-burts-bees-mask-nov29",
    "title": "Burt's Bees Facial Sheet Mask (2-Pack): $3.98 total ($1.99 each) after $3 ExtraBucks",
    "description": "Buy 2 Burt's Bees Facial Sheet Masks at $3.49 each ($6.98 total). No coupon needed — you earn $3.00 ExtraBucks (Buy 2 Get $3, limit 1), so the net is $3.98 total, $1.99 each.",
    "storeId": "store-cvs",
    "storeName": "CVS Pharmacy",
    "storeLogo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "storeDomain": "cvs.com",
    "dealType": "EXTRABUCKS",
    "discountDisplay": "$3.98 for 2 ($1.99 ea)",
    "category": "Beauty",
    "subcategory": "Skin Care",
    "retailerCategory": "PHARMACY / HEALTH",
    "targetUrl": "https://www.cvs.com/shop/beauty/skin-care",
    "directMerchantUrl": "https://www.cvs.com/shop/beauty/skin-care",
    "isAffiliateLink": false,
    "channel": "ONLINE_AND_IN_STORE",
    "geoAvailabilityText": "Nationwide at all CVS locations & cvs.com with ExtraCare",
    "country": "US",
    "currency": "USD",
    "freeClassification": "NOT_FREE",
    "originalPrice": 6.98,
    "currentPrice": 6.98,
    "outOfPocketPrice": 6.98,
    "estimatedFinalPrice": 3.98,
    "estimatedSavingsDollar": 3,
    "estimatedSavingsPercent": 43,
    "isMoneyMaker": false,
    "moneyMakerAmount": 0,
    "savingsRecipe": {
      "whatToBuy": "2x Burt's Bees Facial Sheet Mask",
      "quantityRequired": 2,
      "regularUnitPrice": 3.49,
      "regularTotalPrice": 6.98,
      "saleUnitPrice": 3.49,
      "saleTotalPrice": 6.98,
      "salePromotionType": "SALE_PRICE",
      "coupons": [],
      "totalCouponsDiscount": 0,
      "outOfPocketToday": 6.98,
      "rewardsEarned": [
        {
          "name": "$3.00 CVS ExtraBucks Rewards (Buy 2 Get $3)",
          "type": "EXTRABUCKS",
          "amount": 3,
          "timing": "EARNED_FOR_NEXT_TRANSACTION",
          "expirationDays": 14,
          "rollingAllowed": true
        }
      ],
      "totalRewardsEarned": 3,
      "cashbackRebates": [],
      "totalCashbackRebates": 0,
      "effectiveNetCost": 3.98,
      "effectiveNetPerUnit": 1.99,
      "isMoneyMaker": false,
      "moneyMakerAmount": 0,
      "transactionScenario": {
        "thresholdType": "QUANTITY",
        "thresholdAmount": 2,
        "currentProgress": 2,
        "optimalQuantity": 2,
        "savingsExplanation": "Buy exactly 2 qualifying items to receive maximum reward."
      },
      "rollingRewardScenario": {
        "transaction1": {
          "title": "Transaction 1: 2x Burt's Bees Facial Sheet Mask",
          "items": "2x qualifying items",
          "retailPrice": 6.98,
          "couponsApplied": 0,
          "payToday": 6.98,
          "earnRewards": 3,
          "rewardName": "$3.00 CVS ExtraBucks",
          "instructions": "Pay $6.98 at the register. Your receipt will print $3.00 in ExtraBucks immediately."
        },
        "transaction2": {
          "title": "Transaction 2: Roll into Next Item (e.g. Shampoo or Groceries)",
          "items": "Second transaction items (valued at $4.00+)",
          "retailPrice": 5,
          "rollRewardUsed": 3,
          "additionalCoupons": 1,
          "finalPayToday": 1,
          "netEffectiveBoth": 4.98,
          "instructions": "Scan the $3.00 ExtraBucks earned from Transaction 1 to pay for Transaction 2, reducing your out-of-pocket to near $0!"
        }
      }
    },
    "stacking": {
      "isStackable": false,
      "originalPrice": 6.98,
      "currentSalePrice": 6.98,
      "actualCheckoutPrice": 6.98,
      "estimatedEffectivePrice": 3.98,
      "totalSaved": 3,
      "totalSavedPercentage": 43,
      "components": [
        {
          "title": "$3.00 CVS ExtraBucks Rewards (Buy 2 Get $3)",
          "type": "rebate",
          "discountAmount": 3,
          "description": "Store reward earned (EARNED FOR NEXT TRANSACTION)",
          "permitted": true,
          "confidence": 99
        }
      ]
    },
    "dealScore": null,
    "dealScoreLabel": "Outstanding Deal",
    "dataConfidence": null,
    "loyaltyRequired": true,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyActionText": "Scan free CVS ExtraCare card or enter registered phone number at checkout.",
    "weeklyAd": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Skin Care: $3 ExtraBucks WYB 2",
      "inStoreOnly": false
    },
    "isWeeklyAdDeal": true,
    "weeklyAdInfo": {
      "circularName": "CVS Weekly Ad (Nov 29–Dec 5, 2026)",
      "startDate": "2026-11-29",
      "endDate": "2026-12-05",
      "featuredCategory": "Skin Care: $3 ExtraBucks WYB 2",
      "inStoreOnly": false
    },
    "verification": {
      "status": "VERIFIED_ACTIVE",
      "lastChecked": "2026-11-29T00:00:00Z",
      "lastSuccessful": "2026-11-29T00:00:00Z",
      "method": "official_api_feed",
      "source": "Krazy Coupon Lady / Southern Savers — CVS ad Nov 29–Dec 5, 2026",
      "confidenceScore": null,
      "userConfirmations": 0,
      "userFailureReports": 1,
      "lastUserConfirmedAgo": "3 minutes ago",
      "verificationAgeHours": 0.1,
      "isOutdatedVerification": false
    },
    "expiration": {
      "expirationDate": "2026-12-05T23:59:59Z",
      "expirationSource": "retailer_terms",
      "expirationConfidence": 98,
      "label": "Weekly Ad (Ends Dec 5, 2026)",
      "isExpiringSoon": false,
      "isExpired": false,
      "daysRemaining": 6
    },
    "priceAnalysis": {
      "currentPrice": 6.98,
      "originalPrice": 6.98,
      "lowestObserved": 3.98,
      "highestObserved": 6.98,
      "typicalHistoricalPrice": 6.28,
      "isRealDiscount": true,
      "historicalSaleFrequency": "Frequent",
      "verdict": "EXCELLENT_DEAL",
      "verdictReason": "Legitimate stacked deal: regular retail $6.98 dropped to $6.98 at register, then receiving $3.00 in ExtraBucks.",
      "history": [
        {
          "date": "2026-07-01",
          "price": 6.98,
          "retailer": "CVS Pharmacy"
        },
        {
          "date": "2026-11-29",
          "price": 3.98,
          "retailer": "CVS Pharmacy",
          "event": "Weekly Ad + Digital Coupon Stack"
        }
      ]
    },
    "howToGetSteps": [
      "Open the CVS app and sign in with your free ExtraCare account.",
      "No clipping required — just scan your ExtraCare card.",
      "Add 2x qualifying item(s) to your cart.",
      "Pay $6.98 at the register or online checkout.",
      "Your receipt will print $3.00 in ExtraBucks immediately."
    ],
    "createdAt": "2026-11-29T00:00:00Z",
    "popularityCount": 0,
    "tags": [
      "cvs",
      "burts bees",
      "face mask",
      "skincare",
      "extrabucks",
      "beauty"
    ]
  }
];

export function getFallbackDeals(now: number = Date.now()): Deal[] {
  return sanitizeDeals(FALLBACK_DEALS_RAW, now);
}

/** Live-at-import snapshot for legacy callers; prefer getFallbackDeals(). */
export const FALLBACK_DEALS: Deal[] = getFallbackDeals();

const FALLBACK_STORES_RAW: Store[] = [
  {
    "id": "store-kroger",
    "name": "Kroger",
    "slug": "kroger",
    "domain": "kroger.com",
    "logo": "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Groceries & Food",
    "retailerCategory": "GROCERY",
    "description": "America’s largest supermarket chain with fresh produce, meat, bakery, and digital 5x fuel point savings.",
    "cashbackRate": 1.5,
    "allowsStacking": true,
    "couponCount": 24,
    "dealCount": 142,
    "popularDiscountText": "$1.89/lb Chicken + 5x Fuel Points",
    "verifiedScore": null,
    "loyaltyProgramName": "Kroger Plus Card",
    "loyaltyProgramPerk": "Digital Coupons & $1/gal Fuel Points",
    "hasWeeklyAd": true,
    "weeklyAdCount": 45,
    "digitalCouponsCount": 88,
    "rewardsCount": 12,
    "inStoreLocationsCount": 2750
  },
  {
    "id": "store-aldi",
    "name": "ALDI",
    "slug": "aldi",
    "domain": "aldi.us",
    "logo": "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Groceries & Food",
    "retailerCategory": "GROCERY",
    "description": "No-frills grocery retailer offering everyday low prices on quality private label foods and weekly ALDI Finds.",
    "cashbackRate": 0,
    "allowsStacking": false,
    "couponCount": 8,
    "dealCount": 65,
    "popularDiscountText": "$1.49 Fresh Strawberries & Produce",
    "verifiedScore": null,
    "loyaltyProgramName": "No Membership Needed",
    "loyaltyProgramPerk": "Everyday direct wholesale markdowns",
    "hasWeeklyAd": true,
    "weeklyAdCount": 32,
    "digitalCouponsCount": 0,
    "rewardsCount": 0,
    "inStoreLocationsCount": 2300
  },
  {
    "id": "store-costco",
    "name": "Costco Wholesale",
    "slug": "costco",
    "domain": "costco.com",
    "logo": "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Groceries & Food",
    "retailerCategory": "GROCERY",
    "description": "Wholesale warehouse club providing bulk groceries, Kirkland Signature items, electronics, and discount fuel.",
    "cashbackRate": 2,
    "allowsStacking": false,
    "couponCount": 18,
    "dealCount": 120,
    "popularDiscountText": "$3.50 Off Kirkland Paper Towels",
    "verifiedScore": null,
    "loyaltyProgramName": "Costco Gold Star Membership",
    "loyaltyProgramPerk": "Warehouse instant savings & 2% Executive Reward",
    "hasWeeklyAd": true,
    "weeklyAdCount": 50,
    "digitalCouponsCount": 0,
    "rewardsCount": 6,
    "inStoreLocationsCount": 600
  },
  {
    "id": "store-samsclub",
    "name": "Sam's Club",
    "slug": "sams-club",
    "domain": "samsclub.com",
    "logo": "https://images.unsplash.com/photo-1580910051074-3eb694886505?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Groceries & Food",
    "retailerCategory": "GROCERY",
    "description": "Bulk wholesale club with Member’s Mark pantry staples, Scan & Go mobile checkout, and Instant Savings.",
    "cashbackRate": 3,
    "allowsStacking": false,
    "couponCount": 22,
    "dealCount": 110,
    "popularDiscountText": "Instant Savings Book + 50% Off First Year Club Pass",
    "verifiedScore": null,
    "loyaltyProgramName": "Sam's Club Membership",
    "loyaltyProgramPerk": "Scan & Go Instant Savings + Sam’s Cash",
    "hasWeeklyAd": true,
    "weeklyAdCount": 40,
    "digitalCouponsCount": 15,
    "rewardsCount": 8,
    "inStoreLocationsCount": 600
  },
  {
    "id": "store-meijer",
    "name": "Meijer",
    "slug": "meijer",
    "domain": "meijer.com",
    "logo": "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Groceries & Food",
    "retailerCategory": "GROCERY",
    "description": "Midwestern supercenter pioneer combining full grocery supermarket with department store savings and mPerks.",
    "cashbackRate": 1,
    "allowsStacking": true,
    "couponCount": 30,
    "dealCount": 95,
    "popularDiscountText": "mPerks Buy 5 Save $5 & 10 for $10 with 11th Free",
    "verifiedScore": null,
    "loyaltyProgramName": "Meijer mPerks",
    "loyaltyProgramPerk": "Personalized reward points & stackable manufacturer digital coupons",
    "hasWeeklyAd": true,
    "weeklyAdCount": 38,
    "digitalCouponsCount": 75,
    "rewardsCount": 14,
    "inStoreLocationsCount": 260
  },
  {
    "id": "store-hyvee",
    "name": "Hy-Vee",
    "slug": "hy-vee",
    "domain": "hy-vee.com",
    "logo": "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Groceries & Food",
    "retailerCategory": "GROCERY",
    "description": "Employee-owned Midwest supermarket chain known for friendly service, fuel saver discounts, and bakery specials.",
    "cashbackRate": 1,
    "allowsStacking": true,
    "couponCount": 19,
    "dealCount": 82,
    "popularDiscountText": "Hy-Vee Fuel Saver + Red Hot Weekend Specials",
    "verifiedScore": null,
    "loyaltyProgramName": "Hy-Vee Fuel Saver + Perks",
    "loyaltyProgramPerk": "$0.20 to $1.00/gal gas savings per qualifying item",
    "hasWeeklyAd": true,
    "weeklyAdCount": 28,
    "digitalCouponsCount": 50,
    "rewardsCount": 10,
    "inStoreLocationsCount": 285
  },
  {
    "id": "store-publix",
    "name": "Publix",
    "slug": "publix",
    "domain": "publix.com",
    "logo": "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Groceries & Food",
    "retailerCategory": "GROCERY",
    "description": "Premier Southeastern supermarket chain famed for famous weekly BOGO deals and Club Publix perks.",
    "cashbackRate": 1,
    "allowsStacking": true,
    "couponCount": 26,
    "dealCount": 115,
    "popularDiscountText": "Weekly BOGO Free Extravaganza",
    "verifiedScore": null,
    "loyaltyProgramName": "Club Publix",
    "loyaltyProgramPerk": "Weekly BOGO preview + $5 birthday perk",
    "hasWeeklyAd": true,
    "weeklyAdCount": 42,
    "digitalCouponsCount": 65,
    "rewardsCount": 8,
    "inStoreLocationsCount": 1350
  },
  {
    "id": "store-traderjoes",
    "name": "Trader Joe's",
    "slug": "trader-joes",
    "domain": "traderjoes.com",
    "logo": "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Groceries & Food",
    "retailerCategory": "GROCERY",
    "description": "Neighborhood grocery oasis featuring inventive private-label foods, snacks, and seasonal Fearless Flyer staples.",
    "cashbackRate": 0,
    "allowsStacking": false,
    "couponCount": 4,
    "dealCount": 40,
    "popularDiscountText": "Fearless Flyer Everyday Low Price Guarantee",
    "verifiedScore": null,
    "loyaltyProgramName": "Fearless Flyer Direct",
    "loyaltyProgramPerk": "No card or coupon needed—flat direct price",
    "hasWeeklyAd": true,
    "weeklyAdCount": 15,
    "digitalCouponsCount": 0,
    "rewardsCount": 0,
    "inStoreLocationsCount": 560
  },
  {
    "id": "store-cvs",
    "name": "CVS Pharmacy",
    "slug": "cvs",
    "domain": "cvs.com",
    "logo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Health & Pharmacy",
    "retailerCategory": "PHARMACY / HEALTH",
    "description": "America’s leading retail pharmacy providing prescriptions, ExtraCare rewards, ExtraBucks, and health wellness essentials.",
    "cashbackRate": 4,
    "allowsStacking": true,
    "couponCount": 35,
    "dealCount": 180,
    "popularDiscountText": "$5 ExtraBucks + BOGO Free Vitamins",
    "verifiedScore": null,
    "loyaltyProgramName": "CVS ExtraCare",
    "loyaltyProgramPerk": "2% back in ExtraBucks + send-to-card manufacturer coupon stacking",
    "hasWeeklyAd": true,
    "weeklyAdCount": 65,
    "digitalCouponsCount": 120,
    "rewardsCount": 25,
    "inStoreLocationsCount": 9600
  },
  {
    "id": "store-walgreens",
    "name": "Walgreens",
    "slug": "walgreens",
    "domain": "walgreens.com",
    "logo": "https://images.unsplash.com/photo-1576602976047-174e57a47881?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Health & Pharmacy",
    "retailerCategory": "PHARMACY / HEALTH",
    "description": "Trusted neighborhood pharmacy offering photo printing, weekly circular deals, and myWalgreens cash rewards.",
    "cashbackRate": 3.5,
    "allowsStacking": true,
    "couponCount": 32,
    "dealCount": 165,
    "popularDiscountText": "myWalgreens $1.25 Clip Paper Towels + 1% to 5% Cash",
    "verifiedScore": null,
    "loyaltyProgramName": "myWalgreens",
    "loyaltyProgramPerk": "Unlock sale prices, 1-5% Walgreens cash, and fast 30-min pickup",
    "hasWeeklyAd": true,
    "weeklyAdCount": 55,
    "digitalCouponsCount": 110,
    "rewardsCount": 20,
    "inStoreLocationsCount": 8900
  },
  {
    "id": "store-riteaid",
    "name": "Rite Aid",
    "slug": "rite-aid",
    "domain": "riteaid.com",
    "logo": "https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Health & Pharmacy",
    "retailerCategory": "PHARMACY / HEALTH",
    "description": "Full-service pharmacy and wellness destination with Rite Aid Rewards and digital pharmacy refills.",
    "cashbackRate": 2,
    "allowsStacking": true,
    "couponCount": 15,
    "dealCount": 75,
    "popularDiscountText": "Rite Aid Rewards Bonus Points & Weekly Ad",
    "verifiedScore": null,
    "loyaltyProgramName": "Rite Aid Rewards",
    "loyaltyProgramPerk": "Earn points convert to Rite Aid cash for prescription copays and store items",
    "hasWeeklyAd": true,
    "weeklyAdCount": 25,
    "digitalCouponsCount": 40,
    "rewardsCount": 10,
    "inStoreLocationsCount": 1700
  },
  {
    "id": "store-walmart",
    "name": "Walmart",
    "slug": "walmart",
    "domain": "walmart.com",
    "logo": "https://images.unsplash.com/photo-1580910051074-3eb694886505?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "General Merchandise",
    "retailerCategory": "GENERAL RETAIL",
    "description": "Everyday Low Prices on groceries, electronics, home goods, apparel, auto service, and pharmacy.",
    "cashbackRate": 3,
    "allowsStacking": false,
    "couponCount": 45,
    "dealCount": 320,
    "popularDiscountText": "Rollbacks up to 40% Off + Walmart Cash Rebates",
    "verifiedScore": null,
    "loyaltyProgramName": "Walmart+ & Walmart Cash",
    "loyaltyProgramPerk": "Manufacturer cashback direct to bank/account + free grocery delivery",
    "hasWeeklyAd": true,
    "weeklyAdCount": 60,
    "digitalCouponsCount": 85,
    "rewardsCount": 18,
    "inStoreLocationsCount": 4700
  },
  {
    "id": "store-target",
    "name": "Target",
    "slug": "target",
    "domain": "target.com",
    "logo": "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "General Merchandise",
    "retailerCategory": "GENERAL RETAIL",
    "description": "Trendy essentials, groceries, apparel, and home decor with automatic Target Circle savings.",
    "cashbackRate": 2,
    "allowsStacking": true,
    "couponCount": 38,
    "dealCount": 260,
    "popularDiscountText": "Target Circle: Spend $50 Get $15 Gift Card + 5% RedCard",
    "verifiedScore": null,
    "loyaltyProgramName": "Target Circle",
    "loyaltyProgramPerk": "Automatic deals applied at checkout + 5% with Circle Card",
    "hasWeeklyAd": true,
    "weeklyAdCount": 52,
    "digitalCouponsCount": 95,
    "rewardsCount": 15,
    "inStoreLocationsCount": 1950
  },
  {
    "id": "store-dollargeneral",
    "name": "Dollar General",
    "slug": "dollar-general",
    "domain": "dollargeneral.com",
    "logo": "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Household & Cleaning",
    "retailerCategory": "GENERAL RETAIL",
    "description": "Convenient neighborhood discount store with DG Digital Coupons, $5 off $25 Saturday events, and brand-name pantry staples.",
    "cashbackRate": 1.5,
    "allowsStacking": true,
    "couponCount": 28,
    "dealCount": 140,
    "popularDiscountText": "$5 OFF $25 Saturday Coupon + Stacked Manufacturer Clips",
    "verifiedScore": null,
    "loyaltyProgramName": "DG Digital Coupons",
    "loyaltyProgramPerk": "Exclusive $5 off $25 Saturday coupon + in-app coupon clipping",
    "hasWeeklyAd": true,
    "weeklyAdCount": 35,
    "digitalCouponsCount": 90,
    "rewardsCount": 12,
    "inStoreLocationsCount": 19000
  },
  {
    "id": "store-dollartree",
    "name": "Dollar Tree",
    "slug": "dollar-tree",
    "domain": "dollartree.com",
    "logo": "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Household & Cleaning",
    "retailerCategory": "GENERAL RETAIL",
    "description": "Extreme value retailer offering $1.25 items across household cleaning, party supplies, snacks, and seasonal items.",
    "cashbackRate": 1,
    "allowsStacking": false,
    "couponCount": 10,
    "dealCount": 60,
    "popularDiscountText": "$1.25 Value Deals on Household & Crafts",
    "verifiedScore": null,
    "loyaltyProgramName": "Dollar Tree Value Seekers",
    "loyaltyProgramPerk": "Early notice on seasonal truckloads and craft supply drops",
    "hasWeeklyAd": true,
    "weeklyAdCount": 20,
    "digitalCouponsCount": 0,
    "rewardsCount": 0,
    "inStoreLocationsCount": 8000
  },
  {
    "id": "store-familydollar",
    "name": "Family Dollar",
    "slug": "family-dollar",
    "domain": "familydollar.com",
    "logo": "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Household & Cleaning",
    "retailerCategory": "GENERAL RETAIL",
    "description": "Neighborhood discount store featuring Smart Coupons, weekly circulars, and affordable family supplies.",
    "cashbackRate": 1,
    "allowsStacking": true,
    "couponCount": 20,
    "dealCount": 85,
    "popularDiscountText": "Smart Coupons: $5 off $25 & BOGO 50% Apparel",
    "verifiedScore": null,
    "loyaltyProgramName": "Smart Coupons",
    "loyaltyProgramPerk": "In-app digital coupon wallet clipped directly to phone number",
    "hasWeeklyAd": true,
    "weeklyAdCount": 30,
    "digitalCouponsCount": 60,
    "rewardsCount": 5,
    "inStoreLocationsCount": 8200
  },
  {
    "id": "store-homedepot",
    "name": "The Home Depot",
    "slug": "home-depot",
    "domain": "homedepot.com",
    "logo": "https://images.unsplash.com/photo-1581783342308-f792dbdd27c5?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Home & Garden",
    "retailerCategory": "HOME IMPROVEMENT",
    "description": "World’s largest home improvement specialty retailer with tools, lumber, appliances, lawn & garden, and ProXtra rewards.",
    "cashbackRate": 2,
    "allowsStacking": false,
    "couponCount": 25,
    "dealCount": 190,
    "popularDiscountText": "Special Buy of the Day + Milwaukee/DeWalt Tool Bundles",
    "verifiedScore": null,
    "loyaltyProgramName": "Home Depot ProXtra & Perks",
    "loyaltyProgramPerk": "Personalized volume pricing and tool rental credits",
    "hasWeeklyAd": true,
    "weeklyAdCount": 45,
    "digitalCouponsCount": 20,
    "rewardsCount": 8,
    "inStoreLocationsCount": 2300
  },
  {
    "id": "store-lowes",
    "name": "Lowe's",
    "slug": "lowes",
    "domain": "lowes.com",
    "logo": "https://images.unsplash.com/photo-1581783342308-f792dbdd27c5?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Home & Garden",
    "retailerCategory": "HOME IMPROVEMENT",
    "description": "Major home improvement retailer offering MyLowe’s Rewards, daily flash deals, Craftsman/Kobalt tools, and major appliances.",
    "cashbackRate": 2.5,
    "allowsStacking": true,
    "couponCount": 22,
    "dealCount": 175,
    "popularDiscountText": "MyLowe’s Rewards: Earn Points + 5% with Lowe’s Card",
    "verifiedScore": null,
    "loyaltyProgramName": "MyLowe's Rewards",
    "loyaltyProgramPerk": "Earn points towards MyLowe’s Money on every DIY purchase",
    "hasWeeklyAd": true,
    "weeklyAdCount": 40,
    "digitalCouponsCount": 30,
    "rewardsCount": 10,
    "inStoreLocationsCount": 1730
  },
  {
    "id": "store-menards",
    "name": "Menards",
    "slug": "menards",
    "domain": "menards.com",
    "logo": "https://images.unsplash.com/photo-1581783342308-f792dbdd27c5?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Home & Garden",
    "retailerCategory": "HOME IMPROVEMENT",
    "description": "Midwest home improvement leader famous for the legendary 11% Mail-In Rebate on virtually everything in the store.",
    "cashbackRate": 1,
    "allowsStacking": true,
    "couponCount": 12,
    "dealCount": 95,
    "popularDiscountText": "11% OFF Everything Mail-In Rebate Sale",
    "verifiedScore": null,
    "loyaltyProgramName": "Menards 11% Rebate Program",
    "loyaltyProgramPerk": "Receive 11% back in store merchandise credit certificates on all purchases",
    "hasWeeklyAd": true,
    "weeklyAdCount": 35,
    "digitalCouponsCount": 10,
    "rewardsCount": 4,
    "inStoreLocationsCount": 335
  },
  {
    "id": "store-harborfreight",
    "name": "Harbor Freight Tools",
    "slug": "harbor-freight",
    "domain": "harborfreight.com",
    "logo": "https://images.unsplash.com/photo-1581783342308-f792dbdd27c5?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Home & Garden",
    "retailerCategory": "HOME IMPROVEMENT",
    "description": "High-value hand tools, generators, power tools, and automotive diagnostic gear with Inside Track Club savings.",
    "cashbackRate": 2,
    "allowsStacking": false,
    "couponCount": 30,
    "dealCount": 130,
    "popularDiscountText": "20% OFF Single Item Coupon + Free Gift with Purchase",
    "verifiedScore": null,
    "loyaltyProgramName": "Inside Track Club",
    "loyaltyProgramPerk": "Exclusive member pricing on 200+ top tools every month",
    "hasWeeklyAd": true,
    "weeklyAdCount": 30,
    "digitalCouponsCount": 45,
    "rewardsCount": 6,
    "inStoreLocationsCount": 1400
  },
  {
    "id": "store-tractorsupply",
    "name": "Tractor Supply Co.",
    "slug": "tractor-supply",
    "domain": "tractorsupply.com",
    "logo": "https://images.unsplash.com/photo-1581783342308-f792dbdd27c5?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Home & Garden",
    "retailerCategory": "HOME IMPROVEMENT",
    "description": "For Life Out Here: Farm supplies, pet food, workwear, lawn tractors, fencing, and Neighbor’s Club rewards.",
    "cashbackRate": 2,
    "allowsStacking": true,
    "couponCount": 16,
    "dealCount": 88,
    "popularDiscountText": "Neighbor’s Club Rewards: Earn Points on Feed, Tools & Workwear",
    "verifiedScore": null,
    "loyaltyProgramName": "Neighbor's Club",
    "loyaltyProgramPerk": "Earn rewards, free trailer rental days, and seasonal coupons",
    "hasWeeklyAd": true,
    "weeklyAdCount": 25,
    "digitalCouponsCount": 20,
    "rewardsCount": 8,
    "inStoreLocationsCount": 2200
  },
  {
    "id": "store-autozone",
    "name": "AutoZone",
    "slug": "autozone",
    "domain": "autozone.com",
    "logo": "https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Automotive & Hardware",
    "retailerCategory": "AUTOMOTIVE",
    "description": "Leading distributor of automotive replacement parts, Duralast batteries, Mobil 1 oil change bundles, and free battery testing.",
    "cashbackRate": 3,
    "allowsStacking": false,
    "couponCount": 20,
    "dealCount": 105,
    "popularDiscountText": "$36.99 Mobil 1 Oil + Filter Bundle + $20 AutoZone Reward",
    "verifiedScore": null,
    "loyaltyProgramName": "AutoZone Rewards",
    "loyaltyProgramPerk": "Make 5 purchases of $20+ and receive a $20 reward certificate",
    "hasWeeklyAd": true,
    "weeklyAdCount": 25,
    "digitalCouponsCount": 15,
    "rewardsCount": 6,
    "inStoreLocationsCount": 6300
  },
  {
    "id": "store-oreilly",
    "name": "O'Reilly Auto Parts",
    "slug": "oreilly-auto-parts",
    "domain": "oreillyauto.com",
    "logo": "https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Automotive & Hardware",
    "retailerCategory": "AUTOMOTIVE",
    "description": "Better Parts, Better Prices: DIY auto care, brake pad deals, free loaner tools, and O’Rewards points.",
    "cashbackRate": 2.5,
    "allowsStacking": true,
    "couponCount": 18,
    "dealCount": 95,
    "popularDiscountText": "O'Rewards: $5 Reward for Every 150 Points + Castrol Oil Sale",
    "verifiedScore": null,
    "loyaltyProgramName": "O'Rewards",
    "loyaltyProgramPerk": "Earn 1 point per $1 spent. 150 points = $5 reward",
    "hasWeeklyAd": true,
    "weeklyAdCount": 22,
    "digitalCouponsCount": 18,
    "rewardsCount": 5,
    "inStoreLocationsCount": 6000
  },
  {
    "id": "store-advanceauto",
    "name": "Advance Auto Parts",
    "slug": "advance-auto-parts",
    "domain": "advanceautoparts.com",
    "logo": "https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Automotive & Hardware",
    "retailerCategory": "AUTOMOTIVE",
    "description": "Auto parts, wiper blades, DieHard batteries, and Speed Perks loyalty discounts for DIYers.",
    "cashbackRate": 3.5,
    "allowsStacking": true,
    "couponCount": 22,
    "dealCount": 110,
    "popularDiscountText": "15-20% Off Online Code + DieHard Battery Rebates",
    "verifiedScore": null,
    "loyaltyProgramName": "Speed Perks",
    "loyaltyProgramPerk": "$5 Perk bucks on qualifying spend + free curbside pickup in 30 mins",
    "hasWeeklyAd": true,
    "weeklyAdCount": 20,
    "digitalCouponsCount": 25,
    "rewardsCount": 7,
    "inStoreLocationsCount": 4700
  },
  {
    "id": "store-bestbuy",
    "name": "Best Buy",
    "slug": "best-buy",
    "domain": "bestbuy.com",
    "logo": "https://images.unsplash.com/photo-1550009158-9ebf69173e03?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Electronics & Computers",
    "retailerCategory": "ELECTRONICS",
    "description": "Top consumer electronics retailer with Deal of the Day, price matching, Apple, 4K TVs, and My Best Buy perks.",
    "cashbackRate": 1,
    "allowsStacking": false,
    "couponCount": 28,
    "dealCount": 210,
    "popularDiscountText": "Deal of the Day + Up to $300 Off Laptops and 4K Smart TVs",
    "verifiedScore": null,
    "loyaltyProgramName": "My Best Buy",
    "loyaltyProgramPerk": "Free shipping with no minimum + exclusive member pricing drops",
    "hasWeeklyAd": true,
    "weeklyAdCount": 48,
    "digitalCouponsCount": 25,
    "rewardsCount": 10,
    "inStoreLocationsCount": 950
  },
  {
    "id": "store-staples",
    "name": "Staples",
    "slug": "staples",
    "domain": "staples.com",
    "logo": "https://images.unsplash.com/photo-1586075010923-2dd4570fb338?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Office & School",
    "retailerCategory": "OFFICE / SCHOOL",
    "description": "Work and school headquarters with copy & print savings, office chairs, copy paper rebates, and Staples Rewards.",
    "cashbackRate": 3,
    "allowsStacking": true,
    "couponCount": 24,
    "dealCount": 130,
    "popularDiscountText": "$5 Off $25 Copy Paper + Free In-Store Recycling Rewards",
    "verifiedScore": null,
    "loyaltyProgramName": "Staples Easy Rewards",
    "loyaltyProgramPerk": "Earn points on purchases, ink recycling, and printing services",
    "hasWeeklyAd": true,
    "weeklyAdCount": 30,
    "digitalCouponsCount": 35,
    "rewardsCount": 12,
    "inStoreLocationsCount": 1000
  },
  {
    "id": "store-officedepot",
    "name": "Office Depot / OfficeMax",
    "slug": "office-depot",
    "domain": "officedepot.com",
    "logo": "https://images.unsplash.com/photo-1586075010923-2dd4570fb338?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Office & School",
    "retailerCategory": "OFFICE / SCHOOL",
    "description": "Office furniture, tech, school supplies, and 100% back in bonus rewards on qualifying supplies.",
    "cashbackRate": 3.5,
    "allowsStacking": true,
    "couponCount": 20,
    "dealCount": 115,
    "popularDiscountText": "20% Off Regular Priced Item + 100% Back in Bonus Rewards",
    "verifiedScore": null,
    "loyaltyProgramName": "Office Depot Rewards",
    "loyaltyProgramPerk": "2% back in rewards on supplies + $2 back per recycled ink cartridge",
    "hasWeeklyAd": true,
    "weeklyAdCount": 25,
    "digitalCouponsCount": 28,
    "rewardsCount": 8,
    "inStoreLocationsCount": 950
  },
  {
    "id": "store-oldnavy",
    "name": "Old Navy",
    "slug": "old-navy",
    "domain": "oldnavy.gap.com",
    "logo": "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Clothing & Fashion",
    "retailerCategory": "CLOTHING",
    "description": "Everyday budget-friendly fashion for the entire family with 50% Off Steals and Super Cash savings.",
    "cashbackRate": 4,
    "allowsStacking": true,
    "couponCount": 30,
    "dealCount": 160,
    "popularDiscountText": "50% Off Everything Online Event + Earn Super Cash",
    "verifiedScore": null,
    "loyaltyProgramName": "Navyist Rewards",
    "loyaltyProgramPerk": "Earn points at Old Navy, Gap, Banana Republic & Athleta + Super Cash redemption",
    "hasWeeklyAd": true,
    "weeklyAdCount": 35,
    "digitalCouponsCount": 40,
    "rewardsCount": 10,
    "inStoreLocationsCount": 1200
  },
  {
    "id": "store-kohls",
    "name": "Kohl's",
    "slug": "kohls",
    "domain": "kohls.com",
    "logo": "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Clothing & Fashion",
    "retailerCategory": "CLOTHING",
    "description": "Department store savings champion with Kohl’s Cash ($10 for every $50 spent), 15-30% Mystery Codes, and Sephora.",
    "cashbackRate": 3,
    "allowsStacking": true,
    "couponCount": 35,
    "dealCount": 220,
    "popularDiscountText": "Take 15-20% Off + Earn $10 Kohl’s Cash for Every $50",
    "verifiedScore": null,
    "loyaltyProgramName": "Kohl's Rewards",
    "loyaltyProgramPerk": "Earn 5% rewards on every purchase + $10 Kohl’s Cash events",
    "hasWeeklyAd": true,
    "weeklyAdCount": 45,
    "digitalCouponsCount": 50,
    "rewardsCount": 18,
    "inStoreLocationsCount": 1165
  },
  {
    "id": "store-tjmaxx",
    "name": "TJ Maxx / Marshalls",
    "slug": "tj-maxx",
    "domain": "tjmaxx.tjx.com",
    "logo": "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Clothing & Fashion",
    "retailerCategory": "CLOTHING",
    "description": "Off-price department treasure hunt with genuine brand-name clothing, shoes, and home goods 20-60% below retail.",
    "cashbackRate": 1.5,
    "allowsStacking": false,
    "couponCount": 12,
    "dealCount": 105,
    "popularDiscountText": "Designer Clearance Markdowns 50-70% Below Department Stores",
    "verifiedScore": null,
    "loyaltyProgramName": "TJX Rewards",
    "loyaltyProgramPerk": "Earn $10 reward certificates across TJ Maxx, Marshalls, HomeGoods & Sierra",
    "hasWeeklyAd": false,
    "weeklyAdCount": 0,
    "digitalCouponsCount": 0,
    "rewardsCount": 4,
    "inStoreLocationsCount": 3500
  },
  {
    "id": "store-ulta",
    "name": "Ulta Beauty",
    "slug": "ulta",
    "domain": "ulta.com",
    "logo": "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Beauty & Skincare",
    "retailerCategory": "BEAUTY",
    "description": "All Things Beauty, All in One Place: Drugstore to prestige cosmetics, 21 Days of Beauty, and $3.50 off $15 coupons.",
    "cashbackRate": 4,
    "allowsStacking": true,
    "couponCount": 25,
    "dealCount": 155,
    "popularDiscountText": "$3.50 OFF $15 Coupon + 50% Off 21 Days of Beauty Steals",
    "verifiedScore": null,
    "loyaltyProgramName": "Ulta Beauty Rewards",
    "loyaltyProgramPerk": "Points convert directly to dollar discounts on any product or salon service",
    "hasWeeklyAd": true,
    "weeklyAdCount": 40,
    "digitalCouponsCount": 30,
    "rewardsCount": 15,
    "inStoreLocationsCount": 1350
  },
  {
    "id": "store-bathandbodyworks",
    "name": "Bath & Body Works",
    "slug": "bath-and-body-works",
    "domain": "bathandbodyworks.com",
    "logo": "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Beauty & Skincare",
    "retailerCategory": "BEAUTY",
    "description": "World-famous 3-wick candles, Wallflowers fragrance refills, body mist, and $3.95 Hand Soap promotions.",
    "cashbackRate": 2,
    "allowsStacking": true,
    "couponCount": 18,
    "dealCount": 90,
    "popularDiscountText": "Buy 3 Get 3 FREE Body Care + 20% Off Mailer Coupon Stack",
    "verifiedScore": null,
    "loyaltyProgramName": "My Bath & Body Works Rewards",
    "loyaltyProgramPerk": "Free full-size product (up to $16.95 value) with every 100 points earned",
    "hasWeeklyAd": true,
    "weeklyAdCount": 20,
    "digitalCouponsCount": 25,
    "rewardsCount": 8,
    "inStoreLocationsCount": 1800
  },
  {
    "id": "store-dominos",
    "name": "Domino's Pizza",
    "slug": "dominos",
    "domain": "dominos.com",
    "logo": "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Groceries & Food",
    "retailerCategory": "RESTAURANTS / FOOD",
    "description": "Carryout and delivery pizza leader with national $7.99 Mix & Match Deal and Domino’s Rewards.",
    "cashbackRate": 1,
    "allowsStacking": false,
    "couponCount": 15,
    "dealCount": 55,
    "popularDiscountText": "$7.99 Mix & Match Deal (2 or more items: Medium 2-Topping, Bread, Pasta)",
    "verifiedScore": null,
    "loyaltyProgramName": "Domino's Rewards",
    "loyaltyProgramPerk": "Earn 10 points per order. 60 points = Free medium 2-topping pizza",
    "hasWeeklyAd": false,
    "weeklyAdCount": 0,
    "digitalCouponsCount": 20,
    "rewardsCount": 6,
    "inStoreLocationsCount": 6700
  },
  {
    "id": "store-mcdonalds",
    "name": "McDonald's",
    "slug": "mcdonalds",
    "domain": "mcdonalds.com",
    "logo": "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Groceries & Food",
    "retailerCategory": "RESTAURANTS / FOOD",
    "description": "Global fast food favorite featuring the $5 Meal Deal, Free Fry Friday in-app coupon, and MyMcDonald’s Rewards.",
    "cashbackRate": 0,
    "allowsStacking": false,
    "couponCount": 12,
    "dealCount": 45,
    "popularDiscountText": "$5 Meal Deal + Free Medium Fries Every Friday in App",
    "verifiedScore": null,
    "loyaltyProgramName": "MyMcDonald's Rewards",
    "loyaltyProgramPerk": "100 points per $1 spent unlock free burgers, breakfast, and drinks",
    "hasWeeklyAd": false,
    "weeklyAdCount": 0,
    "digitalCouponsCount": 18,
    "rewardsCount": 8,
    "inStoreLocationsCount": 13500
  },
  {
    "id": "store-chewy",
    "name": "Chewy",
    "slug": "chewy",
    "domain": "chewy.com",
    "logo": "https://images.unsplash.com/photo-1548767797-d8c844163c4c?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Pet Supplies",
    "retailerCategory": "PET",
    "description": "Online pet destination with 35% off your first Autoship order, free 1-3 day shipping over $49, and pharmacy care.",
    "cashbackRate": 4,
    "allowsStacking": true,
    "couponCount": 25,
    "dealCount": 140,
    "popularDiscountText": "35% Off First Autoship Order + Spend $100 Get $30 eGift Card",
    "verifiedScore": null,
    "loyaltyProgramName": "Chewy Autoship Savings",
    "loyaltyProgramPerk": "Automatic 5% off recurring food and litter deliveries with flexible cancellation",
    "hasWeeklyAd": true,
    "weeklyAdCount": 30,
    "digitalCouponsCount": 40,
    "rewardsCount": 5,
    "inStoreLocationsCount": 0
  },
  {
    "id": "store-petsmart",
    "name": "PetSmart",
    "slug": "petsmart",
    "domain": "petsmart.com",
    "logo": "https://images.unsplash.com/photo-1548767797-d8c844163c4c?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Pet Supplies",
    "retailerCategory": "PET",
    "description": "Full-service pet store offering Treats Rewards, veterinary clinics, grooming discounts, and BOGO pet food sales.",
    "cashbackRate": 3,
    "allowsStacking": true,
    "couponCount": 20,
    "dealCount": 110,
    "popularDiscountText": "Treats Rewards: Buy 1 Get 1 50% Off Dog & Cat Treats + 20% Off Pickup",
    "verifiedScore": null,
    "loyaltyProgramName": "PetSmart Treats Rewards",
    "loyaltyProgramPerk": "Earn 8 points per dollar + free surprise on pet’s birthday",
    "hasWeeklyAd": true,
    "weeklyAdCount": 25,
    "digitalCouponsCount": 30,
    "rewardsCount": 8,
    "inStoreLocationsCount": 1650
  },
  {
    "id": "store-shell",
    "name": "Shell Fuel & Convenience",
    "slug": "shell",
    "domain": "shell.us",
    "logo": "https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Automotive & Hardware",
    "retailerCategory": "GAS / CONVENIENCE",
    "description": "Fuel Rewards program saving $0.05 to $0.25+ per gallon on Shell V-Power NiTRO+ and regular gasoline.",
    "cashbackRate": 1,
    "allowsStacking": true,
    "couponCount": 10,
    "dealCount": 40,
    "popularDiscountText": "Save $0.05 to $0.25/gal with Fuel Rewards + Dunkin’ Fuel Bonus",
    "verifiedScore": null,
    "loyaltyProgramName": "Shell Fuel Rewards",
    "loyaltyProgramPerk": "Guaranteed 5¢/gal savings with Gold Status + link Dunkin / AAA for extra cents off",
    "hasWeeklyAd": false,
    "weeklyAdCount": 0,
    "digitalCouponsCount": 12,
    "rewardsCount": 4,
    "inStoreLocationsCount": 12500
  },
  {
    "id": "store-caseys",
    "name": "Casey's General Stores",
    "slug": "caseys",
    "domain": "caseys.com",
    "logo": "https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Groceries & Food",
    "retailerCategory": "GAS / CONVENIENCE",
    "description": "Famous handmade pizza, fuel discounts, and Casey’s Rewards saving cents per gallon or donating to local schools.",
    "cashbackRate": 1.5,
    "allowsStacking": true,
    "couponCount": 15,
    "dealCount": 50,
    "popularDiscountText": "Buy Any Large Pizza Get One 50% Off + $0.10/gal Fuel Reward",
    "verifiedScore": null,
    "loyaltyProgramName": "Casey's Rewards",
    "loyaltyProgramPerk": "Earn 10 points per $1 in-store and 5 points per gallon at pump",
    "hasWeeklyAd": true,
    "weeklyAdCount": 15,
    "digitalCouponsCount": 20,
    "rewardsCount": 6,
    "inStoreLocationsCount": 2600
  },
  {
    "id": "store-circlek",
    "name": "Circle K",
    "slug": "circle-k",
    "domain": "circlek.com",
    "logo": "https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=120&h=120&q=80",
    "category": "Groceries & Food",
    "retailerCategory": "GAS / CONVENIENCE",
    "description": "Neighborhood convenience stores with Sip & Save beverage club, gas discounts, and Inner Circle member deals.",
    "cashbackRate": 1,
    "allowsStacking": true,
    "couponCount": 12,
    "dealCount": 45,
    "popularDiscountText": "Inner Circle: Save $0.25/gal on First 5 Fill-ups + $0.89 Polar Pop",
    "verifiedScore": null,
    "loyaltyProgramName": "Circle K Inner Circle",
    "loyaltyProgramPerk": "Earn food & drink rewards + 5¢ off every gallon of fuel everyday",
    "hasWeeklyAd": true,
    "weeklyAdCount": 10,
    "digitalCouponsCount": 15,
    "rewardsCount": 5,
    "inStoreLocationsCount": 7000
  }
];

export function getFallbackStores(now: number = Date.now()): Store[] {
  const live = getFallbackDeals(now);
  return FALLBACK_STORES_RAW.map((s) =>
    sanitizeStore(s, live.filter((d) => d.storeId === s.id).length, 0)
  );
}

export const FALLBACK_STORES: Store[] = getFallbackStores();
