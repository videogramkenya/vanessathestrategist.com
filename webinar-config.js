/* Webinar settings. Nothing secret belongs here: the web address of the sign-up receiver is public by
   nature, and the video ids are public in the page anyway. */
(function () {
  /* Her real site writes to the live receiver. Any other address (a Vercel preview, a server on the
     laptop) writes to the DEMO receiver, so a test can never make a lead in her real pipeline.
     Ticket #065, 26 Nov 2026. */
  var LIVE_HOSTS = ["www.vanessathestrategist.com", "vanessathestrategist.com"];
  var live = LIVE_HOSTS.indexOf(location.hostname) !== -1;
  window.WEBINAR_CONFIG = {
    webhookUrl: live
      ? "https://n8n.loopsera.com/webhook/webinar-signup"       /* the real receiver, live 13 Nov 2026 */
      : "https://n8n.loopsera.com/webhook/demo-webinar-signup", /* DEMO receiver, ticket #046 */
    bunny: { libraryId: "REPLACE_AT_GO_LIVE", videoId: "REPLACE_AT_GO_LIVE" },
    html5Url: "/webinar-media/why-more-leads-arent-turning-into-more-sales.mp4", /* the recording, hosted on her own site (Alex, 4 Nov 2026) */
    posterUrl: "/webinar-media/why-more-leads-poster.jpg",
    /* Captions, on from the start (ticket #072). Made on the laptop from the recording with Whisper, then read through;
       Vanessa has not checked them. */
    captionsUrl: "/webinar-media/why-more-leads-captions.vtt",
    /* The ONE place the WhatsApp number is set for the webinar pages: the scorecard result, the application's
       fallback and the thank-you page all read it. Confirmed 26 Nov 2026: it is in Vanessa's own scorecard draft
       and is her WhatsApp on her live homepage (decision 2026-11-26_webinar_becomes_six_leaks_funnel.md).
       The go-live check (videogram project, website/webinar-065/check_go_live.py) also refuses any webinar page
       that writes a wa.me number of its own. */
    whatsappNumber: "254111502712",
    whatsappConfirmed: true
  };
})();
