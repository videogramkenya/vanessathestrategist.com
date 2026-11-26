/* The Six Leaks Scorecard, under the webinar video (ticket #065, 26 Nov 2026).
   Questions, scores and cost maths are Vanessa's working draft, unchanged except that dashes in the wording
   became "to" or a colon, and the benchmark lines say "placed an order" (our record counts orders taken in
   chat, not checked as paid). The result goes into a prefilled WhatsApp message in ONE fixed layout that the
   bot (ticket #066) reads: see message(). Change that layout only together with #066.
   The core (questions, compute, message) has no page code, so it can be tested on its own. */
(function (root) {
  "use strict";

  var VERSION = "1";

  /* [label, value]. For the first four the value is a working number for the cost maths; for the rest it is the
     leak score that answer gives (0 healthy, 100 leaking badly). */
  var Q = [
    { id: "rev", leak: null, t: "What does the business do in a typical month?", h: "Revenue, before costs.",
      o: [["Under KES 1M", 750000], ["KES 1M to 2M", 1500000], ["KES 2M to 3M", 2500000], ["KES 3M to 5M", 4000000], ["KES 5M to 10M", 7500000], ["Over KES 10M", 12000000]] },
    { id: "aov", leak: null, t: "What does an average order come to?", h: "Your best guess is fine.",
      o: [["Under KES 1,500", 1000], ["KES 1,500 to 3,000", 2200], ["KES 3,000 to 7,000", 5000], ["KES 7,000 to 15,000", 10000], ["Over KES 15,000", 20000]] },
    { id: "enq", leak: null, t: "Roughly how many people message you in a month?", h: "Instagram DMs, WhatsApp, everything.",
      o: [["Under 200", 150], ["200 to 500", 350], ["500 to 1,000", 750], ["1,000 to 2,000", 1500], ["Over 2,000", 2800], ["Honestly, no idea", -1]] },
    { id: "ads", leak: null, t: "What do you spend on ads a month?", h: "Meta and TikTok combined.",
      o: [["Nothing right now", 0], ["Under KES 50,000", 30000], ["KES 50,000 to 150,000", 100000], ["KES 150,000 to 300,000", 220000], ["KES 300,000 to 500,000", 400000], ["Over KES 500,000", 700000]] },

    { id: "rate", leak: 0, t: "Of everyone who messages you, how many actually buy?", h: "In the shop we studied, about 1 in 5 placed an order.",
      o: [["Fewer than 1 in 20", 90], ["About 1 in 10", 70], ["About 1 in 5", 35], ["More than 1 in 4", 18], ["I don't know", 80]] },
    { id: "speed", leak: 1, t: "How long before a new message gets a real reply?", h: "Not a holding message, an actual answer.",
      o: [["Within a few minutes", 10], ["Within the hour", 30], ["Same day", 60], ["Next day or later", 88], ["It depends who's free", 72]] },
    { id: "night", leak: 1, t: "Who answers messages after 8pm and on Sundays?", h: "",
      o: [["Nobody", 92], ["Me, when I see them", 55], ["A team member on shift", 35], ["Something automated", 10]] },
    { id: "follow", leak: 2, t: "Someone asks the price, then goes quiet. What happens next?", h: "In the shop we studied, 88 people went quiet after the price in three weeks.",
      o: [["Nothing. We move on.", 95], ["Someone remembers, sometimes", 72], ["We follow up within a few days", 42], ["An automatic follow-up goes out", 15]] },
    { id: "attr", leak: 3, t: "Could you say which ad produced your last ten orders?", h: "",
      o: [["No", 90], ["Roughly, by guessing", 58], ["Yes, exactly", 15]] },
    { id: "paid", leak: 3, t: "Do you check orders against the till to confirm they were actually paid?", h: "Said-they-paid and did-pay are different numbers.",
      o: [["No", 90], ["Manually, sometimes", 52], ["Every order, every time", 12]] },
    { id: "cap", leak: 4, t: "Have you ever turned ads off because you couldn't keep up?", h: "Stock, replies, delivery: any of it.",
      o: [["Yes, more than once", 85], ["Once or twice", 52], ["No, never", 20]] },
    { id: "repeat", leak: 5, t: "What share of your orders come from people who bought before?", h: "",
      o: [["I don't know", 85], ["Under 1 in 10", 70], ["Between 1 and 3 in 10", 42], ["More than 3 in 10", 16]] }
  ];

  var LEAKS = [
    { n: "The Wrong Crowd", d: "Your ads are working. They're bringing browsers.", fix: "Rebuild the targeting and the creative around people who buy, not people who scroll." },
    { n: "The Unanswered", d: "They messaged. Nobody replied, or nobody replied in time.", fix: "An agent that answers every message in seconds, including at 11pm on a Sunday." },
    { n: "The Forgotten", d: "They asked the price, went quiet, and nobody went back.", fix: "An automatic follow-up that runs whether or not anyone remembers." },
    { n: "The Blind Spot", d: "You can't trace a shilling of ad spend to a paid order.", fix: "One dashboard from ad click to confirmed payment, reconciled against the till." },
    { n: "The Bottleneck", d: "Orders arrive faster than stock, payment or delivery can clear them.", fix: "Stock, payments and delivery wired into the same system that takes the order." },
    { n: "The One-Timer", d: "They bought once. You never got them back.", fix: "A replenishment and cross-sell sequence built on what they already bought." }
  ];

  /* Thousands with commas, written out by hand so every browser gives the same text. */
  function group(n) {
    var s = String(Math.round(n)), out = "";
    while (s.length > 3) { out = "," + s.slice(-3) + out; s = s.slice(0, -3); }
    return s + out;
  }
  function fmt(n) { var r = n >= 100000 ? 5000 : (n >= 20000 ? 1000 : 50); return group(Math.round(n / r) * r); }

  /* answers: { rev: 0, aov: 2, ... } = the index of the chosen option for each of the 12 questions. */
  function compute(answers) {
    function v(id) { var q = byId[id]; return q.o[answers[id]][1]; }
    var scores = [0, 0, 0, 0, 0, 0], counts = [0, 0, 0, 0, 0, 0];
    Q.forEach(function (q) {
      if (q.leak === null || answers[q.id] === undefined) return;
      scores[q.leak] += v(q.id); counts[q.leak]++;
    });
    for (var k = 0; k < 6; k++) scores[k] = counts[k] ? Math.round(scores[k] / counts[k]) : 50;

    var rev = v("rev"), aov = v("aov"), enq = v("enq");
    var ordersFromRev = rev / aov;
    if (enq < 0) enq = Math.round(ordersFromRev / 0.15);
    var rate = { 0: 0.04, 1: 0.10, 2: 0.20, 3: 0.28, 4: 0.12 }[answers.rate];

    var cost = [0, 0, 0, 0, 0, 0];
    /* Leaks 1, 2 and 3 draw on the SAME pool of enquiries, so the same lost customer can appear in more
       than one. OVERLAP discounts the double count. */
    var OVERLAP = 0.7;
    /* 1 Wrong Crowd: gap to a 15% floor, half of it treated as addressable */
    cost[0] = (rate < 0.15 ? enq * (0.15 - rate) * aov * 0.5 : 0) * OVERLAP;
    /* 2 Unanswered: share of enquiries never properly answered, at their own order rate */
    var unans = { 0: 0.02, 1: 0.05, 2: 0.12, 3: 0.22, 4: 0.16 }[answers.speed] *
      (answers.night === 0 ? 1.5 : (answers.night === 1 ? 1.2 : (answers.night === 2 ? 1.0 : 0.6)));
    cost[1] = enq * Math.min(unans, 0.4) * rate * aov * OVERLAP;
    /* 3 Forgotten: 11.5% price drop-off benchmark, share recoverable by follow-up */
    cost[2] = enq * 0.115 * { 0: 0.30, 1: 0.22, 2: 0.12, 3: 0.04 }[answers.follow] * aov * OVERLAP;
    /* 5 Bottleneck: revenue lost while ads were off */
    cost[4] = { 0: 0.06, 1: 0.02, 2: 0 }[answers.cap] * rev;
    /* 6 One-Timer: gap to a 22% repeat rate, a third of it treated as winnable */
    var rep = { 0: 0.05, 1: 0.06, 2: 0.20, 3: 0.35 }[answers.repeat];
    cost[5] = rep < 0.22 ? ordersFromRev * (0.22 - rep) * aov * 0.35 : 0;
    /* 4 Blind Spot is not a direct loss: it is why the others persist */
    cost[3] = -1;

    var total = 0, c;
    for (c = 0; c < 6; c++) if (cost[c] > 0) total += cost[c];
    /* Never claim more than a fifth of revenue is recoverable in a month. */
    if (total > rev * 0.20) { var sc = rev * 0.20 / total; for (c = 0; c < 6; c++) if (cost[c] > 0) cost[c] *= sc; total = rev * 0.20; }

    /* Worst first. Ties keep the leak order 1 to 6 (the sort is stable), so the same answers always give the
       same worst two. */
    var order = [0, 1, 2, 3, 4, 5].sort(function (a, b) { return scores[b] - scores[a]; });
    return { scores: scores, cost: cost, total: total, enq: enq, rate: rate, aov: aov, rev: rev,
             order: order, worst: order.slice(0, 2), healthy: scores[order[0]] < 38 };
  }

  function estimateText(r) { return r.total >= 1 ? "KES " + fmt(r.total * 0.6) + " to " + fmt(r.total) + " a month" : "none"; }
  function label(answers, id) { return byId[id].o[answers[id]][0]; }

  /* THE FIXED LAYOUT the bot reads (ticket #066). One field per line, "Name: value", always in this order,
     always present. Order of the first seven follows Launch Pack v3, build step 3. */
  function message(answers, r, ad, lead) {
    var lines = ["Hi Vanessa, I just did the Six Leaks Scorecard.", ""];
    for (var k = 0; k < 6; k++) lines.push(LEAKS[k].n + ": " + r.scores[k]);
    lines.push("Worst leak: " + LEAKS[r.worst[0]].n);
    lines.push("Second worst leak: " + LEAKS[r.worst[1]].n);
    lines.push("Revenue: " + label(answers, "rev"));
    lines.push("Ad spend: " + label(answers, "ads"));
    lines.push("Buying rate: " + label(answers, "rate"));
    lines.push("Estimated leak: " + estimateText(r));
    lines.push("Ad: " + (ad ? ad : "no ad"));
    lines.push("Average order: " + label(answers, "aov"));
    lines.push("Messages a month: " + label(answers, "enq"));
    lines.push("Webinar lead: " + (lead ? lead : "none"));
    lines.push("Scorecard version: " + VERSION);
    lines.push("");
    lines.push("I'd like to talk about it.");
    return lines.join("\n");
  }
  function whatsappLink(number, text) { return "https://wa.me/" + number + "?text=" + encodeURIComponent(text); }

  var byId = {};
  Q.forEach(function (q) { byId[q.id] = q; });
  root.SixLeaks = { VERSION: VERSION, Q: Q, LEAKS: LEAKS, compute: compute, message: message, whatsappLink: whatsappLink, fmt: fmt, estimateText: estimateText };

  /* ---------------- the page ---------------- */
  if (typeof document === "undefined") return;
  var box = document.getElementById("sl-root");
  if (!box) return;

  var C = root.WEBINAR_CONFIG || {};
  var ans = {}, idx = 0;
  var intro = document.getElementById("sl-intro"), quiz = document.getElementById("sl-quiz"),
      body = document.getElementById("sl-q"), res = document.getElementById("sl-results"),
      back = document.getElementById("sl-back"), next = document.getElementById("sl-next"),
      plabel = document.getElementById("sl-plabel"), pfill = document.getElementById("sl-pfill"),
      pbar = document.getElementById("sl-pbar"), nhint = document.getElementById("sl-nhint");
  var calm = root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function track(name, params) { try { if (root.analyticsEnabled) gtag("event", name, params || {}); } catch (e) {} }
  /* Keep the scorecard's top in view without jumping back up to the video. */
  function keepInView(evenIfBelow) {
    var top = box.getBoundingClientRect().top;
    if (top < 0 || (evenIfBelow && top > root.innerHeight * 0.25)) box.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  }
  function sev(s) { return s >= 65 ? "bad" : (s >= 38 ? "watch" : "ok"); }
  function sevWord(s) { return s >= 65 ? "Leaking" : (s >= 38 ? "Watch" : "Holding"); }
  function two(n) { return n < 10 ? "0" + n : String(n); }
  /* What the page says about a leak for THIS person, by its state (design challenges 1 and 2). Wording only: no
     score, ranking or figure changes, and the WhatsApp message is not affected.
     - Leaking (65 and over): Vanessa's own problem line.
     - Watch (38 to 64): the same problem, said as partly happening.
     - Holding (under 38): what the answers say is working.
     A shop that runs no ads ("Nothing right now") never reads about its ads or ad spend. */
  var WATCH = [
    "Some of the people who message you are browsing rather than buying.",
    "Some messages wait too long for a real reply.",
    "Some people who go quiet after the price are not followed up.",
    "You can only partly trace ad spend and payments to orders.",
    "Orders have sometimes come in faster than stock, payment or delivery could clear them.",
    "Fewer customers come back than could."
  ];
  var HOLDING = [
    "From your answers, the people who message you buy at a healthy rate.",
    "From your answers, messages get a real reply quickly, out of hours too.",
    "From your answers, people who go quiet after the price are followed up.",
    "From your answers, you can tell which ad an order came from and check it was paid.",
    "From your answers, stock, payment and delivery have kept up with orders.",
    "From your answers, a good share of orders come from people who bought before."
  ];
  var NO_ADS = {
    0: { bad: "You are not running ads right now, so this is about who reaches you through your other channels.",
         watch: "You are not running ads right now. Some of the people who reach you through your other channels are browsing rather than buying.",
         fix: "When you do advertise, build the targeting and the creative around people who buy, not people who scroll." },
    3: { bad: "You are not running ads right now, so this is about whether you can tell where each order came from and whether it was paid.",
         watch: "You are not running ads right now. You can only partly tell where orders came from and whether they were paid.",
         ok: "From your answers, you can tell where orders came from and check they were paid.",
         fix: "One record from first message to confirmed payment, checked against the till." }
  };
  function leakText(k, score) {
    var st = sev(score), noAds = ans.ads === 0 && NO_ADS[k];
    var d = st === "bad" ? LEAKS[k].d : (st === "watch" ? WATCH[k] : HOLDING[k]);
    if (noAds) d = noAds[st] || d;
    return { d: d, fix: noAds ? noAds.fix : LEAKS[k].fix };
  }

  function render() {
    var q = Q[idx];
    var h = '<h3 id="sl-qt">' + esc(q.t) + '</h3>';
    if (q.h) h += '<p class="sl-hint">' + esc(q.h) + '</p>';
    h += '<div class="sl-opts" role="group" aria-labelledby="sl-qt">';
    q.o.forEach(function (o, i) {
      h += '<button class="sl-opt" type="button" aria-pressed="' + (ans[q.id] === i ? "true" : "false") + '" data-i="' + i + '"><span class="sl-dot" aria-hidden="true"></span><span>' + esc(o[0]) + '</span></button>';
    });
    h += '</div>';
    body.innerHTML = h;
    plabel.textContent = "Question " + (idx + 1) + " of " + Q.length;
    pbar.setAttribute("aria-valuenow", String(idx + 1));
    progress();
    back.style.visibility = idx === 0 ? "hidden" : "visible";
    setNext(ans[q.id] !== undefined);
    next.textContent = idx === Q.length - 1 ? "See my leaks" : "Next";
    Array.prototype.forEach.call(body.querySelectorAll(".sl-opt"), function (b) {
      b.addEventListener("click", function () {
        var k = +b.getAttribute("data-i");
        ans[q.id] = k;
        Array.prototype.forEach.call(body.querySelectorAll(".sl-opt"), function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        setNext(true);
        progress();
        if (idx < Q.length - 1) setTimeout(function () {
          if (Q[idx] !== q) return;
          /* a tap leaves focus (and on phones a hover look) on the spot; drop it so the next question looks untouched */
          try { b.blur(); } catch (e) {}
          idx++; render(); keepInView();
        }, 180);
      });
    });
  }
  /* The bar shows answers given, so it reaches 100% when the twelfth is answered (finding 16). */
  function progress() {
    var done = 0; Q.forEach(function (q) { if (ans[q.id] !== undefined) done++; });
    pfill.style.width = Math.round(done / Q.length * 100) + "%";
  }
  function setNext(ok) {
    next.disabled = !ok;
    nhint.textContent = ok ? "" : "Pick an answer to go on.";
  }

  function sendButton(link, id) {
    return '<a class="button sl-wa" id="' + id + '" href="' + esc(link) + '" target="_blank" rel="noopener">Send my scorecard on WhatsApp</a>';
  }

  function showResults() {
    var r = compute(ans);
    var sess = root.WEBINAR_SESSION || {};
    var text = message(ans, r, sess.ad, sess.lead_id);
    var link = whatsappLink(C.whatsappNumber || "", text);
    var w0 = leakText(r.worst[0], r.scores[r.worst[0]]);
    var hero = '<div class="sl-hero"><p class="sl-k">Your weakest area, from your answers</p><p class="sl-big">' + esc(LEAKS[r.worst[0]].n) + '</p><p>' + esc(w0.d) + '</p><p class="sl-fixl"><b>' + (r.healthy ? 'To tighten it:' : 'The fix:') + '</b> ' + esc(w0.fix) + '</p></div>';
    var h = '<p class="eyebrow">Your scorecard</p>';
    if (r.healthy) {
      h += '<h2>Nothing here is badly broken.</h2>';
      h += '<p class="lead">On your own answers, all six are holding. Your weakest area is below: still the first place to look, but it is not urgent. You do not have a leak problem, you have an optimisation problem, and those are worth less than people claim.</p>';
      h += hero;
    } else {
      h += '<h2>You&rsquo;re leaking an estimated KES ' + fmt(r.total * 0.6) + ' to ' + fmt(r.total) + ' a month.</h2>';
      h += '<p class="lead">That is revenue the business is already paying to attract and is not collecting. Your two weakest areas, from your answers, are marked below.</p>';
      h += hero;
    }
    h += '<div class="sl-send-top">' + sendButton(link, "sl-send-top") + '<p class="small">Your result, in one message, to us on WhatsApp. You can read it before you send it.</p></div>';
    h += '<p class="sl-recap">Worked from your answers: about <b>' + fmt(r.enq) + '</b> enquiries a month, <b>' + Math.round(r.rate * 100) + '%</b> of them buying, average order <b>KES ' + fmt(r.aov) + '</b>.</p>';
    h += '<p class="sl-scale">Each area is scored from 0 to 100 from your answers. The higher the score, the worse it is leaking. The score is not the money: the shilling figure under each area is the estimate. Where areas share a score, the lower leak number is listed first.</p>';
    h += '<ul class="sl-leaks">';
    var s0 = r.scores[r.order[0]], s1 = r.scores[r.order[1]];
    r.order.forEach(function (k, i) {
      var s = r.scores[k], sv = sev(s), tag = "";
      if (i === 0) tag = '<span class="sl-tag">Weakest</span>' + (s1 === s0 ? ' <span class="sl-tie">same score as second weakest</span>' : '');
      else if (i === 1) tag = '<span class="sl-tag">Second weakest</span>' + (s1 === s0 ? ' <span class="sl-tie">same score as weakest</span>' : '');
      else if (s === s1) tag = '<span class="sl-tie">same score as second weakest</span>';
      h += '<li class="sl-lk' + (i < 2 ? ' sl-worst' : '') + '"><p class="sl-ln">Leak ' + two(k + 1) + (tag ? ' ' + tag : '') + '</p>';
      h += '<div class="sl-top"><span class="sl-nm">' + esc(LEAKS[k].n) + '</span><span class="sl-sc sl-' + sv + '">' + sevWord(s) + ' &middot; ' + s + ' of 100</span></div>';
      h += '<div class="sl-track" aria-hidden="true"><div class="sl-fill sl-bg-' + sv + '" style="width:' + s + '%"></div></div>';
      if (i > 0) h += '<p>' + esc(leakText(k, s).d) + '</p>'; /* the weakest one's line is in the box above */
      if (r.cost[k] > 0) h += '<p class="sl-cost">About KES ' + fmt(r.cost[k]) + ' a month</p>';
      else if (r.cost[k] === -1) h += '<p class="sl-cost">' + (sv === 'ok' ? 'No figure: this area costs nothing directly, it is how you see the other five' : 'No figure: this is the leak that hides the other five') + '</p>';
      h += '</li>';
    });
    h += '</ul>';
    h += '<div class="sl-cta"><h3>Then what?</h3>';
    h += '<p>Send your result through on WhatsApp and we will tell you which leak to fix first, and whether it is worth fixing at all.</p>';
    h += '<p>There are two ways this goes. Either we hand you the system and you run it, which is what most shops want. Or we run the whole thing for you, which only makes sense above a certain size, and we will tell you straight whether you are there.</p>';
    h += '<p>Either way the answer depends on your numbers, which is why we ask for them before we say anything.</p>';
    h += sendButton(link, "sl-send");
    h += '<details class="sl-preview"><summary>See the message first</summary><pre id="sl-msg">' + esc(text) + '</pre></details></div>';
    h += '<p class="sl-fine"><b>How this was worked out.</b> Your scores come from your own answers. The shilling estimates combine your revenue, average order value and message volume with benchmarks from one Kenyan shop whose entire inbox we read: 768 customers over three weeks, 157 orders, 20% of customers placing an order, 11.5% going quiet after the price, 6.5% never getting a useful reply at all. Where you said you did not know a number, we assumed the middle. These are estimates for a conversation, not an audit, and your real figures will differ.</p>';
    h += '<button class="sl-ghost" type="button" id="sl-again">Start again</button>';
    res.innerHTML = h;
    quiz.hidden = true; res.hidden = false;
    keepInView(true);
    var hd = res.querySelector("h2"); if (hd) { hd.setAttribute("tabindex", "-1"); try { hd.focus({ preventScroll: true }); } catch (e) {} }
    track("scorecard_complete", { worst_1: LEAKS[r.worst[0]].n, worst_2: LEAKS[r.worst[1]].n });
    ["sl-send-top", "sl-send"].forEach(function (id) {
      document.getElementById(id).addEventListener("click", function () { track("scorecard_whatsapp_click", { worst_1: LEAKS[r.worst[0]].n, button: id }); });
    });
    document.getElementById("sl-again").addEventListener("click", function () {
      ans = {}; idx = 0; res.hidden = true; res.innerHTML = ""; intro.hidden = false; keepInView();
    });
  }

  document.getElementById("sl-start").addEventListener("click", function () {
    intro.hidden = true; quiz.hidden = false; render(); keepInView(true);
    track("scorecard_start");
  });
  next.addEventListener("click", function () {
    if (ans[Q[idx].id] === undefined) return;
    if (idx < Q.length - 1) { idx++; render(); keepInView(); } else showResults();
  });
  back.addEventListener("click", function () { if (idx > 0) { idx--; render(); keepInView(); } });

  /* "Score your six leaks" buttons further down the page. No # in the address: it can hold the sign-up. */
  Array.prototype.forEach.call(document.querySelectorAll("[data-to-scorecard]"), function (b) {
    b.addEventListener("click", function () {
      box.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
      track("scorecard_jump", { from: b.getAttribute("data-to-scorecard") });
    });
  });
})(typeof window !== "undefined" ? window : globalThis);
