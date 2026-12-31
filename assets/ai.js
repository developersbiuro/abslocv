/* AbsloCV AI client.
   Privacy first: only scrubbed job text is sent (see cv-core buildAiPayload).
   Name, photo, phone, email, address, CNIC, links etc. never leave the browser.
   AI is OFF until workerUrl + turnstileSiteKey are set in assets/config.js. */
(function () {
  "use strict";
  const CFG = window.ABSLOCV_CONFIG || {};
  const CONSENT_KEY = "abslocv-ai-consent-v1";
  let turnstileWidgetId = null;
  let turnstileToken = "";
  let turnstileReady = null;

  function configured() {
    return Boolean(CFG.workerUrl && CFG.turnstileSiteKey);
  }
  function hasConsent() {
    try { return localStorage.getItem(CONSENT_KEY) === "yes"; } catch (e) { return false; }
  }
  function ensureConsent() {
    if (hasConsent()) return Promise.resolve(true);
    return new Promise(resolve => {
      const dlg = document.createElement("dialog");
      dlg.className = "modal";
      dlg.innerHTML = `<div class="modal-body">
        <h2>Before you use AI help — please read</h2>
        <p>AI help is optional. The CV maker works fully without it.</p>
        <p><strong>What is sent:</strong> only your job title, duties, skills,
        education subject and any job description you paste. Employer and school
        names are replaced with placeholders like [Employer 1] before sending,
        and restored on your device afterwards. Your own name, address, date of
        birth, father's name, passport number, emails, phone numbers and links
        found inside the text are removed automatically.</p>
        <p><strong>Please know:</strong> automatic removal is strong but not
        perfect. If you typed personal details in an unusual way, a fragment
        could slip through — so do not type secrets into duties, summary or a
        job description, and check the text before using AI help.</p>
        <p><strong>What is never sent:</strong> your name, photo, phone, email,
        address, date of birth, CNIC/passport, father's name, marital status,
        profile links or reference contacts.</p>
        <p><strong>Google's free tier:</strong> the AI runs on Google's Gemini
        free tier. Google may use submitted content to improve its products,
        and human reviewers may read it. That is why personal details are
        stripped out first. AI help is only for users aged 18 or older, and is
        switched off for visitors in the EEA, UK and Switzerland because
        Google's free-tier terms do not allow it there.</p>
        <p>The AI only improves wording. It will not invent jobs, dates,
        degrees, skills or numbers — if something is missing, it asks you.
        Always check suggestions before accepting them.</p>
        <p><strong>AI template design:</strong> if you use “AI se template
        banao”, only your dropdown choices (industry, style, colour, layout,
        photo, level) are sent — no CV text or personal details. The AI returns design
        colours/layout only; it never writes your CV content.</p>
        <label class="check"><input type="checkbox" id="aiAgeCheck">
          <span>I am 18 or older and I understand what is sent.</span></label>
        <div class="modal-actions">
          <button type="button" class="btn" id="aiConsentNo">Not now</button>
          <button type="button" class="btn primary" id="aiConsentYes" disabled>Agree and continue</button>
        </div></div>`;
      document.body.appendChild(dlg);
      const check = dlg.querySelector("#aiAgeCheck");
      const yes = dlg.querySelector("#aiConsentYes");
      check.addEventListener("change", () => { yes.disabled = !check.checked; });
      dlg.querySelector("#aiConsentNo").addEventListener("click", () => { dlg.close(); dlg.remove(); resolve(false); });
      yes.addEventListener("click", () => {
        try { localStorage.setItem(CONSENT_KEY, "yes"); } catch (e) {}
        dlg.close(); dlg.remove(); resolve(true);
      });
      dlg.addEventListener("cancel", () => { dlg.remove(); resolve(false); });
      if (typeof dlg.showModal === "function") dlg.showModal();
      else { dlg.setAttribute("open", ""); }
    });
  }

  function loadTurnstile(container) {
    if (!configured()) return Promise.resolve(false);
    if (turnstileReady) return turnstileReady;
    turnstileReady = new Promise(resolve => {
      const render = () => {
        if (!window.turnstile || !container) return resolve(false);
        try {
          turnstileWidgetId = window.turnstile.render(container, {
            sitekey: CFG.turnstileSiteKey,
            theme: document.documentElement.dataset.theme === "dark" ? "dark" : "light",
            callback: token => { turnstileToken = token; },
            "expired-callback": () => { turnstileToken = ""; },
            "error-callback": () => { turnstileToken = ""; }
          });
          resolve(true);
        } catch (e) { resolve(false); }
      };
      if (window.turnstile) return render();
      const script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true; script.defer = true;
      script.onload = render;
      script.onerror = () => resolve(false);
      document.head.appendChild(script);
    });
    return turnstileReady;
  }
  function freshToken() {
    /* Tokens are single-use: after every request the widget is reset so the
       next request needs a brand-new token. */
    const t = turnstileToken;
    turnstileToken = "";
    if (window.turnstile && turnstileWidgetId !== null) {
      try { window.turnstile.reset(turnstileWidgetId); } catch (e) {}
    }
    return t;
  }

  async function request(task, state, extra) {
    if (!configured())
      throw new Error("AI help is not switched on yet. Everything else on AbsloCV works without it.");
    const ok = await ensureConsent();
    if (!ok) throw new Error("AI help cancelled. Your CV is unchanged.");
    const { payload, placeholderMap } = window.AbsloCV.buildAiPayload(task, state, extra || {});
    const totalChars = JSON.stringify(payload).length;
    if (totalChars > (CFG.aiMaxInputChars || 12000) + 2000)
      throw new Error("That text is too long for one AI request. Shorten it and try again.");

    /* Test hook (used by the local test suite with a mock worker). */
    if (typeof window.__ABSLOCV_AI_MOCK__ === "function") {
      const mock = await window.__ABSLOCV_AI_MOCK__(task, payload);
      return { result: mock.result, usage: mock.usage || null, placeholderMap };
    }

    const token = freshToken();
    if (!token)
      throw new Error("Please complete the security check above the AI buttons, then try again. A fresh check is needed for each AI request.");
    let resp;
    try {
      resp = await fetch(CFG.workerUrl.replace(/\/$/, "") + "/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task, turnstileToken: token, payload })
      });
    } catch (e) {
      throw new Error("Could not reach the AI service. Check your connection — your CV still works without AI.");
    }
    let data = null;
    try { data = await resp.json(); } catch (e) { /* handled below */ }
    if (!resp.ok || !data || !data.ok) {
      const msg = data && data.error && data.error.message
        ? data.error.message
        : "AI help is unavailable right now. Your CV still works without it.";
      const err = new Error(msg);
      err.code = data && data.error ? data.error.code : "";
      err.status = resp.status;
      throw err;
    }
    const r = data.result || {};
    /* Validate shape; never trust the model blindly. */
    const clean = {};
    if (r.design && typeof r.design === "object" && !Array.isArray(r.design)) clean.design = r.design;
    if (Array.isArray(r.designs)) clean.designs = r.designs.filter(d => d && typeof d === "object" && !Array.isArray(d)).slice(0, 3);
    if (typeof r.text === "string") clean.text = r.text;
    ["bullets", "skills", "matchingKeywords", "missingKeywords", "needsInfo"].forEach(k => {
      if (Array.isArray(r[k])) clean[k] = r[k].filter(x => typeof x === "string");
    });
    if (!clean.design && !(clean.designs || []).length && !clean.text && !(clean.bullets || []).length && !(clean.skills || []).length &&
        !(clean.matchingKeywords || []).length && !(clean.missingKeywords || []).length)
      throw new Error("The AI returned an empty suggestion. Nothing was changed — try again or write it yourself.");
    return { result: clean, usage: data.usage || null, placeholderMap };
  }

  async function requestTemplateDesign(state, choices) {
    const { result, usage } = await request("templateDesign", state, { choices });
    const designs = (result.designs && result.designs.length)
      ? result.designs : (result.design ? [result.design] : []);
    if (!designs.length) {
      const err = new Error("The AI did not return a design. Nothing was changed.");
      err.code = "no_design";
      throw err;
    }
    return { designs, design: designs[0], usage };
  }

  window.AbsloAI = { configured, hasConsent, ensureConsent, loadTurnstile, request, requestTemplateDesign };
})();
