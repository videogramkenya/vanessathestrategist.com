/* The Six Leaks Scorecard: the choice of business and Vanessa's property branch (15 and 16 Dec 2026).
   Built from Vanessa's own scorecard page (her artifact of 14 Dec 2026): the property questions, answer values, sums,
   result wording, two time buttons and WhatsApp message are hers, word for word; the look is the website's own.
   "I sell products online" opens the ORIGINAL 12-question shop scorecard (scorecard.js), unchanged from live
   (Alex, 16 Dec 2026: Vanessa clarified that her shop questions were not meant to replace it). Its button presses the
   hidden #sl-start button that scorecard.js listens to.
   Her message gets two lines at the end, "Ad:" and "Webinar lead:" (Alex, 15 Dec 2026).
   A copy of her page's logic is kept in the Videogram project: website/webinar-twobranch/vanessa_page/. */
(function (root) {
  "use strict";

  /* Her two call times: Thursday 14:00 and Friday 15:00, always the next one to come (0 = Sunday). */
  var SLOTS = [{ dow: 4, hour: 14 }, { dow: 5, hour: 15 }];
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  function nextSlot(dow, hour, now) {
    now = now || new Date();
    var d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, 0, 0, 0);
    var delta = (dow - d.getDay() + 7) % 7;
    if (delta === 0) delta = 7;
    d.setDate(d.getDate() + delta);
    return d;
  }
  function slotLabel(d, hour) {
    return DAYS[d.getDay()] + " " + d.getDate() + " " + MONTHS[d.getMonth()] + ", " + (hour < 10 ? "0" + hour : hour) + ":00";
  }
  function kes(n) {
    if (!isFinite(n) || n <= 0) return "KES 0";
    var r;
    if (n >= 1000000) r = Math.round(n / 100000) * 100000;
    else if (n >= 100000) r = Math.round(n / 5000) * 5000;
    else r = Math.round(n / 1000) * 1000;
    return "KES " + r.toLocaleString("en-GB");
  }

  var BRANCHES = {
    ecom: { /* only the choice button: the shop questions are the original scorecard in scorecard.js */
      label: "I sell products online",
      blurb: "An online shop, a social commerce brand, orders through WhatsApp, Instagram or a website."
    },

    property: {
      label: "I sell property",
      blurb: "A developer or an agency with units to move and a sales team to move them.",
      leaks: [
        { key: "crowd", name: "The Wrong Crowd",
          q: "Of every 10 enquiries, how many can actually afford your lowest-priced unit?",
          why: "Your agents are spending the day on people who cannot buy. That is the most expensive traffic there is.",
          opts: [["7 or more", 10], ["4 to 6", 40], ["2 or 3", 70], ["Fewer than 2", 95]] },
        { key: "unanswered", name: "The Unanswered",
          q: "How long before a new enquiry gets its first reply?",
          why: "A buyer who does not hear back walks into another developer's show house. The first reply often decides the sale.",
          opts: [["Under 10 minutes", 10], ["Within an hour", 40], ["Later the same day", 70], ["Often not at all", 95]] },
        { key: "forgotten", name: "The Forgotten",
          q: "A buyer says they are ready in six months. What happens next?",
          why: "Long-timeline buyers are still buyers. Dropping them hands your pipeline to whoever follows up instead.",
          opts: [["Automatic nurture until they are ready", 10], ["An agent diarises them", 40], ["Noted, but nothing happens", 70], ["They are dropped", 95]] },
        { key: "bottleneck", name: "The Bottleneck",
          q: "How many raw enquiries does each agent handle in a month?",
          why: "Your sales team is carrying the whole lead generation operation, so nobody has time for the buyers who are ready now.",
          opts: [["Under 50", 10], ["50 to 150", 40], ["150 to 300", 70], ["Over 300", 95]] },
        { key: "blindspot", name: "The Blind Spot",
          q: "Can you say today how many enquiries became site visits, and how many became sales?",
          why: "Nobody can see contact through to close, so you cannot tell which marketing actually moved a unit.",
          opts: [["Both, updated daily", 10], ["Both, at month end", 40], ["One of the two", 70], ["Neither", 95]] },
        { key: "stalled", name: "The Stalled Visit",
          q: "Of 10 booked site visits, how many turn up and how many make an offer?",
          why: "A booked site visit is a buyer who already proved intent. Losing them there is the most expensive leak you have.",
          opts: [["8 turn up, 3 make an offer", 10], ["6 turn up, 2 make an offer", 40], ["4 turn up, 1 makes an offer", 70], ["We do not track it", 95]] }
      ],
      numbers: [
        { key: "units", q: "How many units are still unsold in your current development?",
          opts: [["1 to 10", 5], ["11 to 25", 18], ["26 to 50", 38], ["51 to 100", 75], ["Over 100", 150]] },
        { key: "price", q: "What is the average price of a unit?",
          opts: [["Under KES 5M", 4000000], ["KES 5M to 10M", 7500000], ["KES 10M to 20M", 15000000], ["KES 20M to 40M", 30000000], ["Over KES 40M", 50000000]] },
        { key: "pace", q: "How many units are you selling a month right now?",
          opts: [["Less than 1", 0.5], ["1 or 2", 1.5], ["3 to 5", 4], ["6 to 10", 8], ["More than 10", 12]] },
        { key: "months", q: "By when do you want these units sold?",
          opts: [["Within 3 months", 3], ["Within 6 months", 6], ["Within 12 months", 12], ["18 months or more", 18]] },
        { key: "adspend", q: "How much do you spend on ads a month?",
          opts: [["Under KES 150,000", 75000], ["KES 150,000 to 300,000", 225000], ["KES 300,000 to 500,000", 400000], ["Over KES 500,000", 600000]] }
      ],
      money: function (n) {
        var required = n.units / n.months;
        var shortfall = Math.max(0, required - n.pace);
        var amount = shortfall * n.price;
        return {
          amount: amount,
          headline: amount > 0 ? kes(amount) + " a month" : "You are on pace for your date",
          label: "Sales you are not making each month",
          short: "Sales gap",
          detail: amount > 0
            ? "To clear your units by your date you need to sell about " + (Math.round(required * 10) / 10) + " a month. You are selling " + n.pace + ". That gap is " + kes(amount) + " of sales every month it stays open."
            : "At " + n.pace + " a month you clear your units inside your window. The leaks below are what that pace is costing you in time and margin."
        };
      }
    }
  };
  var ORDER = ["ecom", "property"];
  var SHORT = { revenue: "Revenue", adspend: "Ad spend", convos: "Messages a month", rate: "Buying rate", aov: "Average order",
                units: "Units unsold", price: "Average unit", pace: "Selling a month", months: "Target window" };

  /* The whole result for a finished set of answers. pick = 11 option numbers: six leaks, then five numbers. */
  function result(branch, pick) {
    var b = BRANCHES[branch], nums = {};
    b.numbers.forEach(function (n, i) { nums[n.key] = n.opts[pick[6 + i]][1]; });
    var scored = b.leaks.map(function (l, i) { return { key: l.key, name: l.name, why: l.why, score: l.opts[pick[i]][1] }; });
    var ranked = scored.slice().sort(function (a, c) { return c.score - a.score; }); /* a stable sort: ties keep leak order */
    return { branch: branch, m: b.money(nums), scored: scored, worst: ranked.slice(0, 2) };
  }
  /* Her WhatsApp message, line for line, then two lines Alex added (15 Dec 2026) so the bot can tell which ad and which
     webinar sign-up the lead came from: "Ad: <id or no ad>" and "Webinar lead: <id or none>". chosen = a slot label, or null. */
  function summary(branch, pick, r, chosen, ad, lead) {
    var b = BRANCHES[branch], lines = [];
    lines.push("Six Leaks Scorecard");
    lines.push(branch === "ecom" ? "Online shop" : "Property");
    lines.push("Worst leak: " + r.worst[0].name);
    lines.push("Second worst: " + r.worst[1].name);
    b.numbers.forEach(function (n, i) { lines.push(SHORT[n.key] + ": " + n.opts[pick[6 + i]][0]); });
    lines.push((r.m.short || r.m.label) + ": " + r.m.headline);
    lines.push("I'd like to talk about it.");
    if (chosen) lines.push(chosen.replace(", ", " at ") + " works for me.");
    lines.push("Ad: " + (ad ? ad : "no ad"));
    lines.push("Webinar lead: " + (lead ? lead : "none"));
    return lines.join("\n");
  }
  function whatsappLink(number, text) { return "https://wa.me/" + number + "?text=" + encodeURIComponent(text); }

  root.SixLeaks = { BRANCHES: BRANCHES, SLOTS: SLOTS, kes: kes, nextSlot: nextSlot, slotLabel: slotLabel, result: result, summary: summary, whatsappLink: whatsappLink };

  /* ---------------- the page ---------------- */
  if (typeof document === "undefined") return;
  var box = document.getElementById("sl-root"); /* the scorecard's whole area, shared with the shop scorecard */
  if (!box) return;

  var C = root.WEBINAR_CONFIG || {};
  var stage = document.getElementById("slp-stage"), back = document.getElementById("slp-back"),
      pfill = document.getElementById("slp-pfill"), pbar = document.getElementById("slp-pbar");
  var calm = root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var state = { branch: null, pick: [], idx: 0 }; /* idx 0 = choice, 1 to 6 = leaks, 7 to 11 = numbers, 12 = result */
  var lastResult = null;

  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function track(name, params) { try { if (root.analyticsEnabled) gtag("event", name, params || {}); } catch (e) {} try { if (root.metaEvent) root.metaEvent(name); } catch (e) {} }
  /* Keep the scorecard's top in view without jumping back up to the video. */
  function keepInView(evenIfBelow) {
    var top = box.getBoundingClientRect().top;
    if (top < 72) box.scrollIntoView({ behavior: "auto", block: "start" }); /* the next question: a quick jump, never under the sticky header */
    else if (evenIfBelow && top > root.innerHeight * 0.25) box.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  }

  /* A finished result stays in the address (?sl=e or p, then 11 option numbers), so a reload after going to
     WhatsApp shows it again. Nothing is sent or stored anywhere else. */
  function codeOf() { return state.pick.join(""); }
  function readCode(code) {
    var m = /^(\d{11})$/.exec(code || "");
    if (!m) return null;
    var b = BRANCHES.property, pick = [];
    for (var i = 0; i < 11; i++) {
      var k = +m[1].charAt(i), q = i < 6 ? b.leaks[i] : b.numbers[i - 6];
      if (k >= q.opts.length) return null;
      pick.push(k);
    }
    return { branch: "property", pick: pick };
  }
  function keepCode(code) {
    try {
      var params = new URLSearchParams(location.search);
      if (code) params.set("slp", code); else params.delete("slp");
      var q = params.toString();
      history.replaceState(history.state, "", location.pathname + (q ? "?" + q : "") + location.hash);
    } catch (e) {}
  }

  function setProgress() {
    var pct = state.branch ? (state.idx / 12) * 100 : 0;
    pfill.style.width = Math.max(3, pct) + "%";
    pbar.setAttribute("aria-valuenow", String(state.idx));
  }

  function render() {
    back.hidden = state.idx === 0;
    setProgress();
    if (state.idx === 12) return renderResult();
    if (state.idx === 0) return renderBranch();
    var b = BRANCHES[state.branch];
    if (state.idx <= 6) return renderQuestion(b.leaks[state.idx - 1], "Leak " + state.idx + " of 6");
    return renderQuestion(b.numbers[state.idx - 7], "Your numbers " + (state.idx - 6) + " of 5");
  }

  function renderBranch() {
    var h = '<p class="sl-kick">Start here</p><h2 class="sl-qh" id="slp-title">Which of these is your business?</h2>';
    h += '<p class="sl-sub">The six leaks are the same six everywhere. What they cost you, and how you plug them, is not. Pick the one that fits and the questions change to match.</p>';
    h += '<div class="sl-picks">';
    ORDER.forEach(function (k) {
      h += '<button type="button" class="sl-pick" data-branch="' + k + '"><span class="sl-pick-t">' + esc(BRANCHES[k].label) + '</span><span class="sl-pick-s">' + esc(BRANCHES[k].blurb) + '</span></button>';
    });
    stage.innerHTML = h + '</div>';
    Array.prototype.forEach.call(stage.querySelectorAll(".sl-pick"), function (btn) {
      btn.addEventListener("click", function () {
        if (btn.getAttribute("data-branch") === "ecom") { document.getElementById("sl-start").click(); return; } /* the original shop scorecard */
        state.branch = "property"; state.pick = []; state.idx = 1;
        render(); keepInView(true);
        track("scorecard_start", { branch: state.branch });
      });
    });
  }

  function renderQuestion(item, kicker) {
    var at = state.idx - 1;
    var h = '<p class="sl-kick">' + esc(kicker) + '</p><h3 class="sl-qh" id="slp-qt">' + esc(item.q) + '</h3>';
    h += '<div class="sl-opts" role="group" aria-labelledby="slp-qt">';
    item.opts.forEach(function (o, i) {
      h += '<button class="sl-opt" type="button" aria-pressed="' + (state.pick[at] === i ? "true" : "false") + '" data-i="' + i + '"><span class="sl-dot" aria-hidden="true"></span><span>' + esc(o[0]) + '</span></button>';
    });
    stage.innerHTML = h + '</div>';
    Array.prototype.forEach.call(stage.querySelectorAll(".sl-opt"), function (btn) {
      btn.addEventListener("click", function () {
        state.pick[at] = +btn.getAttribute("data-i");
        state.idx++;
        render(); keepInView();
        if (state.idx === 12) track("scorecard_complete", { branch: state.branch, worst_1: lastResult.worst[0].name, worst_2: lastResult.worst[1].name });
      });
    });
  }

  function renderResult() {
    var r = result(state.branch, state.pick), chosen = null;
    lastResult = r;
    keepCode(codeOf());
    var h = '<p class="sl-kick">Your result</p>';
    h += '<div class="sl-hero"><p class="sl-k">' + esc(r.m.label) + '</p><p class="sl-big">' + esc(r.m.headline) + '</p><p>' + esc(r.m.detail) + '</p></div>';
    h += '<div class="sl-worsts">';
    r.worst.forEach(function (l, i) {
      h += '<div class="sl-w"><p class="sl-wr">' + (i === 0 ? "Worst leak" : "Second worst") + '</p><p class="sl-wn">' + esc(l.name) + '</p><p class="sl-wx">' + esc(l.why) + '</p></div>';
    });
    h += '</div><div class="sl-rows">';
    r.scored.forEach(function (l) {
      h += '<div class="sl-row"><span class="sl-rn">' + esc(l.name) + '</span><span class="sl-track" aria-hidden="true"><span class="sl-fill ' + (l.score >= 70 ? "sl-bg-bad" : "sl-bg-ok") + '" style="width:' + l.score + '%"></span></span><span class="sl-rv">' + l.score + '</span></div>';
    });
    h += '</div><div class="sl-cta"><h3>Send this to Vanessa.</h3>';
    h += '<p class="sl-cta-p">She reads every one herself and comes back with a time. Thirty minutes, your six answers against your own numbers. If one of these suits, tap it and it goes with your result.</p>';
    h += '<div class="sl-slots">';
    SLOTS.forEach(function (s) {
      var label = slotLabel(nextSlot(s.dow, s.hour), s.hour);
      h += '<button type="button" class="sl-slot" aria-pressed="false" data-label="' + esc(label) + '">' + esc(label) + '<small>30 minutes, on a call</small></button>';
    });
    h += '</div><a class="button sl-wa" id="slp-send" href="#" target="_blank" rel="noopener">Send my result on WhatsApp</a>';
    h += '<p class="sl-wa-note">Neither time works? Send it anyway and say when you are free.</p></div>';
    h += '<div class="sl-copy"><p class="sl-copyh">Or copy it and send it yourself</p><pre id="slp-msg"></pre><button type="button" class="sl-copybtn" id="slp-copy">Copy my result</button></div>';
    h += '<button class="sl-ghost" type="button" id="slp-again">Start again</button>';
    stage.innerHTML = h;

    var send = document.getElementById("slp-send"), pre = document.getElementById("slp-msg"), copy = document.getElementById("slp-copy");
    function refresh() {
      var sess = root.WEBINAR_SESSION || {};
      var text = summary(state.branch, state.pick, r, chosen, sess.ad, sess.lead_id);
      pre.textContent = text;
      send.href = whatsappLink(C.whatsappNumber || "", text);
    }
    refresh();
    var slotBtns = stage.querySelectorAll(".sl-slot");
    Array.prototype.forEach.call(slotBtns, function (sb) {
      sb.addEventListener("click", function () {
        var label = sb.getAttribute("data-label");
        chosen = chosen === label ? null : label;
        Array.prototype.forEach.call(slotBtns, function (x) { x.setAttribute("aria-pressed", x.getAttribute("data-label") === chosen ? "true" : "false"); });
        refresh();
      });
    });
    send.addEventListener("click", function () { track("scorecard_whatsapp_click", { branch: state.branch, worst_1: r.worst[0].name, slot: chosen || "none" }); });
    copy.addEventListener("click", function () {
      function done() { copy.textContent = "Copied"; setTimeout(function () { copy.textContent = "Copy my result"; }, 1800); }
      function selectFallback() {
        try { var rg = document.createRange(); rg.selectNodeContents(pre); var sel = root.getSelection(); sel.removeAllRanges(); sel.addRange(rg); } catch (e) {}
        copy.textContent = "Selected, press copy";
        setTimeout(function () { copy.textContent = "Copy my result"; }, 2600);
      }
      try { navigator.clipboard.writeText(pre.textContent).then(done, selectFallback); } catch (e) { selectFallback(); }
    });
    document.getElementById("slp-again").addEventListener("click", function () {
      state = { branch: null, pick: [], idx: 0 }; keepCode(""); render(); keepInView();
    });
  }

  back.addEventListener("click", function () {
    if (state.idx === 0) return;
    if (state.idx === 12) keepCode("");
    state.idx--;
    if (state.idx === 0) state.branch = null;
    render(); keepInView();
  });

  /* A kept result comes back on load, without moving the page (the person may be at the video). */
  var kept = null;
  try { kept = readCode(new URLSearchParams(location.search).get("slp")); } catch (e) {}
  if (kept) {
    state.branch = kept.branch; state.pick = kept.pick; state.idx = 12;
    /* a property result wins over a shop result the shop scorecard may have restored from this tab's storage */
    var shopRes = document.getElementById("sl-results"), shopQuiz = document.getElementById("sl-quiz"), intro = document.getElementById("sl-intro");
    if (shopRes) shopRes.hidden = true; if (shopQuiz) shopQuiz.hidden = true; if (intro) intro.hidden = false;
  }
  render();

})(typeof window !== "undefined" ? window : globalThis);
