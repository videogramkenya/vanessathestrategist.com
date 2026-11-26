/* Recorded webinar: sign-up form and watch progress. Draft 3 Nov 2026 (ticket #046). */
(function () {
  var C = window.WEBINAR_CONFIG || {};
  var KEY = "webinar_session", SENT = "webinar_sent";
  var page = document.body.getAttribute("data-page");

  function store(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function fetchStore(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } }
  function drop(k) { try { sessionStorage.removeItem(k); } catch (e) {} }
  /* When the browser refuses to save the sign-up, the lead number and signature travel in the
     address after # instead (never sent to a server). "ok=1" means signed up, nothing to report. */
  function toHash(ref) {
    return ref.lead_id && ref.sig ? "l=" + encodeURIComponent(ref.lead_id) + "&s=" + encodeURIComponent(ref.sig) : "ok=1";
  }
  function fromHash() {
    var o = {};
    try {
      (location.hash || "").replace(/^#/, "").split("&").forEach(function (p) {
        var i = p.indexOf("=");
        if (i > 0) o[decodeURIComponent(p.slice(0, i))] = decodeURIComponent(p.slice(i + 1));
      });
    } catch (e) { return null; }
    if (/^\d{1,15}$/.test(o.l || "") && /^[0-9a-f]{64}$/.test(o.s || "")) return { lead_id: o.l, sig: o.s };
    if (o.ok === "1") return { lead_id: null, sig: null };
    return null;
  }
  function send(payload, timeoutMs) {
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, timeoutMs || 15000) : null;
    return fetch(C.webhookUrl, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload), keepalive: true, signal: ctl ? ctl.signal : undefined
    }).then(function (r) {
      if (timer) clearTimeout(timer);
      return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; });
    });
  }
  function track(name, params) { try { if (window.analyticsEnabled) gtag("event", name, params || {}); } catch (e) {} }

  /* Ad ID (ticket #065, 26 Nov 2026). Each Meta ad links to /webinar?ad=<its id>. The id is kept for this
     visit (session storage) AND carried in the address to the watch page, so it survives the sign-up even
     when the browser refuses storage. The scorecard puts it into the WhatsApp message; "no ad" when absent.
     Only letters, digits, dot, dash and underscore are kept (at most 64), so nothing odd reaches the message. */
  var AD = "webinar_ad";
  function cleanAd(v) {
    var raw = String(v || "");
    if (/[{}]/.test(raw)) return ""; /* a placeholder such as {{ad.id}} that the ad never filled in: no ad */
    return raw.replace(/[^A-Za-z0-9._-]/g, "").slice(0, 64);
  }
  function adFromAddress() {
    try { return cleanAd(new URLSearchParams(location.search).get("ad")); } catch (e) { return ""; }
  }
  var adId = adFromAddress();
  if (adId) store(AD, adId); else adId = cleanAd(fetchStore(AD));
  function adQuery() { return adId ? "?ad=" + encodeURIComponent(adId) : ""; }

  /* ---------- sign-up page ---------- */
  if (page === "signup") {
    var form = document.getElementById("signup-form");
    var msg = document.getElementById("form-msg");
    var btn = document.getElementById("signup-btn");
    var loaded = Date.now();
    track("webinar_signup_view");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      msg.textContent = "";
      if (!form.checkValidity()) { form.reportValidity(); return; }
      btn.disabled = true;
      var d = new FormData(form);
      send({
        type: "signup",
        first_name: d.get("first_name"), last_name: d.get("last_name"), email: d.get("email"),
        hpx: d.get("hpx"),   /* the spam trap, renamed 13 Nov 2026: autofill filled the old company_website */
        elapsed_ms: Date.now() - loaded
      }).then(function (res) {
        if (res.status === 200 && res.body && res.body.ok) {
          var ref = { lead_id: res.body.lead_id || null, sig: res.body.sig || null };
          var saved = store(KEY, ref);
          drop(SENT); /* a new sign-up starts a fresh record of progress sent, so it reaches this lead */
          drop("sixleaks_answers"); /* and without anyone's kept scorecard result (the watch address carries no ?sl=) */
          track("webinar_signup");
          location.assign("/webinar/watch" + adQuery() + (saved ? "" : "#" + toHash(ref)));
        } else {
          btn.disabled = false;
          msg.textContent = "Something went wrong on our side. Please try again in a moment.";
        }
      }).catch(function () {
        btn.disabled = false;
        msg.textContent = "We could not reach the sign-up. Check your connection and try again.";
      });
    });
  }

  /* ---------- application page (/webinar/apply, ticket #065) ----------
     The CommerceOS application moved here from under the video, unchanged. It still saves to the person's
     own lead when this browser holds their sign-up; otherwise the page falls back to WhatsApp, as before.
     No sign-up is required to open it: the bot sends this address to people who qualify. */
  if (page === "apply") {
    /* Where the lead reference comes from (ticket #065, send-back 5):
       1. the address, after #: /webinar/apply#l=<lead id>&s=<signature>. This is the link the bot sends in WhatsApp
          (#066); it works in any browser, because nothing depends on this tab having signed up;
       2. this tab's own sign-up (session storage), as before;
       3. neither: the page asks for first name, last name and email and makes the reference itself through the
          existing sign-up call (same receiver, same checks, same lead if the email already has one), then saves the
          application onto it. No receiver change is needed. WhatsApp stays only as the fallback when a save fails. */
    var asess = fromHash() || fetchStore(KEY);
    if (asess && asess.lead_id && asess.sig) store(KEY, asess);
    var aloaded = Date.now();
    window.WEBINAR_APPLY = {
      canSend: !!(asess && asess.lead_id && asess.sig),
      signup: function (first, last, email) {
        /* 30 s: a new lead takes up to about 15 s (measured 14.8 s on DEMO, 26 Nov 2026) */
        return send({ type: "signup", first_name: first, last_name: last, email: email, hpx: "", elapsed_ms: Date.now() - aloaded }, 30000).then(function (res) {
          if (!(res.status === 200 && res.body && res.body.ok && res.body.lead_id && res.body.sig)) throw new Error("not signed up");
          asess = { lead_id: String(res.body.lead_id), sig: res.body.sig };
          store(KEY, asess); drop(SENT);
          window.WEBINAR_APPLY.canSend = true;
          /* Ticket #065: that email already had a lead, and this person came with no signed link, so the application
             is saved as a note only; the card fields of a lead this page did not make are left alone. */
          window.WEBINAR_APPLY.noteOnly = res.body.existing === true;
          track("commerceos_apply_details_saved");
          return true;
        });
      },
      noteOnly: false,
      send: function (answers) {
        var body = { type: "application", lead_id: asess.lead_id, sig: asess.sig, answers: answers };
        if (window.WEBINAR_APPLY.noteOnly) body.note_only = true;
        return send(body, 15000);
      }
    };
    var who = document.getElementById("apply-who");
    if (who && !window.WEBINAR_APPLY.canSend) {
      who.hidden = false;
      Array.prototype.forEach.call(who.querySelectorAll("input"), function (i) { i.required = true; });
    }
  }

  /* ---------- watch page ---------- */
  if (page === "watch") {
    var sess = fromHash() || fetchStore(KEY);
    if (!sess) { location.replace("/webinar" + adQuery()); return; }
    var box = document.getElementById("player");
    var next = document.getElementById("next");
    var sent = fetchStore(SENT) || {};
    var watched = 0, last = null, duration = 0, tries = {}, inflight = {};

    function report(ev) {
      if (!sess.lead_id || !sess.sig) { sent[ev] = true; return; }
      if (sent[ev] || inflight[ev]) return;
      tries[ev] = (tries[ev] || 0) + 1;
      if (tries[ev] > 3) return;
      inflight[ev] = true;
      send({ type: "progress", lead_id: sess.lead_id, sig: sess.sig, event: ev }, 10000).then(function (res) {
        inflight[ev] = false;
        if (res.status === 200) { sent[ev] = true; store(SENT, sent); }
      }).catch(function () { inflight[ev] = false; });
      track("webinar_" + ev);
    }
    function showNext() { if (next) next.classList.add("ready"); }
    function onPlay() { report("started"); }
    var position = 0, lastSentWatched = 0, watchSends = 0;
    function onTime(t, dur) {
      if (dur > 0) duration = dur;
      position = t;
      if (last !== null) { var d = t - last; if (d > 0 && d <= 2) watched += d; }
      last = t;
      if (!duration) return;
      if (watched >= 0.45 * duration) report("halfway");
      if (watched >= 0.9 * duration) { report("finished"); showNext(); }
    }
    function onEnded() {
      if (duration && watched >= 0.8 * duration) report("finished");
      showNext();
      reportWatch("ended");
    }
    /* Watch time (13 Nov 2026): the seconds really watched in this visit and where they stopped, sent when the
       person leaves the page, the tab goes to the background, or the video ends. Only sent when there is at
       least 2 s of new watching, at most 12 times a visit. Each send becomes a note on their lead. */
    function reportWatch(why) {
      if (!sess.lead_id || !sess.sig) return;
      if (watched - lastSentWatched < 2 || watchSends >= 12) return;
      watchSends++; lastSentWatched = watched;
      var secs = Math.round(watched);
      send({ type: "progress", lead_id: sess.lead_id, sig: sess.sig, event: "watched", seconds: secs, position: Math.round(position), duration: Math.round(duration) }, 10000).catch(function () {});
      track("webinar_watch_time", { seconds: secs, reason: why });
    }
    if (document.addEventListener) document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") reportWatch("hidden"); });
    if (window.addEventListener) window.addEventListener("pagehide", function () { reportWatch("pagehide"); });

    /* For the Six Leaks scorecard under the video (ticket #065): the ad ID and the lead number go into
       its WhatsApp message. The signature never does. */
    window.WEBINAR_SESSION = { ad: adId || "", lead_id: sess.lead_id || "" };

    if (C.html5Url) {
      var v = document.createElement("video");
      v.controls = true; v.setAttribute("playsinline", ""); v.preload = "metadata"; if (C.posterUrl) v.poster = C.posterUrl; v.src = C.html5Url;
      box.appendChild(v);
      v.addEventListener("play", onPlay);
      v.addEventListener("timeupdate", function () { onTime(v.currentTime, v.duration); });
      v.addEventListener("seeking", function () { last = null; });
      v.addEventListener("ended", onEnded);
    } else {
      var f = document.createElement("iframe");
      f.src = "https://iframe.mediadelivery.net/embed/" + encodeURIComponent(C.bunny.libraryId) + "/" + encodeURIComponent(C.bunny.videoId) + "?preload=true";
      f.allow = "accelerometer;gyroscope;autoplay;encrypted-media;picture-in-picture;fullscreen";
      f.setAttribute("allowfullscreen", "");
      f.title = "Why More Leads Aren’t Turning Into More Sales";
      box.appendChild(f);
      var s = document.createElement("script");
      s.src = "https://assets.mediadelivery.net/playerjs/player-0.1.0.min.js";
      s.onload = function () {
        var p = new playerjs.Player(f);
        p.on("ready", function () {
          p.on("play", onPlay);
          p.on("timeupdate", function (d) { onTime(d.seconds, d.duration); });
          p.on("seeked", function () { last = null; });
          p.on("ended", onEnded);
        });
      };
      document.head.appendChild(s);
    }
  }
})();
