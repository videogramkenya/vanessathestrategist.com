/* Recorded webinar. Draft 3 Nov 2026 (ticket #046). Ticket #072, 28 Nov 2026: no sign-up form and no record of who
   watches or for how long (Alex's decision, Vanessa's Launch Pack v3). The video page is /webinar itself; the video starts
   muted with captions on. The page with the form is kept as git tag webinar-with-signup-form-2026-11-28. */
(function () {
  var C = window.WEBINAR_CONFIG || {};
  var KEY = "webinar_session", SENT = "webinar_sent";
  var page = document.body.getAttribute("data-page");

  function store(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function fetchStore(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } }
  function drop(k) { try { sessionStorage.removeItem(k); } catch (e) {} }
  /* A signed link carries the lead number and signature in the address after # (never sent to a server). */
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
          track("commerceos_apply_details_saved");
          return true;
        });
      },
      /* Saved onto whatever lead the sign-up returned, as since #046. An email that already has a lead gets that lead,
         so its card fields are written again: a known gap, moved to its own ticket. */
      send: function (answers) { return send({ type: "application", lead_id: asess.lead_id, sig: asess.sig, answers: answers }, 15000); }
    };
    var who = document.getElementById("apply-who");
    if (who && !window.WEBINAR_APPLY.canSend) {
      who.hidden = false;
      Array.prototype.forEach.call(who.querySelectorAll("input"), function (i) { i.required = true; });
    }
  }

  /* ---------- video page (/webinar and the old /webinar/watch) ----------
     No gate and no reporting: nothing about the visit is sent anywhere (ticket #072). The video starts muted, with
     captions on (the browser allows a muted video to start by itself); "Tap for sound" turns the sound on. If the
     browser still refuses to start it (for example a phone in low-power mode), the normal play button is there. */
  if (page === "watch") {
    var box = document.getElementById("player");
    var sound = document.getElementById("sl-sound");

    /* For the Six Leaks scorecard under the video (ticket #065): the ad ID goes into its WhatsApp message. There is
       no sign-up any more, so the message always says "Webinar lead: none" (the bot reads the same 17 lines). */
    window.WEBINAR_SESSION = { ad: adId || "", lead_id: "" };

    if (C.html5Url) {
      var v = document.createElement("video");
      v.controls = true; v.muted = true; v.autoplay = true;
      v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("autoplay", "");
      v.preload = "auto"; if (C.posterUrl) v.poster = C.posterUrl; v.src = C.html5Url;
      if (C.captionsUrl) {
        var tr = document.createElement("track");
        tr.kind = "captions"; tr.label = "English"; tr.srclang = "en"; tr.src = C.captionsUrl; tr.default = true;
        v.appendChild(tr);
      }
      box.insertBefore(v, sound);
      var showCaptions = function () {
        if (v.textTracks && v.textTracks[0] && v.textTracks[0].mode !== "showing" && !v.dataset.captionsSet) {
          v.textTracks[0].mode = "showing"; v.dataset.captionsSet = "1";
        }
      };
      v.addEventListener("loadedmetadata", showCaptions);
      var hideSound = function () { if (sound) sound.hidden = true; };
      v.addEventListener("volumechange", function () { if (!v.muted) hideSound(); });
      v.addEventListener("playing", function () { if (sound && v.muted) sound.hidden = false; });
      if (sound) sound.addEventListener("click", function () {
        v.muted = false; v.removeAttribute("muted"); hideSound();
        if (v.paused) { var p2 = v.play(); if (p2 && p2.catch) p2.catch(function () {}); }
        track("webinar_sound_on");
      });
      var p = v.play();
      if (p && p.catch) p.catch(function () { hideSound(); });
    } else {
      var f = document.createElement("iframe");
      f.src = "https://iframe.mediadelivery.net/embed/" + encodeURIComponent(C.bunny.libraryId) + "/" + encodeURIComponent(C.bunny.videoId) + "?autoplay=true&muted=true&preload=true";
      f.allow = "accelerometer;gyroscope;autoplay;encrypted-media;picture-in-picture;fullscreen";
      f.setAttribute("allowfullscreen", "");
      f.title = "Why More Leads Aren’t Turning Into More Sales";
      box.insertBefore(f, sound);
    }
  }
})();
