import { db } from '../db';
import { dealMoney } from '../../src/utils/dealHonesty';

export default function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Accept, X-Requested-With, x-matched-path');
  res.setHeader('Access-Control-Max-Age', '86400');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method === 'OPTIONS') {
    res.statusCode = 200;
    return res.end();
  }

  try {
    const rawUrl = req.url || '';
    const parsedUrl = new URL(rawUrl.startsWith('http') ? rawUrl : `http://localhost${rawUrl.startsWith('/') ? rawUrl : '/' + rawUrl}`);
    const q = req.query?.q || parsedUrl.searchParams.get('q') || undefined;
    const category = req.query?.category || parsedUrl.searchParams.get('category') || undefined;

    const best = db.findBestDeal(q, category);
    if (!best) {
      res.statusCode = 404;
      return res.end(JSON.stringify({ error: 'No matching deals available for best deal calculation' }));
    }

    const money = dealMoney(best);
    const payload = {
      bestDeal: best,
      evaluation: {
        isRankOne: true,
        productTarget: best.productName || best.title,
        regularPrice: best.originalPrice ?? null,
        currentPrice: best.currentPrice ?? null,
        couponDiscount: null,
        cashbackDiscount: null,
        shippingCost: null,
        estimatedEffectivePrice: money.net,
        checkoutToday: money.checkoutToday,
        earnBack: money.earnBack,
        priceLabel: money.label,
        netSavings: best.estimatedSavingsDollar ?? null,
        percentageSaved: best.estimatedSavingsPercent ?? null,
        evaluationSummary: `Lowest true net cost in the live set: ${money.label}.`,
        historicalRecordNote: 'Price history: insufficient data',
        independentDealScore: best.dealScore,
        independentDataConfidence: best.dataConfidence,
      }
    };

    if (typeof res.status === 'function' && typeof res.json === 'function') {
      return res.status(200).json(payload);
    } else {
      res.statusCode = 200;
      return res.end(JSON.stringify(payload));
    }
  } catch (err: any) {
    res.statusCode = 500;
    return res.end(JSON.stringify({ error: err.message || 'Failed to calculate best deal' }));
  }
}
