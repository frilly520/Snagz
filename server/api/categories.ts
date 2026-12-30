import { db } from '../db';

// Category counts from the canonical live set (db.getLiveCounts) —
// same numbers as /api/deals, homepage and SEO.
export default function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Accept, X-Requested-With');
  res.setHeader('Access-Control-Max-Age', '86400');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method === 'OPTIONS') { res.statusCode = 200; return res.end(); }
  try {
    const counts = db.getLiveCounts();
    const categories = Object.entries(counts.byCategory)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
    if (typeof res.status === 'function' && typeof res.json === 'function') return res.status(200).json(categories);
    res.statusCode = 200;
    return res.end(JSON.stringify(categories));
  } catch (err: any) {
    res.statusCode = 500;
    return res.end(JSON.stringify({ error: err.message || 'Failed to fetch categories' }));
  }
}
