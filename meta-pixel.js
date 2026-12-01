/* Meta Pixel for Vanessa's ad account (pixel 1494300569293143, sent by Vanessa via Meta on 1 Dec 2026).
   Loaded on every page. Same rule as Google Analytics on this site: on for real visitors, off on a laptop copy
   (localhost), unless the address carries ?pixeltest=1 for checking. Events from the page's own tracking calls are
   passed on through window.metaEvent (see the map below); nothing else is sent. */
(function (w, d) {
  var PIXEL_ID = "1494300569293143";
  var local = w.location.hostname === "localhost" || w.location.hostname === "127.0.0.1";
  var test = /[?&]pixeltest=1\b/.test(w.location.search);
  if (local && !test) { w.metaEvent = function () {}; return; }

  !function (f, b, e, v, n, t, s) {
    if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
    if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = []; t = b.createElement(e); t.async = !0;
    t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
  }(w, d, "script", "https://connect.facebook.net/en_US/fbevents.js");
  w.fbq("init", PIXEL_ID);
  w.fbq("track", "PageView");

  // The site's own event names (also sent to Google Analytics) and what Meta gets for each.
  var MAP = {
    webinar_page_view: ["track", "ViewContent", { content_name: "Webinar" }],
    scorecard_start: ["trackCustom", "ScorecardStart"],
    scorecard_complete: ["trackCustom", "ScorecardComplete"],
    scorecard_whatsapp_click: ["track", "Lead", { content_name: "Six Leaks scorecard" }],
    commerceos_application_submit: ["track", "SubmitApplication", { content_name: "CommerceOS application" }]
  };
  var sentLead = false;
  w.metaEvent = function (name) {
    try {
      var m = MAP[name]; if (!m) return;
      if (name === "scorecard_whatsapp_click") { if (sentLead) return; sentLead = true; }
      if (m[2]) w.fbq(m[0], m[1], m[2]); else w.fbq(m[0], m[1]);
      // Alex, 1 Dec 2026: a custom event for the same tap, so a Sales campaign can use it through a custom conversion.
      if (name === "scorecard_whatsapp_click") w.fbq("trackCustom", "ScorecardSentToWhatsApp");
    } catch (e) {}
  };
}(window, document));
