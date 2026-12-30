// Vercel Serverless Function: GET /api/health
// Counts come from the canonical live set (db.getLiveCounts) — the same
// source /api/deals serves — never null placeholders while deals serve.
import { db } from '../db';
export default function handler(req: any, res: any) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Accept');

  if (req.method === 'OPTIONS') {
    res.statusCode = 200;
    return res.end();
  }

  const data = {
    status: 'ok',
    service: 'SNAGZ Intelligence API',
    deployment: 'Vercel Serverless Function',
    time: new Date().toISOString(),
    totalDeals: db.getLiveCounts().total,
    cvsDealCount: db.getLiveCounts().cvs,
    totalStores: db.getLiveStores().length,
    pennyItemsCount: null,
    aiConfigured: !!process.env.GEMINI_API_KEY
  };

  if (typeof res.status === 'function' && typeof res.json === 'function') {
    return res.status(200).json(data);
  } else {
    res.statusCode = 200;
    return res.end(JSON.stringify(data));
  }
}
