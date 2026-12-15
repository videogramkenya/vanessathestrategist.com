/* Six Leaks Scorecard, property branch (Vanessa's two-branch scorecard, sent 14 Dec 2026, built 15 Dec 2026).
   Questions, option wording, scores (10 / 40 / 70 / 95, higher is worse), the six leak lines and the sales-gap formula
   are Vanessa's, copied from her working page. The middle value behind each number band is read back from her page's
   own results where a result showed it (38 units, KES 15M, 1.5 a month, 12 months; 5 units, KES 4M, 0.5 a month,
   3 months; 150 units, KES 50M, 18 months); the other band values are the middle of the band (BUILDER'S CHOICE,
   NOT CONFIRMED by Vanessa). The design is her website's, not her draft's.
   The WhatsApp message is ONE fixed layout that the bot reads: change it only together with the bot.
   The core (questions, compute, message) has no page code, so it can be tested on its own. */
(function (root) {
  "use strict";
  var VERSION = "property-1";

  /* [label, score] for the six leak questions; [label, working value] for the five numbers. */
  var Q = [
    { id: "crowd", leak: 0, t: "Of every 10 enquiries, how many can actually afford your lowest-priced unit?",
      o: [["7 or more", 10], ["4 to 6", 40], ["2 or 3", 70], ["Fewer than 2", 95]] },
    { id: "reply", leak: 1, t: "How long before a new enquiry gets its first reply?",
      o: [["Under 10 minutes", 10], ["Within an hour", 40], ["Later the same day", 70], ["Often not at all", 95]] },
    { id: "later", leak: 2, t: "A buyer says they are ready in six months. What happens next?",
      o: [["Automatic nurture until they are ready", 10], ["An agent diarises them", 40], ["Noted, but nothing happens", 70], ["They are dropped", 95]] },
    { id: "load", leak: 3, t: "How many raw enquiries does each agent handle in a month?",
      o: [["Under 50", 10], ["50 to 150", 40], ["150 to 300", 70], ["Over 300", 95]] },
    { id: "track", leak: 4, t: "Can you say today how many enquiries became site visits, and how many became sales?",
      o: [["Both, updated daily", 10], ["Both, at month end", 40], ["One of the two", 70], ["Neither", 95]] },
    { id: "visit", leak: 5, t: "Of 10 booked site visits, how many turn up and how many make an offer?",
      o: [["8 turn up, 3 make an offer", 10], ["6 turn up, 2 make an offer", 40], ["4 turn up, 1 makes an offer", 70], ["We do not track it", 95]] },

    { id: "units", leak: null, t: "How many units are still unsold in your current development?",
      o: [["1 to 10", 5], ["11 to 25", 18], ["26 to 50", 38], ["51 to 100", 75], ["Over 100", 150]] },
    { id: "price", leak: null, t: "What is the average price of a unit?",
      o: [["Under KES 5M", 4000000], ["KES 5M to 10M", 7500000], ["KES 10M to 20M", 15000000], ["KES 20M to 40M", 30000000], ["Over KES 40M", 50000000]] },
    { id: "sold", leak: null, t: "How many units are you selling a month right now?",
      o: [["Less than 1", 0.5], ["1 or 2", 1.5], ["3 to 5", 4], ["6 to 10", 8], ["More than 10", 12]] },
    { id: "window", leak: null, t: "By when do you want these units sold?",
      o: [["Within 3 months", 3], ["Within 6 months", 6], ["Within 12 months", 12], ["18 months or more", 18]] },
    { id: "ads", leak: null, t: "How much do you spend on ads a month?",
      o: [["Under KES 150,000", 0], ["KES 150,000 to 300,000", 0], ["KES 300,000 to 500,000", 0], ["Over KES 500,000", 0]] }
  ];
  var byId = {}; Q.forEach(function (q) { byId[q.id] = q; });

  /* Vanessa's line for each leak, word for word from her page. */
  var LEAKS = [
    { n: "The Wrong Crowd", line: "Your agents are spending the day on people who cannot buy. That is the most expensive traffic there is." },
    { n: "The Unanswered", line: "A buyer who does not hear back walks into another developer's show house. The first reply often decides the sale." },
    { n: "The Forgotten", line: "Long-timeline buyers are still buyers. Dropping them hands your pipeline to whoever follows up instead." },
    { n: "The Bottleneck", line: "Your sales team is carrying the whole lead generation operation, so nobody has time for the buyers who are ready now." },
    { n: "The Blind Spot", line: "Nobody can see contact through to close, so you cannot tell which marketing actually moved a unit." },
    { n: "The Stalled Visit", line: "A booked site visit is a buyer who already proved intent. Losing them there is the most expensive leak you have." }
  ];

  function group(n) {
    var s = String(Math.round(n)), out = "";
    while (s.length > 3) { out = "," + s.slice(-3) + out; s = s.slice(0, -3); }
    return s + out;
  }
  /* Her page shows the gap to the nearest 100,000 (KES 25,000,000; 4,700,000; 391,700,000). */
  function money(n) { return "KES " + group(Math.round(n / 100000) * 100000); }
  function oneDp(n) { var r = Math.round(n * 10) / 10; return String(r); }

  /* answers: { crowd: 0, ... } = the index of the chosen option for each of the 11 questions. */
  function compute(answers) {
    function v(id) { return byId[id].o[answers[id]][1]; }
    var scores = [0, 1, 2, 3, 4, 5].map(function (k) {
      var q = Q.filter(function (x) { return x.leak === k; })[0]; return v(q.id);
    });
    var units = v("units"), price = v("price"), sold = v("sold"), months = v("window");
    var need = units / months, short = need - sold;
    var gap = short > 0 ? short * price : 0;
    /* Worst first; ties keep the leak order 1 to 6, so the same answers always give the same worst two. */
    var order = [0, 1, 2, 3, 4, 5].sort(function (a, b) { return scores[b] - scores[a] || a - b; });
    return { scores: scores, need: need, sold: sold, gap: gap, onPace: !(gap >= 100000), order: order,
             worst: order.slice(0, 2), allBest: scores[order[0]] === 10 };
  }
  function label(answers, id) { return byId[id].o[answers[id]][0]; }
  function gapText(r) { return r.onPace ? "on pace" : money(r.gap) + " a month"; }

  /* THE FIXED LAYOUT the bot reads. One field per line, "Name: value", always in this order, always present. */
  function message(answers, r, ad, lead) {
    var lines = ["Hi Vanessa, I just did the Six Leaks Scorecard for property.", ""];
    lines.push("Business: Property");
    for (var k = 0; k < 6; k++) lines.push(LEAKS[k].n + ": " + r.scores[k]);
    lines.push("Worst leak: " + LEAKS[r.worst[0]].n);
    lines.push("Second worst leak: " + LEAKS[r.worst[1]].n);
    lines.push("Units unsold: " + label(answers, "units"));
    lines.push("Average unit price: " + label(answers, "price"));
    lines.push("Units sold a month: " + label(answers, "sold"));
    lines.push("Sell-out target: " + label(answers, "window"));
    lines.push("Ad spend: " + label(answers, "ads"));
    lines.push("Sales gap: " + gapText(r));
    lines.push("Ad: " + (ad ? ad : "no ad"));
    lines.push("Webinar lead: " + (lead ? lead : "none"));
    lines.push("Scorecard version: " + VERSION);
    lines.push("");
    lines.push("I'd like to talk about it.");
    return lines.join("\n");
  }
  function whatsappLink(number, text) { return "https://wa.me/" + number + "?text=" + encodeURIComponent(text); }

  function band(s) { return s >= 65 ? "bad" : (s >= 38 ? "watch" : "ok"); }
  function bandWord(s) { return { bad: "Leaking", watch: "Watch", ok: "Holding" }[band(s)]; }

  /* Every text on the result screen, with no page code, so it can be tested. Vanessa's leak line is shown only where
     the answer behind it is Leaking (65 and over): her lines describe the worst case, so a milder answer gets no line
     rather than one that contradicts it (design challenge 1, finding 1). */
  function view(answers, r) {
    var v = {}, top = r.scores[r.order[0]], healthy = top < 38;
    var sold = label(answers, "sold"); sold = sold.charAt(0).toLowerCase() + sold.slice(1);
    if (!r.onPace) {
      v.h2 = money(r.gap) + " a month in sales you are not making.";
      v.lead = "To clear your units by your date you need to sell about " + oneDp(r.need) + " a month. You are selling " +
        sold + ". That gap is " + money(r.gap) + " of sales every month it stays open.";
    } else {
      v.h2 = "You are on pace to clear your units.";
      v.lead = "Selling " + sold + " a month, you clear your units by your date." +
        (healthy ? "" : " The leaks below are where the next sale gets lost.");
    }
    var w = r.order[0];
    if (healthy) v.hero = { k: "Your result", name: "Nothing here is badly broken.", line: "From your answers, all six are holding." };
    else if (band(top) === "bad") v.hero = { k: "Your weakest area, from your answers", name: LEAKS[w].n, line: LEAKS[w].line };
    else v.hero = { k: "Your weakest area, from your answers", name: LEAKS[w].n,
                    line: "From your answers this is not leaking badly yet, but it scored highest of the six. It is the first place to look." };
    var s1 = r.scores[r.order[1]];
    v.cards = r.order.map(function (k, i) {
      var s = r.scores[k], tags = [], calm = band(s) === "ok";
      if (!calm) {
        if (i === 0) { tags.push("Weakest"); if (s1 === s) tags.push("same score as second weakest"); }
        else if (i === 1) { tags.push("Second weakest"); if (r.scores[r.order[0]] === s) tags.push("same score as weakest"); }
        else if (s === s1) tags.push("same score as second weakest");
      }
      return { k: k, name: LEAKS[k].n, score: s, band: band(s), bandWord: bandWord(s), tags: tags,
               line: (i === 0 || band(s) !== "bad") ? "" : LEAKS[k].line };
    });
    v.healthy = healthy;
    return v;
  }

  root.SixLeaksProperty = { VERSION: VERSION, Q: Q, LEAKS: LEAKS, compute: compute, message: message, view: view,
                            whatsappLink: whatsappLink, money: money };

  /* ---------------- the page ---------------- */
  if (typeof document === "undefined") return;
  var box = document.getElementById("sl-root"), startBtn = document.getElementById("slp-start");
  if (!box || !startBtn) return;

  var C = root.WEBINAR_CONFIG || {};
  var ans = {}, idx = 0;
  var intro = document.getElementById("sl-intro"), quiz = document.getElementById("slp-quiz"),
      body = document.getElementById("slp-q"), res = document.getElementById("slp-results"),
      back = document.getElementById("slp-back"), next = document.getElementById("slp-next"),
      plabel = document.getElementById("slp-plabel"), part = document.getElementById("slp-part"),
      pfill = document.getElementById("slp-pfill"), pbar = document.getElementById("slp-pbar");
  var calm = root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function track(name, params) {
    params = params || {}; params.branch = "property";
    try { if (root.analyticsEnabled) gtag("event", name, params); } catch (e) {}
    try { if (root.metaEvent) root.metaEvent(name); } catch (e) {}
  }
  function keepInView(evenIfBelow) {
    var top = box.getBoundingClientRect().top;
    if (top < 0 || (evenIfBelow && top > root.innerHeight * 0.25)) box.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  }

  function render() {
    var q = Q[idx];
    var h = '<h3 id="slp-qt">' + esc(q.t) + '</h3>';
    h += '<div class="sl-opts" role="group" aria-labelledby="slp-qt">';
    q.o.forEach(function (o, i) {
      h += '<button class="sl-opt" type="button" aria-pressed="' + (ans[q.id] === i ? "true" : "false") + '" data-i="' + i + '"><span class="sl-dot" aria-hidden="true"></span><span>' + esc(o[0]) + '</span></button>';
    });
    h += '</div>';
    body.innerHTML = h;
    part.textContent = q.leak === null ? "Property: your numbers" : "Property: the six leaks";
    plabel.textContent = "Question " + (idx + 1) + " of " + Q.length;
    pbar.setAttribute("aria-valuenow", String(idx + 1));
    progress();
    /* Back on the first question goes to the choice of business. */
    back.style.visibility = "visible";
    setNext(ans[q.id] !== undefined);
    next.textContent = idx === Q.length - 1 ? "See my leaks" : "Next";
    Array.prototype.forEach.call(body.querySelectorAll(".sl-opt"), function (b) {
      b.addEventListener("click", function () {
        ans[q.id] = +b.getAttribute("data-i");
        Array.prototype.forEach.call(body.querySelectorAll(".sl-opt"), function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        setNext(true);
        progress();
        if (idx < Q.length - 1) setTimeout(function () {
          if (Q[idx] !== q) return;
          try { b.blur(); } catch (e) {}
          idx++; render(); keepInView();
        }, 260);
      });
    });
  }
  function progress() {
    var done = 0; Q.forEach(function (q) { if (ans[q.id] !== undefined) done++; });
    pfill.style.width = Math.round(done / Q.length * 100) + "%";
  }
  function setNext(ok) { next.disabled = !ok; next.style.visibility = ok ? "visible" : "hidden"; }

  /* Keep a finished result, as the shop branch does: eleven digits in session storage and in the address (?slp=). */
  var KEEP = "sixleaks_property_answers";
  function pack(a) { return Q.map(function (q) { return String(a[q.id]); }).join(""); }
  function unpack(code) {
    if (!/^\d{11}$/.test(code || "")) return null;
    var a = {};
    for (var i = 0; i < Q.length; i++) { var k = +code.charAt(i); if (k >= Q[i].o.length) return null; a[Q[i].id] = k; }
    return a;
  }
  function addressWith(code) {
    var params = new URLSearchParams(location.search);
    if (code) params.set("slp", code); else params.delete("slp");
    var q = params.toString();
    return location.pathname + (q ? "?" + q : "") + location.hash;
  }
  function keepResult(code) {
    try { if (code) sessionStorage.setItem(KEEP, code); else sessionStorage.removeItem(KEEP); } catch (e) {}
    try { history.replaceState(history.state, "", addressWith(code)); } catch (e) {}
  }
  function kept() {
    var code = null;
    try { code = new URLSearchParams(location.search).get("slp"); } catch (e) {}
    if (!unpack(code)) { try { code = sessionStorage.getItem(KEEP); } catch (e) { code = null; } }
    return unpack(code);
  }

  function showResults() {
    var r = compute(ans);
    keepResult(pack(ans));
    var sess = root.WEBINAR_SESSION || {};
    var text = message(ans, r, sess.ad, sess.lead_id);
    var link = whatsappLink(C.whatsappNumber || "", text);
    var v = view(ans, r);
    var h = '<p class="eyebrow">Your scorecard: property</p><h2>' + esc(v.h2) + '</h2><p class="lead">' + esc(v.lead) + '</p>';
    h += '<div class="sl-hero' + (v.healthy ? ' sl-onpace' : '') + '"><p class="sl-k">' + esc(v.hero.k) + '</p><p class="sl-big">' + esc(v.hero.name) + '</p><p>' + esc(v.hero.line) + '</p></div>';
    h += '<div class="sl-break"><p class="sl-recap">Each area is scored from 0 to 100 from your answers. The higher the score, the worse it is leaking. Where areas score the same, the lower leak number is listed first.</p>';
    h += '<ul class="sl-leaks">';
    v.cards.forEach(function (c, i) {
      var marked = i < 2 && c.band !== "ok";
      var tag = c.tags.map(function (t, j) { return '<span class="' + (j === 0 && marked ? 'sl-tag' : 'sl-tie') + '">' + esc(t) + '</span>'; }).join('');
      h += '<li class="sl-lk sl-lk-' + c.band + (marked ? ' sl-worst' : '') + (marked && i === 0 ? ' sl-worst1' : '') + '">';
      h += '<div class="sl-top"><span class="sl-nm">' + esc(c.name) + '</span><span class="sl-sc sl-' + c.band + '"><b>' + c.score + '</b>/100</span></div>';
      h += '<div class="sl-track" aria-hidden="true"><div class="sl-fill sl-bg-' + c.band + '" style="width:' + c.score + '%"></div></div>';
      h += '<p class="sl-meta"><span class="sl-pill sl-pill-' + c.band + '">' + c.bandWord + '</span>' + tag + '</p>';
      if (c.line) h += '<p class="sl-line">' + esc(c.line) + '</p>';
      h += '</li>';
    });
    h += '</ul>';
    h += '<p class="sl-fine"><b>How this was worked out.</b> Your scores come from your own answers. The sales figure uses only your own numbers: the units you have left, divided by the months you gave yourself, against what you sell a month now, at your average unit price. Each band is read at about its middle; the open-ended ones as 150 units and KES 50M.</p></div>';
    h += '<div class="sl-cta sl-send-top"><h3>Talk it through with Vanessa</h3>';
    h += '<ul class="sl-gets"><li>Which leak is costing you the most sales</li><li>What to fix first, for your development</li><li>A 30-minute call at a time that suits you</li></ul>';
    h += '<a class="button sl-wa" id="slp-send" href="' + esc(link) + '" target="_blank" rel="noopener">Send my result on WhatsApp</a>';
    h += '<p class="sl-wa-note">Your result is already typed in. Takes 10 seconds. Replies in minutes.</p>';
    h += '<details class="sl-preview"><summary>See the message first</summary><pre id="slp-msg">' + esc(text) + '</pre></details></div>';
    h += '<button class="sl-ghost" type="button" id="slp-again">Start again</button>';
    res.innerHTML = h;
    quiz.hidden = true; res.hidden = false;
    box.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    var hd = res.querySelector("h2"); if (hd) { hd.setAttribute("tabindex", "-1"); try { hd.focus({ preventScroll: true }); } catch (e) {} }
    track("scorecard_complete", { worst_1: LEAKS[r.worst[0]].n, worst_2: LEAKS[r.worst[1]].n });
    document.getElementById("slp-send").addEventListener("click", function () { track("scorecard_whatsapp_click", { worst_1: LEAKS[r.worst[0]].n, button: "slp-send" }); });
    document.getElementById("slp-again").addEventListener("click", function () {
      ans = {}; idx = 0; res.hidden = true; res.innerHTML = ""; intro.hidden = false; keepResult(""); keepInView();
    });
  }

  /* A kept result comes back on load, unless the shop branch already showed one. */
  (function () {
    var a = kept();
    if (!a || intro.hidden) return;
    ans = a; intro.hidden = true; quiz.hidden = true;
    var scroll = box.scrollIntoView; box.scrollIntoView = function () {};
    try { showResults(); } finally { box.scrollIntoView = scroll; }
    var hd = res.querySelector("h2"); if (hd) { try { hd.blur(); } catch (e) {} }
  })();

  startBtn.addEventListener("click", function () {
    intro.hidden = true; quiz.hidden = false; render(); keepInView(true);
    track("scorecard_start");
  });
  next.addEventListener("click", function () {
    if (ans[Q[idx].id] === undefined) return;
    if (idx < Q.length - 1) { idx++; render(); keepInView(); } else showResults();
  });
  back.addEventListener("click", function () {
    if (idx > 0) { idx--; render(); keepInView(); }
    else { quiz.hidden = true; intro.hidden = false; keepInView(); }
  });
})(typeof window !== "undefined" ? window : globalThis);
