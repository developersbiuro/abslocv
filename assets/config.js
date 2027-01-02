/* AbsloCV — single config file.
   Name, domain, AI worker and limits live ONLY here.
   AI stays OFF until workerUrl + turnstileSiteKey are filled in
   (see README.md "Switching AI on"). Never put an API key here. */
window.ABSLOCV_CONFIG = {
  siteName: "AbsloCV",
  domain: "cv.abslorank.top",
  siteUrl: "https://cv.abslorank.top",
  brandName: "ABSLORANK",
  brandUrl: "https://abslorank.top/",
  contactEmail: "info@abslorank.top",

  /* AI (Cloudflare Worker + Gemini). Empty = AI honestly shown as off. */
  workerUrl: "https://abslocv-ai.abslorank.workers.dev",          // e.g. "https://abslocv-ai.<account>.workers.dev"
  turnstileSiteKey: "0x4AAAAAAHK7dW2DSRND29Xv",   // public site key from Cloudflare Turnstile (not a secret)
  aiModelLabel: "Gemini Flash",
  aiDailyPerVisitor: 8,   // must match worker DAILY_AI_PER_VISITOR
  aiSiteDailyCap: 150,    // must match worker SITE_DAILY_AI_CAP
  aiMaxInputChars: 12000,

  /* AdSense: reserved spaces render NOTHING while this is false.
     Only turn on after AdSense approval with a real publisher ID. */
  adsEnabled: false,
  adsensePublisherId: "",

  storageKey: "abslocv-v2",
  version: "2.8.21"
};
