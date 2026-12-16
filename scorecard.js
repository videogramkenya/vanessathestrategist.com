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
    { n: "The Wrong Crowd", d: "Your ads are working. They're bringing browsers.", fix: "Aim your ads, and the pictures and words in them, at people who buy, not people who scroll." },
    { n: "The Unanswered", d: "They messaged. Nobody replied, or nobody replied in time.", fix: "An agent that answers every message in seconds, including at 11pm on a Sunday." },
    { n: "The Forgotten", d: "They asked the price, went quiet, and nobody went back.", fix: "An automatic follow-up that runs whether or not anyone remembers." },
    { n: "The Blind Spot", d: "You can't trace a shilling of ad spend to a paid order.", fix: "One dashboard from ad click to confirmed payment, reconciled against the till." },
    { n: "The Bottleneck", d: "Orders arrive faster than stock, payment or delivery can clear them.", fix: "Stock, payments and delivery wired into the same system that takes the order." },
    { n: "The One-Timer", d: "They bought once. You never got them back.", fix: "Messages that bring past customers back, based on what each of them bought before." }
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

  /* ---------------- what the result page says (ticket #065, design challenge 3, Alex's option A) ----------------
     Every sentence about a leak is built from the person's OWN answers to the questions behind that leak, never
     from the averaged score, so no sentence can contradict an answer they gave. "I don't know" is shown as unknown.
     A shop that runs no ads ("Nothing right now") never reads about ads or ad spend in its result.
     None of this changes a score, the ranking, an estimate or the WhatsApp message: it only words them.
     Each table is indexed by the option number of its question (same order as Q above). */
  var WORDS = {
    rate: {
      ads: ["Fewer than 1 in 20 people who message you buy, so most of the people your ads bring are browsing.",
            "About 1 in 10 people who message you buy, so many of the people your ads bring are browsing.",
            "About 1 in 5 people who message you buy, about the same as the Nairobi shop described further down this page.",
            "More than 1 in 4 people who message you buy. That is a healthy rate.",
            "You don't know how many of the people who message you buy, so you cannot yet tell browsers from buyers."],
      none: ["Fewer than 1 in 20 people who message you buy, so most of the people who reach you are browsing.",
             "About 1 in 10 people who message you buy, so many of the people who reach you are browsing.",
             "About 1 in 5 people who message you buy, about the same as the Nairobi shop described further down this page.",
             "More than 1 in 4 people who message you buy. That is a healthy rate.",
             "You don't know how many of the people who message you buy, so you cannot yet tell browsers from buyers."]
    },
    speed: ["New messages get a real reply within a few minutes.",
            "New messages get a real reply within the hour.",
            "New messages get a real reply the same day.",
            "New messages wait until the next day or later for a real reply.",
            "How fast a new message gets a real reply depends on who is free."],
    night: ["After 8pm and on Sundays, nobody answers.",
            "After 8pm and on Sundays, you answer messages yourself when you see them.",
            "After 8pm and on Sundays, a team member on shift answers.",
            "After 8pm and on Sundays, something automated answers."],
    follow: ["When someone goes quiet after the price, nobody follows up.",
             "When someone goes quiet after the price, a follow-up happens only when someone remembers.",
             "When someone goes quiet after the price, you follow up within a few days.",
             "When someone goes quiet after the price, an automatic follow-up goes out."],
    attr: { ads: ["You cannot say which ad produced your recent orders.",
                  "You can say which ad produced an order only roughly, by guessing.",
                  "You can say exactly which ad produced your recent orders."],
            /* no ads: the "which ad" answer still counts in the score (Vanessa's maths); it is worded as where
               orders come from, never as ads */
            none: ["This area also counts your answer about knowing what brought in each order, and that answer raised its score.",
                   "This area also counts your answer about knowing what brought in each order, and that answer raised its score.",
                   "This area also counts your answer about knowing what brought in each order, and that answer kept its score low."] },
    paid: ["Orders are not checked against the till.",
           "Orders are checked against the till by hand, sometimes.",
           "Every order is checked against the till."],
    cap: { ads: ["You have turned ads off more than once because you could not keep up.",
                 "You have turned ads off once or twice because you could not keep up.",
                 "You have never had to turn ads off to keep up."],
           none: ["More than once, you have paused bringing in new customers because you could not keep up.",
                  "Once or twice, you have paused bringing in new customers because you could not keep up.",
                  "You have never had to pause bringing in new customers to keep up."] },
    repeat: ["You don't know how many orders come from people who bought before, so this is worth checking.",
             "Under 1 in 10 orders come from people who bought before.",
             "Between 1 and 3 in 10 orders come from people who bought before.",
             "More than 3 in 10 orders come from people who bought before. That is a healthy share."],
    fixNoAds: { 0: "Shape what you post and share around the people who buy, not the people who scroll.",
                3: "One record from first message to confirmed payment, checked against the till." },
    /* a no-ads shop that already checks every order is not offered till checking again */
    fixNoAdsPaid: "Note where each order came from (a post, a share, a returning customer) next to the order you already check.",
    /* the weakest of six where every answer behind it was already the best one: nothing to fix */
    nothing: "From your answers, nothing needs fixing here."
  };

  function hasAds(a) { return a.ads !== 0; }
  function band(s) { return s >= 65 ? "bad" : (s >= 38 ? "watch" : "ok"); }
  function bandWord(s) { return s >= 65 ? "Leaking" : (s >= 38 ? "Watch" : "Holding"); }

  function cardLine(a, k) {
    var ads = hasAds(a);
    if (k === 0) return WORDS.rate[ads ? "ads" : "none"][a.rate];
    if (k === 1) return WORDS.speed[a.speed] + " " + WORDS.night[a.night];
    if (k === 2) return WORDS.follow[a.follow];
    if (k === 3) return ads ? WORDS.attr.ads[a.attr] + " " + WORDS.paid[a.paid] : WORDS.paid[a.paid] + " " + WORDS.attr.none[a.attr];
    if (k === 4) return WORDS.cap[ads ? "ads" : "none"][a.cap];
    return WORDS.repeat[a.repeat];
  }
  /* The best option of each question that feeds a leak (index into Q's options). */
  var BEST = { rate: 3, speed: 0, night: 3, follow: 3, attr: 2, paid: 2, cap: 2, repeat: 3 };
  var FEEDS = { 0: ["rate"], 1: ["speed", "night"], 2: ["follow"], 3: ["attr", "paid"], 4: ["cap"], 5: ["repeat"] };
  function allBest(a, k) { return FEEDS[k].every(function (id) { return a[id] === BEST[id]; }); }
  function fixLine(a, k) {
    if (allBest(a, k)) return WORDS.nothing;
    if (k === 3 && !hasAds(a) && a.paid === 2) return WORDS.fixNoAdsPaid;
    return (!hasAds(a) && WORDS.fixNoAds[k]) || LEAKS[k].fix;
  }
  /* Totals under this are not stated: too small to matter to a shop (round 4 finding 3). */
  var FLOOR = 5000;

  /* The whole result as text, no page code, so it can be checked for every answer set. */
  function view(a, r) {
    var top = r.scores[r.order[0]];
    var layout = top >= 65 ? "leaking" : (top >= 38 ? "watch" : "healthy");
    var est = "KES " + fmt(r.total * 0.6) + " to " + fmt(r.total) + " a month";
    var v = { layout: layout, cards: [] };
    var big = r.total >= FLOOR;
    if (layout === "leaking") {
      var nBad = 0; r.order.forEach(function (k) { if (band(r.scores[k]) === "bad") nBad++; });
      var COUNT = ["", "One area is", "Two areas are", "Three areas are", "Four areas are", "Five areas are", "Six areas are"];
      v.h2 = big ? "You’re leaking an estimated " + est + "." : COUNT[nBad] + " leaking badly.";
      v.lead = (big ? (hasAds(a) ? "That is revenue the business is already paying to attract and is not collecting. "
                                 : "That is revenue from people who already reach you that is not being collected. ") : "") +
               "Your two weakest areas, from your answers, are marked below.";
    } else if (layout === "watch") {
      v.h2 = "Nothing is leaking badly, but some areas need watching.";
      v.lead = "Your two weakest areas, from your answers, are marked below." +
               (big ? " Closing every gap could be worth about " + est + " in all, from your answers." : "");
    } else {
      v.h2 = "Nothing here is badly broken.";
      v.lead = allBest(a, r.order[0])
        ? "From your answers, all six are holding. Even the area that scored highest, below, has nothing to fix."
        : "From your answers, all six are holding. The area that scored highest is below: it is the first place to look, but it is not urgent.";
    }
    var w = r.order[0];
    v.hero = { name: LEAKS[w].n, line: cardLine(a, w), fixLabel: allBest(a, w) ? "" : (layout === "healthy" ? "To tighten it:" : "The fix:"), fix: fixLine(a, w) };
    var enqKnown = a.enq !== 5, rateKnown = a.rate !== 4;
    var known = [], guessed = [];
    (enqKnown ? known : guessed).push("about " + fmt(r.enq) + " enquiries a month" + (enqKnown ? "" : " (from your revenue)"));
    (rateKnown ? known : guessed).push(Math.round(r.rate * 100) + "% of " + (enqKnown && rateKnown ? "them" : "enquiries") + " buying");
    known.push("average order KES " + fmt(r.aov));
    v.recap = "Worked from your answers: " + known.join(", ") + "." +
              (guessed.length ? " Assumed, as you did not know: " + guessed.join(" and ") + "." : "");
    var s0 = r.scores[r.order[0]], s1 = r.scores[r.order[1]];
    r.order.forEach(function (k, i) {
      var s = r.scores[k], tags = [];
      if (i === 0) { tags.push("Weakest"); if (s1 === s0) tags.push("same score as second weakest"); }
      else if (i === 1) { tags.push("Second weakest"); if (s1 === s0) tags.push("same score as weakest"); }
      else if (s === s1) tags.push("same score as second weakest");
      var cost = "";
      if (r.cost[k] > 0) cost = (band(s) === "ok" ? "Room to gain: about KES " : "Estimated leak: about KES ") + fmt(r.cost[k]) + " a month";
      else if (r.cost[k] === -1) cost = band(s) === "ok" ? "No figure: this area costs nothing directly. It is how you see the other five."
                                                       : "No figure: this is the leak that hides the other five.";
      v.cards.push({ k: k, label: "Leak " + (k < 9 ? "0" : "") + (k + 1), name: LEAKS[k].n, band: band(s), bandWord: bandWord(s), score: s,
                     tags: tags, line: i === 0 ? "" : cardLine(a, k), cost: cost, note: r.cost[k] === -1 });
    });
    return v;
  }

  var byId = {};
  Q.forEach(function (q) { byId[q.id] = q; });
  root.SixLeaks = { VERSION: VERSION, Q: Q, LEAKS: LEAKS, compute: compute, message: message, whatsappLink: whatsappLink, fmt: fmt, estimateText: estimateText,
                    WORDS: WORDS, cardLine: cardLine, fixLine: fixLine, view: view };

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
  function track(name, params) { try { if (root.analyticsEnabled) gtag("event", name, params || {}); } catch (e) {} try { if (root.metaEvent) root.metaEvent(name); } catch (e) {} }
  /* Keep the scorecard's top in view without jumping back up to the video. */
  function keepInView(evenIfBelow) {
    var top = box.getBoundingClientRect().top;
    if (top < 0 || (evenIfBelow && top > root.innerHeight * 0.25)) box.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  }
  function two(n) { return n < 10 ? "0" + n : String(n); }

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
    back.style.visibility = "visible"; /* two-branch scorecard: Back on the first question returns to the choice of business */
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
        }, 260);   /* #072 design challenge 1, finding 10: the chosen tick stays visible for a moment */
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
    /* #072 design challenge 1, finding 10: a tap on an answer moves on by itself, so a greyed Next only suggests a step
       that does not exist. It stays out of sight (keeping its place) until this question has an answer. */
    next.style.visibility = ok ? "visible" : "hidden";
    nhint.textContent = "";
  }

  function sendButton(link, id) {
    return '<a class="button sl-wa" id="' + id + '" href="' + esc(link) + '" target="_blank" rel="noopener">Send my result on WhatsApp</a>';
  }

  /* Keep a finished result (ticket #065, send-back 5): a reload after going to WhatsApp shows it again. The twelve
     answers are kept as twelve digits (option numbers, question order) in session storage AND in the address
     (?sl=...), the same two places the ad ID lives, so a browser that refuses storage keeps it too. Nothing is sent. */
  var KEEP = "sixleaks_answers";
  function packAnswers(a) { return Q.map(function (q) { return String(a[q.id]); }).join(""); }
  function unpackAnswers(code) {
    if (!/^\d{12}$/.test(code || "")) return null;
    var a = {};
    for (var i = 0; i < Q.length; i++) { var k = +code.charAt(i); if (k >= Q[i].o.length) return null; a[Q[i].id] = k; }
    return a;
  }
  function addressWith(code) {
    var params = new URLSearchParams(location.search);
    if (code) params.set("sl", code); else params.delete("sl");
    var q = params.toString();
    return location.pathname + (q ? "?" + q : "") + location.hash;
  }
  function keepResult(code) {
    try { if (code) sessionStorage.setItem(KEEP, code); else sessionStorage.removeItem(KEEP); } catch (e) {}
    try { history.replaceState(history.state, "", addressWith(code)); } catch (e) {}
  }
  function keptAnswers() {
    var code = null;
    try { code = new URLSearchParams(location.search).get("sl"); } catch (e) {}
    if (!unpackAnswers(code)) { try { code = sessionStorage.getItem(KEEP); } catch (e) { code = null; } }
    return unpackAnswers(code);
  }

  function showResults() {
    var r = compute(ans);
    keepResult(packAnswers(ans));
    var sess = root.WEBINAR_SESSION || {};
    var text = message(ans, r, sess.ad, sess.lead_id);
    var link = whatsappLink(C.whatsappNumber || "", text);
    var v = view(ans, r);
    var h = '<p class="eyebrow">Your scorecard</p><h2>' + esc(v.h2) + '</h2><p class="lead">' + esc(v.lead) + '</p>';
    h += '<div class="sl-hero"><p class="sl-k">Your weakest area, from your answers</p><p class="sl-big">' + esc(v.hero.name) + '</p><p>' + esc(v.hero.line) + '</p><p class="sl-fixl">' + (v.hero.fixLabel ? '<b>' + esc(v.hero.fixLabel) + '</b> ' : '') + esc(v.hero.fix) + '</p></div>';
    /* The breakdown, shown (Alex, 28 Nov 2026, v2): one card per leak, the same layout for all six. */
    h += '<div class="sl-break"><p class="sl-recap">' + esc(v.recap) + ' Each area is scored from 0 to 100 from your answers. The higher the score, the worse it is leaking. The score is not the money: the shilling figure under each area is the estimate. Where areas share a score, the lower leak number is listed first.</p>';
    h += '<ul class="sl-leaks">';
    v.cards.forEach(function (c, i) {
      var calmTags = c.band === "ok", marked = i < 2 && !calmTags;
      var tag = c.tags.map(function (t, j) { return '<span class="' + (j === 0 && marked ? 'sl-tag' : 'sl-tie') + '">' + esc(t) + '</span>'; }).join('');
      h += '<li class="sl-lk sl-lk-' + c.band + (marked ? ' sl-worst' : '') + (marked && i === 0 ? ' sl-worst1' : '') + '">';
      h += '<div class="sl-top"><span class="sl-nm">' + esc(c.name) + '</span><span class="sl-sc sl-' + c.band + '"><b>' + c.score + '</b>/100</span></div>';
      h += '<div class="sl-track" aria-hidden="true"><div class="sl-fill sl-bg-' + c.band + '" style="width:' + c.score + '%"></div></div>';
      h += '<p class="sl-meta"><span class="sl-pill sl-pill-' + c.band + '">' + c.bandWord + '</span>' + tag + '<span class="sl-ln">' + c.label + '</span></p>';
      if (c.line) h += '<p class="sl-line">' + esc(c.line) + '</p>'; /* the weakest one's line is in the box above */
      if (c.cost && c.note) h += '<p class="sl-note">' + esc(c.cost) + '</p>';
      else if (c.cost) {
        var cut = c.cost.indexOf(": ");
        h += '<p class="sl-cost"><span class="sl-cost-k">' + esc(c.cost.slice(0, cut)) + '</span><span class="sl-cost-v">' + esc(c.cost.slice(cut + 2)) + '</span></p>';
      }
      h += '</li>';
    });
    h += '</ul>';
    h += '<p class="sl-fine"><b>How this was worked out.</b> Your scores come from your own answers. The shilling estimates combine your revenue, average order value and message volume with benchmarks from one Kenyan shop whose entire inbox we read: 768 customers over three weeks, 157 orders, 20% of customers placing an order, 11.5% going quiet after the price, 6.5% never getting a useful reply at all. Where you said you did not know a number, we assumed the middle. These are estimates for a conversation, not an audit, and your real figures will differ.</p></div>';
    /* The one next step (Alex, 28 Nov 2026): Alex's words as approved, after the breakdown (v2). The button keeps its
       id "sl-send-top", so the click event is the same as before. */
    h += '<div class="sl-cta sl-send-top"><h3>Get your fix plan on WhatsApp</h3>';
    h += '<ul class="sl-gets"><li>Which leak to fix first, for your numbers</li><li>Whether it is worth fixing at your size</li><li>What it costs: a published monthly price, no surprise pitch</li></ul>';
    h += sendButton(link, "sl-send-top");
    h += '<p class="sl-wa-note">Your result is already typed in. Takes 10 seconds. Replies in minutes.</p>';
    h += '<details class="sl-preview"><summary>See the message first</summary><pre id="sl-msg">' + esc(text) + '</pre></details></div>';
    h += '<button class="sl-ghost" type="button" id="sl-again">Start again</button>';
    res.innerHTML = h;
    quiz.hidden = true; res.hidden = false;
    box.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" }); /* always: same place every time */
    var hd = res.querySelector("h2"); if (hd) { hd.setAttribute("tabindex", "-1"); try { hd.focus({ preventScroll: true }); } catch (e) {} }
    track("scorecard_complete", { worst_1: LEAKS[r.worst[0]].n, worst_2: LEAKS[r.worst[1]].n });
    ["sl-send-top"].forEach(function (id) { /* the second button (id "sl-send", in the old "Then what?" box) is gone */
      document.getElementById(id).addEventListener("click", function () { track("scorecard_whatsapp_click", { worst_1: LEAKS[r.worst[0]].n, button: id }); });
    });
    document.getElementById("sl-again").addEventListener("click", function () {
      ans = {}; idx = 0; res.hidden = true; res.innerHTML = ""; intro.hidden = false; keepResult(""); keepInView();
    });
  }

  /* A kept result comes back on load, without moving the page (the person may be at the video). */
  (function () {
    var kept = keptAnswers();
    if (!kept) return;
    ans = kept; intro.hidden = true; quiz.hidden = true;
    var scroll = box.scrollIntoView; box.scrollIntoView = function () {};
    try { showResults(); } finally { box.scrollIntoView = scroll; }
    var hd = res.querySelector("h2"); if (hd) { try { hd.blur(); } catch (e) {} }
  })();

  document.getElementById("sl-start").addEventListener("click", function () {
    intro.hidden = true; quiz.hidden = false; render(); keepInView(true);
    track("scorecard_start");
  });
  next.addEventListener("click", function () {
    if (ans[Q[idx].id] === undefined) return;
    if (idx < Q.length - 1) { idx++; render(); keepInView(); } else showResults();
  });
  back.addEventListener("click", function () { if (idx > 0) { idx--; render(); keepInView(); } else { quiz.hidden = true; intro.hidden = false; keepInView(); } });

  /* "Score your six leaks" buttons further down the page. No # in the address: it can hold the sign-up. */
  Array.prototype.forEach.call(document.querySelectorAll("[data-to-scorecard]"), function (b) {
    b.addEventListener("click", function () {
      box.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
      track("scorecard_jump", { from: b.getAttribute("data-to-scorecard") });
    });
  });
})(typeof window !== "undefined" ? window : globalThis);
