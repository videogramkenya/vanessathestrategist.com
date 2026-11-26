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
    /* The ONE place the WhatsApp number is set: the scorecard result and the application's fallback
       both read it. NOT CONFIRMED: 254111502712 came from Vanessa's scorecard draft and is not in our
       records. The go-live check (videogram project, website/webinar-065/check_go_live.py) refuses
       while whatsappConfirmed is false. Set it to true only with Vanessa's written confirmation. */
    whatsappNumber: "254111502712",
    whatsappConfirmed: false
  };
})();
