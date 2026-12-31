# AbsloCV v2.5 — Worldwide Professional CV / Resume Builder

Live domain: https://cv.abslorank.top/ · Repo: developersbiuro/abslocv (GitHub Pages)
Sister site of AbsloPix, AbsloVid and AbsloCheck, by ABSLORANK.

Everything is free: 16 templates, live preview, CV checker, cover letter,
PDF/DOCX/TXT download. No sign-up, no watermark, no pay-to-download.
CV data stays in the user's browser (localStorage) — there is no server database.
Optional AI help (Gemini via a Cloudflare Worker) only improves wording,
never invents facts. AI is configured and live (workerUrl + Turnstile site key
in assets/config.js); it shows an honest off-state only if config is emptied.

## Worldwide features (v2.5)

Country-aware builder (searchable target job market, separate from nationality/
residence/education country; guidance profiles for US/Canada/UK/Europe/Australia/
NZ/Gulf/Pakistan/India/General), country-wise education presets in
`assets/education-data.js` (US/UK/Pakistan/India/Europe/General + custom, original
names preserved, no equivalency conversion), expanded work-experience fields +
achievement assistant, template categories (ATS/Corporate/Industry/Regional),
ATS readability additions, local Job Description Matcher (builder + checker),
interface languages EN/Urdu/Arabic/Spanish/French/German with RTL (chrome labels;
CV content unchanged), master-profile tailored copies, version comparison,
skill suggestions, summary builder, private-by-default references, career
dashboard (completion checklist, versions, local download count), and 9 genuine
country guide pages under `/guides/` (38 sitemap URLs). Storage remains
localStorage (IndexedDB not adopted — would risk existing data; backup export
is the migration path, and the UI warns local data can be lost).

## Design system (v2.5)

