// server/api/subscribe.ts
var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
function sendJson(res, status, body) {
  res.setHeader("Content-Type", "application/json");
  if (typeof res.status === "function" && typeof res.json === "function") {
    return res.status(status).json(body);
  }
  res.statusCode = status;
  return res.end(JSON.stringify(body));
}
async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept");
  if (req.method === "OPTIONS") {
    res.statusCode = 200;
    return res.end();
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST, OPTIONS");
    return sendJson(res, 405, { error: "Method not allowed. Use POST." });
  }
  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return sendJson(res, 400, { error: "Invalid request body." });
    }
  }
  if (!body || typeof body !== "object") {
    return sendJson(res, 400, { error: "Invalid request body." });
  }
  const email = String(body.email || "").trim().toLowerCase();
  const zip = String(body.zip || "").trim();
  if (!EMAIL_RE.test(email)) {
    return sendJson(res, 400, { error: "Please enter a valid email address." });
  }
  if (zip && !/^\d{5}(-\d{4})?$/.test(zip)) {
    return sendJson(res, 400, { error: "ZIP code should be 5 digits." });
  }
  const apiKey = process.env.MAILCHIMP_API_KEY;
  const audienceId = process.env.MAILCHIMP_AUDIENCE_ID;
  if (!apiKey || !audienceId) {
    return sendJson(res, 503, { error: "Email signup not set up yet." });
  }
  const serverPrefix = process.env.MAILCHIMP_SERVER_PREFIX || apiKey.split("-").pop() || "";
  if (!serverPrefix) {
    return sendJson(res, 503, { error: "Email signup not set up yet." });
  }
  const url = `https://${serverPrefix}.api.mailchimp.com/3.0/lists/${encodeURIComponent(
    audienceId
  )}/members`;
  let mcRes;
  try {
    mcRes = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // Mailchimp uses HTTP Basic auth: any username, API key as password.
        Authorization: "Basic " + Buffer.from(`snagz:${apiKey}`, "utf8").toString("base64")
      },
      body: JSON.stringify({
        email_address: email,
        status: "subscribed",
        merge_fields: zip ? { ZIP: zip.slice(0, 5) } : {},
        tags: ["snagz-weekly"]
      })
    });
  } catch (err) {
    console.error("[SNAGZ subscribe] Mailchimp request failed:", err?.message || err);
    return sendJson(res, 502, {
      error: "Could not reach the email service. Please try again later."
    });
  }
  if (mcRes.status === 200 || mcRes.status === 201) {
    return sendJson(res, 200, { ok: true, message: "Subscribed." });
  }
  let detail = null;
  try {
    detail = await mcRes.json();
  } catch {
    detail = null;
  }
  if (mcRes.status === 400 && detail?.title === "Member Exists") {
    return sendJson(res, 200, {
      ok: true,
      message: "You are already on the list."
    });
  }
  console.error(
    "[SNAGZ subscribe] Mailchimp error:",
    mcRes.status,
    detail?.title || ""
  );
  if (mcRes.status === 401) {
    return sendJson(res, 500, {
      error: "Email signup is misconfigured. Please try again later."
    });
  }
  if (mcRes.status === 404) {
    return sendJson(res, 500, {
      error: "Email signup is misconfigured. Please try again later."
    });
  }
  return sendJson(res, 400, {
    error: detail?.detail && typeof detail.detail === "string" ? detail.detail : "Could not subscribe. Please try again later."
  });
}
export {
  handler as default
};
