/* Snagz (fixed) — static site, no build step, no API keys, no signup.
   Data: data/deals.json (math-checked), data/promo-codes.json,
   data/live-deals.json (RSS, refreshed by scripts/fetch_rss.py).
   Saved items live in localStorage only. Nothing is sent to a server. */
(function () {
  "use strict";
  var state = { deals: [], codes: [], rss: [], rssMeta: null, filter: "All", query: "" };
  var MYLIST_KEY = "snagz-mylist-v1";
  var REPORT_KEY = "snagz-reports-v1";

  function $(id) { return document.getElementById(id); }
  function money(n) {
    var v = Math.round((Number(n) + 1e-9) * 100) / 100;
    return (v < 0 ? "-$" : "$") + Math.abs(v).toFixed(2);
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function getList() {
    try { return JSON.parse(localStorage.getItem(MYLIST_KEY) || "[]"); } catch (e) { return []; }
  }
  function setList(list) {
    try { localStorage.setItem(MYLIST_KEY, JSON.stringify(list)); } catch (e) {}
    renderMyListCount();
  }
  function inList(id) { return getList().indexOf(id) !== -1; }
  function toggleList(id, btn) {
    var list = getList();
    var i = list.indexOf(id);
    if (i === -1) { list.push(id); if (btn) btn.textContent = "Saved ✓"; }
    else { list.splice(i, 1); if (btn) btn.textContent = "Save to My List"; }
    setList(list); renderMyList();
  }
  function report(id, btn) {
    var reps = {};
    try { reps = JSON.parse(localStorage.getItem(REPORT_KEY) || "{}"); } catch (e) {}
    reps[id] = (reps[id] || 0) + 1;
    try { localStorage.setItem(REPORT_KEY, JSON.stringify(reps)); } catch (e) {}
    if (btn) { btn.textContent = "Reported — thanks"; btn.disabled = true; }
  }

  function dealCard(d) {
    var badge = "";
    if (d.is_moneymaker) badge = '<span class="badge good">Moneymaker</span>';
    else if (d.is_free) badge = '<span class="badge good">FREE</span>';
    var rewards = d.rewards_back ? "Get " + money(d.rewards_back) + " back" : "No rewards back";
    return '<article class="card">' +
      '<div class="store">' + esc(d.store) + '</div>' +
      '<h3>' + badge + esc(d.title) + '</h3>' +
      '<div class="math">' +
        '<div>Pay at register<br><b>' + money(d.pay_at_register) + '</b></div>' +
        '<div>' + esc(rewards) + '<br><b>' + money(d.net_total) + ' net</b></div>' +
        '<div class="net">Net <b>' + money(d.net_total) + '</b> total · ' +
        '<b>' + money(d.net_per_unit) + '</b> per ' + esc(d.unit || "item") +
        ' · Save ' + money(d.savings) + '</div>' +
      '</div>' +
      '<p class="meta">Ends <b>' + esc(d.end_date) + '</b> · Coupon expires ' +
      esc(d.coupon_expiry || "n/a") + ' · ' + esc(d.limit || "") + '<br>' +
      'Source: <a href="' + esc(d.source_url) + '" target="_blank" rel="noopener">' +
      esc(d.source) + '</a> · Last checked ' + esc(d.last_checked) + '</p>' +
      '<div class="actions">' +
        '<button class="btn small" data-detail="' + esc(d.id) + '">See the math</button>' +
        '<button class="btn ghost small" data-save="' + esc(d.id) + '">' +
          (inList(d.id) ? "Saved ✓" : "Save to My List") + '</button>' +
        '<a class="btn ghost small" href="' + esc(d.store_url) + '" target="_blank" rel="noopener">Go to ' + esc(d.store) + '</a>' +
        '<button class="btn ghost small" data-report="' + esc(d.id) + '">Report</button>' +
      '</div></article>';
  }

  function rssCard(item) {
    var region = item.region === "AU" ? ' <span class="badge">Australia only</span>' : "";
    var date = item.published ? esc(item.published) : "Date not shown";
    return '<article class="card">' +
      '<div class="store">' + esc(item.source) + region + '</div>' +
      '<h3>' + esc(item.title) + '</h3>' +
      '<p class="meta">Posted ' + date + ' · Feed post — price and expiry not re-checked by Snagz.</p>' +
      '<div class="actions">' +
        '<a class="btn small" href="' + esc(item.link) + '" target="_blank" rel="noopener">Open source post</a>' +
      '</div></article>';
  }

  function codeCard(c) {
    var urgent = c.urgent ? ' <span class="badge bad">URGENT — expires ' + esc(c.expiry) + '</span>' : "";
    var first = c.first_time_only ? ' <span class="badge">First-time only</span>' : "";
    return '<article class="card">' +
      '<div class="store">' + esc(c.store) + '</div>' +
      '<h3>Code: <code>' + esc(c.code) + '</code>' + urgent + first + '</h3>' +
      '<p><b>' + esc(c.discount) + '</b> — ' + esc(c.description) + '</p>' +
      '<p class="meta">Min. purchase: <b>' + money(c.min_purchase) + '</b> · ' +
      'Expires <b>' + esc(c.expiry) + '</b><br>' + esc(c.restrictions) + '<br>' +
      'Last checked ' + esc(c.last_checked) + ' · Not live-tested at checkout.</p>' +
      '<div class="actions">' +
        '<button class="btn small" data-copy="' + esc(c.code) + '">Copy code</button>' +
        '<a class="btn ghost small" href="' + esc(c.store_url) + '" target="_blank" rel="noopener">Go to ' + esc(c.store) + '</a>' +
      '</div></article>';
  }

  function showView(name) {
    document.querySelectorAll("section.view").forEach(function (s) { s.classList.remove("active"); });
    var el = $("view-" + name);
    if (el) el.classList.add("active");
    document.querySelectorAll("nav.tabs button").forEach(function (b) {
      b.setAttribute("aria-selected", b.dataset.view === name ? "true" : "false");
    });
    if (name === "mylist") renderMyList();
  }

  function matchesQuery(text, q) {
    return !q || String(text).toLowerCase().indexOf(q) !== -1;
  }
  function filteredDeals() {
    return state.deals.filter(function (d) {
      if (state.filter !== "All" && d.store !== state.filter) return false;
      return matchesQuery(d.title + " " + d.store + " " + d.category, state.query);
    });
  }
  function filteredRss() {
    return state.rss.filter(function (it) {
      return matchesQuery(it.title + " " + it.source, state.query);
    });
  }

  function renderCounts() {
    var total = state.deals.length + state.rss.length;
    $("countbar").textContent =
      total + " live items: " + state.deals.length + " math-checked deal" +
      (state.deals.length === 1 ? "" : "s") + " + " + state.rss.length +
      " fresh feed posts" + (state.rssMeta && state.rssMeta.fetched_date ? " (feeds fetched " + state.rssMeta.fetched_date + ")" : "") +
      " · Last updated 2026-11-29 · No signup, no API key.";
  }

  function renderDeals() {
    var list = filteredDeals();
    $("checkedDeals").innerHTML = list.length ? list.map(dealCard).join("") :
      '<div class="empty"><b>No math-checked deals match.</b> Try a broader search, or check the feed posts below.</div>';
    $("rssDeals").innerHTML = filteredRss().slice(0, 30).map(rssCard).join("") ||
      '<div class="empty"><b>No feed posts match.</b></div>';
    var stores = ["All"].concat(Array.from(new Set(state.deals.map(function (d) { return d.store; }))));
    $("storeFilters").innerHTML = stores.map(function (s) {
      return '<button type="button" data-store="' + esc(s) + '" aria-pressed="' +
        (state.filter === s) + '">' + esc(s) + '</button>';
    }).join("");
    renderCounts();
  }
  function renderFree() {
    var free = state.deals.filter(function (d) { return d.net_total === 0; });
    $("freeDeals").innerHTML = free.length ? free.map(dealCard).join("") :
      '<div class="empty"><b>No $0-net deals right now.</b> The Colgate deal this week is ' +
      '$0.50 per tube, not free — we list it under Deals, not here. A "free with a $45 ' +
      'purchase" offer is not $0, so it will never appear on this tab.</div>';
  }
  function renderMM() {
    var mm = state.deals.filter(function (d) { return d.net_total < 0; });
    $("mmDeals").innerHTML = mm.length ? mm.map(dealCard).join("") :
      '<div class="empty"><b>No moneymakers this week.</b> The Colgate deal is $0.50 per ' +
      'tube, not a moneymaker — an earlier version of this site wrongly called it a ' +
      '$0.02 moneymaker. When a real moneymaker is verified, its negative net will ' +
      'show here (for example −$0.52), never rounded up to $0.</div>';
  }
  function renderCodes() {
    $("promoCodes").innerHTML = state.codes.map(codeCard).join("") ||
      '<div class="empty"><b>No promo codes listed.</b></div>';
  }
  function renderWeekly() {
    $("weeklyDeals").innerHTML = state.deals.map(dealCard).join("") ||
      '<div class="empty"><b>No verified weekly deals.</b></div>';
  }
  function renderMyListCount() { $("myListCount").textContent = getList().length; }
  function renderMyList() {
    var list = getList();
    var items = list.map(function (id) { return state.deals.find(function (d) { return d.id === id; }); })
      .filter(Boolean);
    if (!items.length) {
      $("myListView").innerHTML = '<div class="empty"><b>Your list is empty.</b> ' +
        'Use "Save to My List" on any deal card. It is stored on this device only.</div>';
      return;
    }
    var pay = items.reduce(function (a, d) { return a + d.pay_at_register; }, 0);
    var net = items.reduce(function (a, d) { return a + d.net_total; }, 0);
    $("myListView").innerHTML =
      '<p><b>' + items.length + ' item(s)</b> · Pay at register ' + money(pay) +
      ' · Net after rewards ' + money(net) + '</p>' +
      '<ul class="checklist">' + items.map(function (d) {
        return '<li><input type="checkbox" aria-label="Got it: ' + esc(d.title) + '">' +
          '<span><b>' + esc(d.title) + '</b> — ' + esc(d.store) + '<br>' +
          'Pay ' + money(d.pay_at_register) + ' · Net ' + money(d.net_total) +
          ' · Ends ' + esc(d.end_date) + ' · ' + esc(d.limit || "") + '</span></li>';
      }).join("") + '</ul>';
  }

  function openDetail(id) {
    var d = state.deals.find(function (x) { return x.id === id; });
    if (!d) return;
    var rows = d.layers.map(function (l) {
      return '<tr><td>' + esc(l.type) + '</td><td>' + esc(l.label) + '</td>' +
        '<td>' + money(l.value) + '</td><td>' + esc(l.limit || "—") + '</td>' +
        '<td>' + esc(l.expiry || "—") + '</td></tr>';
    }).join("");
    $("modalBody").innerHTML =
      '<div class="store">' + esc(d.store) + '</div>' +
      '<h2>' + esc(d.title) + '</h2>' +
      '<table class="layers"><thead><tr><th>Type</th><th>Layer</th><th>Value</th><th>Limit</th><th>Expiry</th></tr></thead><tbody>' +
      rows + '</tbody></table>' +
      '<p><b>Pay at register:</b> ' + money(d.pay_at_register) +
      ' &nbsp;·&nbsp; <b>Rewards back:</b> ' + money(d.rewards_back) +
      ' &nbsp;·&nbsp; <b>Net:</b> ' + money(d.net_total) + ' total, ' +
      money(d.net_per_unit) + ' per ' + esc(d.unit || "item") +
      ' &nbsp;·&nbsp; <b>You save:</b> ' + money(d.savings) + ' vs regular ' + money(d.original_total) + '</p>' +
      '<p><b>Applies to:</b> ' + esc(d.applies_to || "") + '</p>' +
      '<p><b>How it works:</b></p><ol>' + (d.how_it_works || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join("") + '</ol>' +
      '<p class="meta">Deal: ' + esc(d.start_date) + ' to ' + esc(d.end_date) +
      ' · Coupon expires ' + esc(d.coupon_expiry || "n/a") + ' · Reward expires ' +
      esc(d.reward_expiry || "n/a") + ' · ' + esc(d.limit || "") + '<br>' +
      'Source: <a href="' + esc(d.source_url) + '" target="_blank" rel="noopener">' + esc(d.source) + '</a>' +
      (d.source_2 ? ' · Also: <a href="' + esc(d.source_2_url) + '" target="_blank" rel="noopener">' + esc(d.source_2) + '</a>' : '') +
      '<br>Last checked ' + esc(d.last_checked) + '</p>' +
      (d.notes ? '<p class="rss-note">' + esc(d.notes) + '</p>' : '') +
      '<div class="actions"><button class="btn small" data-save="' + esc(d.id) + '">' +
      (inList(d.id) ? "Saved ✓" : "Save to My List") + '</button>' +
      '<a class="btn ghost small" href="' + esc(d.store_url) + '" target="_blank" rel="noopener">Go to ' + esc(d.store) + '</a></div>';
    $("modalBack").classList.add("open");
  }

  function runFinder() {
    var q = $("finderQuery").value.trim();
    var out = $("finderResults");
    if (!q) { out.innerHTML = '<div class="empty">Type a product or store above — for example <b>Colgate</b>.</div>'; return; }
    var ql = q.toLowerCase();
    var dMatch = state.deals.filter(function (d) { return (d.title + " " + d.store).toLowerCase().indexOf(ql) !== -1; });
    var rMatch = state.rss.filter(function (it) { return it.title.toLowerCase().indexOf(ql) !== -1; }).slice(0, 10);
    var html = "";
    if (dMatch.length) html += "<h2>Math-checked deals</h2>" + dMatch.map(dealCard).join("");
    if (rMatch.length) html += "<h2>Feed posts</h2><p class=\"small\">Not math-checked — open the source post to verify.</p>" + rMatch.map(rssCard).join("");
    if (!dMatch.length && !rMatch.length) {
      html = '<div class="empty"><b>No match for "' + esc(q) + '".</b> ' +
        'We do not invent a price when there is no match. Try a broader term ' +
        '(for example just "toothpaste"), or search Slickdeals directly — ' +
        'it is a free feed with no signup.</div>';
    }
    html += '<p style="margin-top:16px"><a class="btn" target="_blank" rel="noopener" ' +
      'href="https://slickdeals.net/newsearch.php?q=' + encodeURIComponent(q) + '">Search Slickdeals for "' +
      esc(q) + '"</a></p>';
    out.innerHTML = html;
  }

  function runCalc() {
    var sale = Number($("cSale").value) || 0;
    var coupons = Number($("cCoupons").value) || 0;
    var rewards = Number($("cRewards").value) || 0;
    var cashback = Number($("cCashback").value) || 0;
    var qty = Math.max(1, Number($("cQty").value) || 1);
    var orig = Number($("cOrig").value) || 0;
    var pay = Math.round((sale - coupons) * 100) / 100;
    var net = Math.round((pay - rewards - cashback) * 100) / 100;
    var per = Math.round((net / qty) * 100) / 100;
    var label = net < 0 ? "Moneymaker — you are paid " + money(net) + "." :
      net === 0 ? "FREE — $0 net." : "Not free, not a moneymaker.";
    var save = orig ? " You save " + money(orig - net) + " vs regular " + money(orig) + "." : "";
    $("calcOut").innerHTML = "Pay at register: <b>" + money(pay) + "</b> · Net: <b>" +
      money(net) + "</b> · Per item: <b>" + money(per) + "</b><br>" + label + save;
  }

  function loadJSON(path) {
    return fetch(path).then(function (r) {
      if (!r.ok) throw new Error(path + " (" + r.status + ")");
      return r.json();
    });
  }

  document.addEventListener("click", function (e) {
    var t = e.target.closest("button, a");
    if (!t) return;
    if (t.dataset.view) { showView(t.dataset.view); return; }
    if (t.id === "myListBtn") { showView("mylist"); return; }
    if (t.dataset.store) { state.filter = t.dataset.store; renderDeals(); return; }
    if (t.dataset.detail) { openDetail(t.dataset.detail); return; }
    if (t.dataset.save) { toggleList(t.dataset.save, t); return; }
    if (t.dataset.report) { report(t.dataset.report, t); return; }
    if (t.dataset.copy) {
      var code = t.dataset.copy;
      var done = function () { t.textContent = "Copied: " + code; setTimeout(function () { t.textContent = "Copy code"; }, 2500); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(done, function () { t.textContent = "Code: " + code; });
      } else { t.textContent = "Code: " + code; }
      return;
    }
    if (t.id === "modalClose") { $("modalBack").classList.remove("open"); return; }
    if (t.id === "searchBtn") { state.query = $("search").value.trim().toLowerCase(); showView("deals"); renderDeals(); return; }
    if (t.id === "finderBtn") { runFinder(); return; }
    if (t.id === "calcBtn") { runCalc(); return; }
    if (t.id === "printList") { window.print(); return; }
    if (t.id === "clearList") { setList([]); renderMyList(); return; }
  });
  $("modalBack").addEventListener("click", function (e) {
    if (e.target === $("modalBack")) $("modalBack").classList.remove("open");
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") $("modalBack").classList.remove("open");
  });
  $("search").addEventListener("input", function () {
    state.query = $("search").value.trim().toLowerCase(); renderDeals();
  });
  $("finderQuery").addEventListener("keydown", function (e) { if (e.key === "Enter") runFinder(); });

  Promise.all([
    loadJSON("data/deals.json").catch(function () { return { deals: [] }; }),
    loadJSON("data/promo-codes.json").catch(function () { return { promo_codes: [] }; }),
    loadJSON("data/live-deals.json").catch(function () { return { items: [] }; })
  ]).then(function (results) {
    state.deals = (results[0].deals || []).filter(function (d) {
      // Client-side guard: never show a deal past its end date.
      return !d.end_date || d.end_date >= "2026-11-29";
    });
    state.codes = results[1].promo_codes || [];
    state.rss = results[2].items || [];
    state.rssMeta = results[2];
    renderDeals(); renderFree(); renderMM(); renderCodes(); renderWeekly();
    renderMyListCount(); renderMyList(); runCalc();
  }).catch(function () {
    $("countbar").textContent = "Could not load deal data. Check that data/deals.json, data/promo-codes.json and data/live-deals.json are present.";
  });
})();