One authoritative token system in assets/app.css: corporate blue #3156C9 +
teal #0E8A83 on #F3F6FC (light, default on first visit) and a medium-dark
slate-blue theme (#172337, cards #22324A), manual choice remembered, no theme flash. Inter is embedded
locally (base64 woff2, OFL). Legacy navy/ivory/copper and white/black/green
override blocks were removed in the v2.4 refactor (app.css 142KB -> 115KB
including the embedded font). CV document templates keep their own colours;
the site theme never recolours the white CV paper or the printed PDF.

## What is in this folder

Deploy these to GitHub Pages (repo root): all generated page folders
(`index.html`, `templates/`, `builder/`, `cover-letter/`, `cv-checker/`,
`cv-examples/`, `how-to-write-a-cv/`, `blog/`, `faq/`, `about/`, `contact/`,
`privacy/`, `terms/`, `disclaimer/`), `404.html`, `assets/`, `CNAME`,
`sitemap.xml`, `robots.txt`, `manifest.webmanifest`, `sw.js`, `favicon.svg`,
`og-image.svg`.

Do NOT deploy: `src/` (build source), `tests/` (test harness), `worker.js`
(it goes to Cloudflare, not GitHub Pages — keep it in the repo root only if
you want it versioned; it contains no secrets), `worker-README-section.md`,
this README (optional), `TEST-REPORT.md` (optional).

## Rebuilding pages

Pages are generated from `src/build.py` + `src/content.py`:

    python3 src/build.py

This regenerates every HTML page, sitemap, robots, manifest and service
worker. Service worker cache version is `VERSION` in `src/build.py`
(currently 2.0.0) — bump it on every deploy so returning visitors get
fresh files. Asset URLs carry `?v=<VERSION>` for the same reason.

Name, domain, AI worker URL, Turnstile site key and limits live in ONE
file: `assets/config.js`. Never put an API key or secret in it.

## Deploying to GitHub Pages

1. Push the deploy files above to `developersbiuro/abslocv` branch `main`.
2. GitHub repo → Settings → Pages: Deploy from a branch, `main`, `/ (root)`,
   custom domain `cv.abslorank.top`, Enforce HTTPS on.
3. DNS (already set for v1): Spaceship CNAME `cv` → `developersbiuro.github.io`.
4. After deploy, hard-refresh once (service worker cache), verify homepage,
   /builder/, /templates/, sitemap.xml and robots.txt live.
5. Search Console: resubmit `https://cv.abslorank.top/sitemap.xml` once
   (routes changed from 1 to 28 URLs). Submitted is not indexed.

## AI quota maths (free tier, fail-closed)

- Model: `gemini-3.8-flash` (stable, free tier; verified on official
  ai.google.dev docs 31 Dec 2026). Free rate limits are per-project
  RPM/TPM/RPD shown in AI Studio — not guaranteed numbers, so caps are
  conservative.
- 1 AI request = 1 Gemini call. Per visitor: 8/day. Site-wide: 150/day.
- At the cap, AI pauses with a clear message; the rest of the site works.
  Nobody is charged and no result is invented.
- Privacy: only scrubbed job text is sent (job title, duties, skills,
  education subject, pasted job description). Name, photo, phone, email,
  address, DOB, CNIC/passport, father's name, marital status, links and
  references are never sent; employer/school names become placeholders.
  Google's free tier may use submitted content to improve its products and
  human reviewers may read it — users see this in a consent notice first,
  must confirm 18+, and AI is blocked for EEA/UK/Switzerland visitors.

## AbsloCV AI setup (Gemini + Turnstile) — one-time steps for the owner

AbsloCV works fully without AI. The AI buttons stay **off** until you finish
every step below and put the two public values (Worker URL + Turnstile site
key) into `assets/config.js`. Nothing here needs a paid plan or a card:
Cloudflare Workers free plan, Cloudflare Turnstile (free), a Cloudflare KV
namespace (free tier), and a Google Gemini API key on the free tier.

You will handle two **secret** values along the way (the Gemini API key and
the Turnstile secret key). Paste each secret only into the Cloudflare
"Secret" fields in Step 6. Never put a secret in `worker.js`,
`assets/config.js`, GitHub, a screenshot, or a chat message.

### Step 1 — Create the Gemini API key (Google AI Studio)

1. Open <https://aistudio.google.com/apikey> and sign in with your Google
   account (`abslorank@gmail.com`).
2. Click **Create API key** (if asked, choose/create a Google Cloud project —
   the default option is fine).
3. Copy the key and keep it somewhere private for Step 6. You may not be
   able to see the full key again later; if you lose it, just create a new
   one and delete the old one.
4. Do **not** enable billing. The free tier is what this setup is designed
   for.

### Step 2 — Create the Turnstile widget (Cloudflare)

Turnstile is Cloudflare's "I am human" check. It stops bots from burning
your free AI quota.

1. Open the Cloudflare dashboard (<https://dash.cloudflare.com>) and sign in
   with the same account you use for AbsloCheck's Worker.
2. In the left menu, open **Turnstile**.
3. Click **Add widget**.
4. Widget name: `AbsloCV` (any name you like).
5. Hostname: add `cv.abslorank.top`. (Optional, only if you test the site
   on your own computer: also add `localhost`.)
6. Widget mode: **Managed** is fine. Click **Create**.
7. Cloudflare shows two values:
   - **Site Key** — public, this goes into `assets/config.js` in Step 8.
   - **Secret Key** — private, this goes into the Worker secret in Step 6.
   Keep both handy; do not mix them up.

### Step 3 — Create the Worker and paste `worker.js`

1. In the Cloudflare dashboard, open **Workers & Pages**.
2. Click **Create** → **Create Worker**.
3. Name it `abslocv-ai` (the name becomes part of the Worker URL, e.g.
   `https://abslocv-ai.<your-account>.workers.dev`).
4. Click **Deploy** once with the starter code, so the Worker exists.
5. Click **Edit code**. Select all the starter code, delete it, and paste
   the full contents of `worker.js` from this project.
6. Click **Deploy** again. (The Worker will not answer AI requests yet —
   the binding, variables and secrets come next. That is expected and safe:
   it fails closed.)

### Step 4 — Create the KV namespace and bind it as `RATE_KV`

KV is Cloudflare's small key-value storage. The Worker uses it only for
daily counters (how many AI requests today). It never stores CV text or raw
IP addresses — visitor counters are stored under a scrambled hash.

1. In the Cloudflare dashboard, open **Storage & Databases** → **KV**
   (on some accounts: **Workers & Pages** → **KV**).
2. Click **Create a namespace**, name it `abslocv-rate`, and create it.
3. Go back to **Workers & Pages** → `abslocv-ai` → **Settings** →
   **Bindings**.
4. Click **Add** → **KV namespace**.
5. Variable name: exactly `RATE_KV` (all caps, with the underscore).
6. KV namespace: choose `abslocv-rate`. Save/deploy when asked.

### Step 5 — Add the variables (plain-text settings)

Still in the Worker: **Settings** → **Variables and Secrets** →
**Add variable** (type: plain text / variable, not secret). Add these four:

| Variable name          | Value                   |
| ---------------------- | ----------------------- |
| `GEMINI_MODEL`         | `gemini-3.8-flash`      |
| `ALLOWED_ORIGIN`       | `https://cv.abslorank.top` |
| `DAILY_AI_PER_VISITOR` | `8`                     |
| `SITE_DAILY_AI_CAP`    | `150`                   |

What they mean:

- `GEMINI_MODEL` — which Gemini model answers.
- `ALLOWED_ORIGIN` — the only website allowed to call this Worker
  (plus `localhost` for your own testing). Other websites get refused.
- `DAILY_AI_PER_VISITOR` — each visitor can use AI **8 times per day**.
- `SITE_DAILY_AI_CAP` — the whole site can use AI **150 times per day**,
  so the free quota can never be drained by one busy day or a bot.
  When a limit is reached, AI pauses until the next day (UTC) with a clear
  message; the rest of AbsloCV stays unlimited and free.

### Step 6 — Add the two secrets

Still in **Settings** → **Variables and Secrets**, click **Add** and choose
the **Secret** (encrypted) type for each of these:

| Secret name        | Value to paste                                  |
| ------------------ | ----------------------------------------------- |
| `GEMINI_API_KEY`   | The Gemini API key from Step 1                  |
| `TURNSTILE_SECRET` | The Turnstile **Secret Key** from Step 2        |

Double-check you did not swap them, and that you pasted the Turnstile
*secret* key here (not the site key). Save/deploy when asked.

### Step 7 — Deploy and test `/health`

1. If Cloudflare asks, click **Deploy** so the binding, variables and
   secrets go live.
2. Open your Worker URL in the browser with `/health` at the end, for
   example: `https://abslocv-ai.<your-account>.workers.dev/health`
3. You should see something like:

   ```json
   {"ok":true,"aiConfigured":true,"turnstileConfigured":true,"model":"gemini-3.8-flash"}
   ```

   - `aiConfigured: false` → the `GEMINI_API_KEY` secret is missing or
     misspelled (Step 6).
   - `turnstileConfigured: false` → the `TURNSTILE_SECRET` secret is
     missing or misspelled (Step 6).
   - Page does not load at all → check the Worker name/URL in
     **Workers & Pages** → `abslocv-ai`.

### Step 8 — Switch AI on in the website

1. Open `assets/config.js` in the AbsloCV project.
2. Paste your **Worker URL** (the `https://abslocv-ai...workers.dev`
   address, without `/health`) into the `workerUrl` setting.
3. Paste the Turnstile **Site Key** (the public one from Step 2 — never the
   secret key) into the `turnstileSiteKey` setting.
4. Deploy the website as usual, open <https://cv.abslorank.top>, and try one
   AI button. The first click shows the Turnstile check, then the AI result.

Until Step 8 is done, the AI buttons stay off and the rest of the site is
unaffected. If you ever want AI off again, clear those two values in
`assets/config.js` and redeploy — no Worker change needed.

### Privacy and limits — please read once

- **Free-tier privacy warning:** on Google's free tier, text sent to Gemini
  may be used by Google to improve its products, and human reviewers may
  read it. That is why AbsloCV scrubs personal data before sending:
  employer and school names are replaced with placeholders like
  `[Employer 1]`, and names, phone numbers, emails and addresses are not
  sent. The AI is also instructed never to invent employers, dates, skills
  or achievements — if a detail is missing it asks a question instead.
  Users are told this and must agree before AI runs.
- **Country block:** Google's free-tier terms do not allow AI for users in
  the EEA, UK or Switzerland, so the Worker refuses AI requests from those
  countries with a clear message. The rest of AbsloCV works there normally.
  Pakistan and most other countries are unaffected.
- **Daily quotas:** 8 AI uses per visitor per day, 150 for the whole site
  per day. Counters reset at midnight UTC. Cloudflare KV counters can
  overshoot by a tiny amount if many people click at the exact same second;
  that is harmless at this scale.
- **Cost:** everything above is on free tiers with no card attached. If the
  free Gemini quota for the day runs out, AI simply pauses with a "try
  again later" message — it never charges you and never invents a result.
