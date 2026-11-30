// Vercel Serverless Function: POST /api/subscribe
// Snagz weekly-deals email signup, via Mailchimp API 3.0.
//
// DROP-IN: copy this file to server/api/subscribe.ts in the Snagz repo.
// No vercel.json rewrite is needed: the build script runs
//   esbuild server/api/*.ts --bundle --platform=node --format=esm --packages=external --outdir=api
// so this builds to api/subscribe.js and Vercel serves it at /api/subscribe.
// (The SPA catch-all rewrite excludes api/ paths, so it cannot shadow this.)
//
// Env vars required (set in Vercel Project Settings > Environment Variables):
//   MAILCHIMP_API_KEY        e.g. abc123-us21  (never paste this in chat, only in Vercel)
//   MAILCHIMP_AUDIENCE_ID    the Audience ID for "Snagz Weekly Deals"
//   MAILCHIMP_SERVER_PREFIX  the dc part after the dash in the key, e.g. "us21"
//                             (optional: if unset, it is parsed from the API key)
//
// Mailchimp Free plan limits (verified 2026-11-30, Mailchimp's own pricing page):
//   $0, up to 250 contacts, 500 sends/month, 250 sends/day, 1 audience, 1 seat.
//   That means 2 newsletters to a full 250-person list uses the whole month.
//   Past 250 contacts, sending pauses until you upgrade or trim the list.
//   Do NOT promise unlimited signup in any copy.
//
// Security: the API key is never logged and never appears in any response.
// Errors from Mailchimp are reduced to a plain message + status code only.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function sendJson(res: any, status: number, body: Record<string, unknown>) {
  res.setHeader('Content-Type', 'application/json');
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    return res.status(status).json(body);
  }
  res.statusCode = status;
  return res.end(JSON.stringify(body));
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');

  if (req.method === 'OPTIONS') {
    res.statusCode = 200;
    return res.end();
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return sendJson(res, 405, { error: 'Method not allowed. Use POST.' });
  }

  // Vercel usually parses JSON bodies for us; accept a raw string too.
  let body: any = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return sendJson(res, 400, { error: 'Invalid request body.' });
    }
  }
  if (!body || typeof body !== 'object') {
    return sendJson(res, 400, { error: 'Invalid request body.' });
  }

  const email = String(body.email || '').trim().toLowerCase();
  const zip = String(body.zip || '').trim();

  if (!EMAIL_RE.test(email)) {
    return sendJson(res, 400, { error: 'Please enter a valid email address.' });
  }
  if (zip && !/^\d{5}(-\d{4})?$/.test(zip)) {
    return sendJson(res, 400, { error: 'ZIP code should be 5 digits.' });
  }

  const apiKey = process.env.MAILCHIMP_API_KEY;
  const audienceId = process.env.MAILCHIMP_AUDIENCE_ID;
  if (!apiKey || !audienceId) {
    // Deliberately the same message the old front-end form showed.
    return sendJson(res, 503, { error: 'Email signup not set up yet.' });
  }

  // Server prefix ("dc") is the part after the dash in the API key, e.g. "us21".
  const serverPrefix =
    process.env.MAILCHIMP_SERVER_PREFIX || apiKey.split('-').pop() || '';
  if (!serverPrefix) {
    return sendJson(res, 503, { error: 'Email signup not set up yet.' });
  }

  const url = `https://${serverPrefix}.api.mailchimp.com/3.0/lists/${encodeURIComponent(
    audienceId
  )}/members`;

  let mcRes: Response;
  try {
    mcRes = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // Mailchimp uses HTTP Basic auth: any username, API key as password.
        Authorization:
          'Basic ' +
          Buffer.from(`snagz:${apiKey}`, 'utf8').toString('base64'),
      },
      body: JSON.stringify({
        email_address: email,
        status: 'subscribed',
        merge_fields: zip ? { ZIP: zip.slice(0, 5) } : {},
        tags: ['snagz-weekly'],
      }),
    });
  } catch (err: any) {
    // Network failure talking to Mailchimp. Log the message only — never the key.
    console.error('[SNAGZ subscribe] Mailchimp request failed:', err?.message || err);
    return sendJson(res, 502, {
      error: 'Could not reach the email service. Please try again later.',
    });
  }

  // Already on the list is a success from the visitor's point of view.
  if (mcRes.status === 200 || mcRes.status === 201) {
    return sendJson(res, 200, { ok: true, message: 'Subscribed.' });
  }

  let detail: any = null;
  try {
    detail = await mcRes.json();
  } catch {
    detail = null;
  }

  if (mcRes.status === 400 && detail?.title === 'Member Exists') {
    return sendJson(res, 200, {
      ok: true,
      message: 'You are already on the list.',
    });
  }

  // Log status + Mailchimp title only. Never log the key, the email, or the full body.
  console.error(
    '[SNAGZ subscribe] Mailchimp error:',
    mcRes.status,
    detail?.title || ''
  );

  if (mcRes.status === 401) {
    return sendJson(res, 500, {
      error: 'Email signup is misconfigured. Please try again later.',
    });
  }
  if (mcRes.status === 404) {
    return sendJson(res, 500, {
      error: 'Email signup is misconfigured. Please try again later.',
    });
  }
  return sendJson(res, 400, {
    error:
      detail?.detail && typeof detail.detail === 'string'
        ? detail.detail
        : 'Could not subscribe. Please try again later.',
  });
}
