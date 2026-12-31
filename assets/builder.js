/* AbsloCV builder UI. All data stays in this browser (localStorage). */
(function () {
  "use strict";
  const C = window.AbsloCV, CFG = window.ABSLOCV_CONFIG || {};
  const G = window.AbsloGlobal, EDU = window.AbsloEducation;
  const esc = C.esc;
  let store = C.loadStore();
  store.cvs = store.cvs.map(C.normalizeCV);
  let s = C.activeCV(store);
  const $ = id => document.getElementById(id);
  const ICON = {
    up: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
    down: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M19 12l-7 7-7-7"/></svg>',
    spark: '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8z"/></svg>'
  };
  const STEPS = ["Personal Details", "Professional Summary", "Work Experience", "Education", "Skills", "Projects", "Additional Sections", "Design", "Download"];
  let step = 0;
  let startDismissed = false;
  let zoomFactor = 1; /* 1 = fit width */
  let aiTplChoice = { industry: "general", style: "corporate", colourTheme: "navy-blue",
    layout: "sidebar-right", photo: "on", level: "experienced" };
  let aiTplStatus = "";
  let aiTplVariants = []; /* [{design, source}] — 3 previews to pick from */
  function isBlankCv() {
    return !s.personal.name.trim() && !s.summary.trim() &&
      !s.lists.experience.some(x => x.title || x.company) &&
      !s.lists.education.some(x => x.degree || x.institute) &&
      !s.lists.skills.some(x => x.name);
  }
  const toast = m => window.absloToast && window.absloToast(m);

  function save() {
    const ok = C.saveStore(store);
    const dn = $("docName");
    if (dn) dn.textContent = s.label || "My CV";
    const el = $("saveState");
    if (el) el.textContent = ok ? "\u2713 Saved" :
      "Could not auto-save (storage full — photo may be too large). Export a backup.";
    return ok;
  }
  function pageInfo() {
    const cv = document.querySelector("#cvScaler .cv");
    if (!cv) return { pages: 1, height: 0 };
    const pageH = s.pageSize === "Letter" ? 1056 : 1123;
    return { pages: Math.max(1, Math.ceil(cv.offsetHeight / pageH)), height: cv.offsetHeight };
  }
  function renderPreview() {
    const wrap = $("cvScaleWrap"), scaler = $("cvScaler");
    scaler.innerHTML = C.renderCV(s);
    fitPreview();
    const info = pageInfo();
    $("pageNote").textContent = info.pages === 1
      ? s.pageSize + " · fits on 1 page · updates as you type"
      : s.pageSize + " · currently " + info.pages + " pages — 1–2 pages is ideal";
  }
  function fitPreview() {
    const wrap = $("cvScaleWrap"), scaler = $("cvScaler");
    const cv = scaler.querySelector(".cv");
    if (!cv || !wrap.parentElement) return;
    const avail = wrap.parentElement.clientWidth;
    const w = s.pageSize === "Letter" ? 816 : 794;
    const scale = Math.min(1.6, (avail / w) * zoomFactor);
    const zl = $("zoomLabel");
    if (zl) zl.textContent = zoomFactor === 1 ? "Fit" : Math.round(scale * 100) + "%";
    scaler.style.transform = "scale(" + scale + ")";
    wrap.style.width = (w * scale) + "px";
    wrap.style.height = (cv.offsetHeight * scale) + "px";
  }
  window.addEventListener("resize", fitPreview);
  function update() { renderPreview(); save(); }

  /* ---------- field helpers ---------- */
  function field(label, bind, value, opts) {
    opts = opts || {};
    const id = "f-" + bind.replace(/[^a-z0-9]/gi, "-");
    if (opts.area)
      return `<div class="field"><div class="label-row"><label for="${id}">${esc(label)}</label>
        <button type="button" class="improve-btn" data-improve="${esc(bind)}">${ICON.spark} Improve</button></div>
        <textarea id="${id}" data-bind="${esc(bind)}" placeholder="${esc(opts.ph || "")}">${esc(value)}</textarea></div>`;
    if (opts.select)
      return `<div class="field"><label for="${id}">${esc(label)}</label>
        <select id="${id}" data-bind="${esc(bind)}">${opts.select.map(o =>
          `<option value="${esc(o)}" ${o === value ? "selected" : ""}>${esc(o || "—")}</option>`).join("")}</select></div>`;
    return `<div class="field" data-fieldwrap="${esc(bind)}"><label for="${id}">${esc(label)}</label>
      <input id="${id}" data-bind="${esc(bind)}" value="${esc(value)}" placeholder="${esc(opts.ph || "")}"
        ${opts.type ? `type="${opts.type}"` : ""} autocomplete="off">
      <p class="err" role="alert"></p></div>`;
  }
  function setByPath(obj, path, value) {
    const parts = path.split(".");
    let cur = obj;
    for (let i = 0; i < parts.length - 1; i++) cur = cur[parts[i]];
    cur[parts[parts.length - 1]] = value;
  }
  function validateField(bind, value) {
    const wrap = document.querySelector(`[data-fieldwrap="${CSS.escape(bind)}"]`);
    if (!wrap) return;
    const err = wrap.querySelector(".err");
    let msg = "";
    if (bind === "personal.email" && value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()))
      msg = "This email does not look complete.";
    if ((bind === "personal.phone" || bind === "personal.whatsapp") && value.trim() &&
        value.replace(/\D/g, "").length < 10)
      msg = "Phone number looks too short — include area/country code.";
    wrap.classList.toggle("invalid", Boolean(msg));
    if (err) err.textContent = msg;
  }

  /* ---------- editor rendering ---------- */
  const LIST_TITLES = {
    experience: "Work Experience", internships: "Internships", volunteer: "Volunteer Work",
    education: "Education", skills: "Skills", projects: "Projects",
    certifications: "Certifications", courses: "Courses", training: "Training",
    languages: "Languages", awards: "Awards", publications: "Publications",
    research: "Research", memberships: "Memberships", conferences: "Conferences",
    hobbies: "Hobbies & Interests", references: "References"
  };
  function itemHtml(list, item, idx) {
    const fields = C.LIST_FIELDS[list].map(([f, label, kind]) => {
      const bind = `lists.${list}.${idx}.${f}`;
      if (kind === "check")
        return `<div class="field"><label class="check"><input type="checkbox" data-bind="${bind}" ${item[f] ? "checked" : ""}> ${esc(label)}</label></div>`;
      if (kind === "area") return field(label, bind, item[f], { area: true });
      if (kind === "level") return field(label, bind, item[f],
        { select: ["", ...(EDU ? EDU.qualificationsFor(item.eduCountry || s.targetCountry || "") : C.EDU_LEVELS)] });
      if (kind === "educountry") return field(label, bind, item[f],
        { select: ["", ...(G ? G.COUNTRIES : [])] });
      if (kind === "emptype") return field(label, bind, item[f],
        { select: ["", "Full-time", "Part-time", "Contract", "Freelance", "Internship", "Temporary"] });
      if (kind === "workmode") return field(label, bind, item[f],
        { select: ["", "On-site", "Remote", "Hybrid"] });
      if (kind === "skillcat") return field(label, bind, item[f], { select: ["", "Technical", "Soft", "Tools"] });
      if (kind === "skilllevel") return field(label, bind, item[f], { select: ["", "Beginner", "Intermediate", "Advanced", "Expert"] });
      if (kind === "langlevel") return field(label, bind, item[f], { select: ["", "Basic", "Conversational", "Professional", "Fluent", "Native"] });
      return field(label, bind, item[f]);
    }).join("");
    const title = item.title || item.name || item.degree || (LIST_TITLES[list] + " " + (idx + 1));
    return `<div class="item-card" draggable="true" data-item="${list}:${idx}">
      <div class="item-head"><b>${esc(title)}</b>
        <div class="item-tools">
          <button type="button" class="mini-btn" data-act="up" data-list="${list}" data-idx="${idx}" aria-label="Move up">${ICON.up}</button>
          <button type="button" class="mini-btn" data-act="down" data-list="${list}" data-idx="${idx}" aria-label="Move down">${ICON.down}</button>
          <button type="button" class="mini-btn" data-act="dup" data-list="${list}" data-idx="${idx}">Duplicate</button>
          <button type="button" class="mini-btn danger" data-act="del" data-list="${list}" data-idx="${idx}">Delete</button>
        </div></div>${fields}</div>`;
  }
  function listPanel(list) {
    const items = s.lists[list];
    return `<section class="panel" id="panel-${list}">
      <h2>${esc(LIST_TITLES[list])}${items.length ? ` (${items.length})` : ""}</h2>
      <div data-listwrap="${list}">${items.map((it, i) => itemHtml(list, it, i)).join("") ||
        `<p class="hint">Nothing added yet — this section stays hidden on the CV until you add something.</p>`}</div>
      <button type="button" class="add-btn" data-add="${list}">+ Add ${esc(LIST_TITLES[list].replace(/s$/, "").toLowerCase())}</button>
    </section>`;
  }
  const OPTIONAL_SECTIONS = ["internships", "certifications", "courses",
    "training", "languages", "volunteer", "awards", "publications", "research",
    "memberships", "conferences", "hobbies", "references"];
  function sectionVisible(list) {
    return s.lists[list].length > 0 || (s.addedSections || []).includes(list);
  }

  function myCvsMenu() {
    return `<div class="builder-toolbar">
      <details class="menu" id="myCvsMenu">
        <summary class="btn small">My CVs</summary>
        <div class="menu-panel">
          <label for="cvSelect">Current CV</label>
          <select id="cvSelect" aria-label="Choose CV">${store.cvs.map(c =>
            `<option value="${esc(c.id)}" ${c.id === s.id ? "selected" : ""}>${esc(c.label)}</option>`).join("")}</select>
          <button type="button" class="menu-item" id="btnNewCv">New CV</button>
          <button type="button" class="menu-item" id="btnDupCv">Duplicate</button>
          <button type="button" class="menu-item" id="btnRenameCv">Rename</button>
          <button type="button" class="menu-item" id="btnImportFile">Import old CV (PDF/DOCX)</button>
          <button type="button" class="menu-item" id="btnImportText">Paste CV text</button>
          <button type="button" class="menu-item" id="btnLoadSample">Load fictional sample</button>
          <button type="button" class="menu-item danger" id="btnDeleteCv">Delete this CV</button>
          <input type="file" id="importFile" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden>
          <p class="hint">Import reads the file in your browser. Always check and correct the result.</p>
        </div>
      </details>
      <span class="save-state" id="saveState" role="status"></span>
    </div>`;
  }
  function uiT() { return (G && G.I18N[s.uiLang || "en"]) || G.I18N.en; }
  function progressHtml() {
    const steps = uiT().t.steps;
    return `<nav class="step-nav" aria-label="CV builder steps">
      <ol class="step-pills">${STEPS.map((name, i) =>
        `<li><button type="button" class="step-pill ${i === step ? "active" : ""} ${i < step ? "done" : ""}"
          data-gostep="${i}" ${i === step ? 'aria-current="step"' : ""}>
          <span class="step-num">${i + 1}</span> ${name}</button></li>`).join("")}</ol>
      <div class="progress" role="progressbar" aria-valuemin="1" aria-valuemax="${STEPS.length}"
        aria-valuenow="${step + 1}" aria-label="Step ${step + 1} of ${STEPS.length}: ${steps[step]}">
        <span style="width:${Math.round(((step + 1) / STEPS.length) * 100)}%"></span></div>
    </nav>`;
  }
  function stepNavBar() {
    return `<div class="step-bar">
      <button type="button" class="btn" id="btnBack" ${step === 0 ? "disabled" : ""}>${uiT().t.back}</button>
      <button type="button" class="btn preview-toggle" id="btnPreviewToggle">${uiT().t.preview}</button>
      ${step < STEPS.length - 1
        ? `<button type="button" class="btn primary" id="btnNext">${uiT().t.next}: ${uiT().t.steps[step + 1]}</button>`
        : `<button type="button" class="btn primary" id="btnNextDownload">Download PDF</button>`}
    </div>`;
  }

  function countryOptions(selected) {
    if (!G) return "";
    return G.REGIONS.map(([region, list]) =>
      `<optgroup label="${esc(region)}">${list.map(c =>
        `<option value="${esc(c)}" ${c === selected ? "selected" : ""}>${esc(c)}</option>`).join("")}</optgroup>`).join("");
  }
  function guidanceHtml() {
    if (!G || !s.targetCountry) return `<p class="hint">Choose a target job market to see guidance on terminology, paper size, photo and personal details. Guidance only — practices vary between employers and countries, and you can customise everything.</p>`;
    const pr = G.profileFor(s.targetCountry);
    const tplNames = pr.templates.map(id => (C.TEMPLATES.find(t => t.id === id) || {}).name).filter(Boolean).join(", ");
    return `<div class="callout"><p><strong>${esc(pr.label)}</strong> · Call it a <strong>${esc(pr.term)}</strong> ·
      Paper: <strong>${esc(pr.paper)}</strong> (you can override in Design) · Dates: ${esc(pr.dateFormat)}</p>
      <p><strong>Photo:</strong> ${esc(pr.photo)}</p>
      <p><strong>Personal details:</strong> ${esc(pr.personal)}</p>
      <p><strong>Spelling:</strong> ${esc(pr.spelling)}</p>
      <p><strong>Suggested section order:</strong> ${pr.order.join(" → ")}</p>
      <p><strong>Recommended templates:</strong> ${esc(tplNames)}</p>
      <p class="hint">Guidance profile, not a legal rule. Sensitive details stay optional and off unless you add them.</p></div>`;
  }
  function countryPanel() {
    return `<section class="panel" id="panel-country">
      <h2>Target job market</h2>
      <p class="hint">Where are you applying? This is separate from your nationality,
      where you live, and where you studied. Search by typing in the list.</p>
      <div class="row2">
        <div class="field"><label for="targetCountry">Target job country / market</label>
          <select id="targetCountry"><option value="">— Choose —</option>${countryOptions(s.targetCountry)}</select></div>
        <div class="field"><label for="residenceCountry">Country you live in (optional)</label>
          <select id="residenceCountry"><option value="">— Choose —</option>${countryOptions(s.residenceCountry)}</select></div>
      </div>
      <div class="field"><label for="uiLang">Builder interface language (your CV content stays unchanged)</label>
        <select id="uiLang">${Object.entries(G ? G.I18N : {en:{name:"English"}}).map(([k, v]) =>
          `<option value="${k}" ${(s.uiLang || "en") === k ? "selected" : ""}>${esc(v.name)}</option>`).join("")}</select></div>
      <div id="countryGuidance">${guidanceHtml()}</div>
    </section>`;
  }
  function personalStep() {
    const p = s.personal, e = s.extra;
    const start = isBlankCv() && !startDismissed ? `
    <section class="panel start-panel">
      <h2>How do you want to start?</h2>
      <div class="start-choices">
        <button type="button" class="btn primary" id="btnStartNew">Start new</button>
        <button type="button" class="btn" id="btnStartUpload">Upload old CV</button>
      </div>
      <p class="hint">Or <button type="button" class="link-btn" id="btnStartSample">load the fictional sample</button>
      to see how a finished CV looks. Nothing is uploaded — files are read in your browser.</p>
    </section>` : "";
    return `${start}${countryPanel()}
    <section class="panel" id="panel-personal">
      <h2>Personal details</h2>
      <p class="hint">Only your name and one contact method are essential. Everything else is optional.</p>
      <div class="row2">
        ${field("Full name *", "personal.name", p.name, { ph: "e.g. Ali Raza" })}
        ${field("Professional title", "personal.title", p.title, { ph: "e.g. Sales Executive" })}
      </div>
      <div class="row2">
        ${field("Email", "personal.email", p.email, { type: "email", ph: "you@example.com" })}
        ${field("Phone", "personal.phone", p.phone, { ph: "+92 300 1234567" })}
      </div>
      <div class="row2">
        ${field("WhatsApp (if different)", "personal.whatsapp", p.whatsapp)}
        ${field("Country calling code", "personal.callingCode", p.callingCode, { ph: "+92" })}
      </div>
      <details class="sub-details">
        <summary>More contact details (optional)</summary>
        <div class="row2">
          ${field("City", "personal.city", p.city)}
          ${field("Region / State (optional)", "personal.region", p.region)}
        </div>
        <div class="row2">
          ${field("LinkedIn", "personal.linkedin", p.linkedin, { ph: "linkedin.com/in/yourname" })}
          ${field("GitHub", "personal.github", p.github, { ph: "github.com/yourname" })}
        </div>
        <div class="row2">
          ${field("Country", "personal.country", p.country)}
          ${field("Postal code (optional)", "personal.postal", p.postal)}
          ${field("Full address (optional — not required)", "personal.address", p.address)}
          ${field("Portfolio", "personal.portfolio", p.portfolio)}
          ${field("Personal website", "personal.website", p.website)}
          ${field("Other links (one per line)", "personal.otherLinks", p.otherLinks, { area: true })}
        </div>
      </details>
      <div class="photo-row field">
        <div class="photo-preview" id="photoPreview">${p.photo ? `<img src="${esc(p.photo)}" alt="">` : esc((p.name || "?").trim().split(/\s+/).slice(0,2).map(w=>w[0]||"").join("").toUpperCase() || "?")}</div>
        <div style="flex:1;min-width:220px">
          <label for="photoInput">Photo (optional — stays on your device)</label>
          <input type="file" id="photoInput" accept="image/*">
          <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap">
            <button type="button" class="btn small soft" id="btnCropPhoto" ${p.photo ? "" : "hidden"}>Crop / resize</button>
            <button type="button" class="btn small danger-soft" id="btnRemovePhoto" ${p.photo ? "" : "hidden"}>Remove photo</button>
          </div>
          <div class="crop-box" id="cropBox" hidden>
            <canvas id="cropCanvas" width="480" height="480"></canvas>
            <label for="cropZoom">Zoom</label>
            <input type="range" id="cropZoom" min="1" max="3" step="0.05" value="1">
            <p class="hint">Drag the photo to position it, then apply.</p>
            <button type="button" class="btn small primary" id="btnApplyCrop">Apply crop</button>
            <button type="button" class="btn small" id="btnCancelCrop">Cancel</button>
          </div>
        </div>
      </div>
      <label class="check"><input type="checkbox" id="showExtra" ${s.showExtra ? "checked" : ""}>
        Show extra personal details (father's name, CNIC, date of birth… — only where asked, e.g. Pakistani bio-data or Gulf applications)</label>
      <div id="extraFields" ${s.showExtra ? "" : "hidden"} style="margin-top:14px">
        <div class="row2">
          ${field("Father's name", "extra.fatherName", e.fatherName)}
          ${field("CNIC", "extra.cnic", e.cnic, { ph: "00000-0000000-0" })}
        </div>
        <div class="row2">
          ${field("Date of birth", "extra.dob", e.dob, { ph: "e.g. 12 March 1998" })}
          ${field("Gender", "extra.gender", e.gender)}
        </div>
        <div class="row2">
          ${field("Marital status", "extra.marital", e.marital)}
          ${field("Nationality", "extra.nationality", e.nationality)}
        </div>
        <div class="row2">
          ${field("Religion", "extra.religion", e.religion)}
          ${field("Passport no.", "extra.passport", e.passport)}
        </div>
        <div class="row2">
          ${field("Driving licence", "extra.licence", e.licence)}
          ${field("Visa status", "extra.visa", e.visa)}
        </div>
        <p class="hint">These details are only printed on your CV. They are removed from any text before AI help is used.</p>
      </div>
    </section>`;
  }

  function summaryStep() {
    return `<section class="panel" id="panel-summary">
      <h2>Professional summary</h2>
      <p class="hint">Two to four lines: your experience, strongest skills and one real result.</p>
      ${field("Professional summary", "summary", s.summary, { area: true,
        ph: "Your experience, strongest skills and one real result." })}
      ${field("Career objective (optional, fresh graduates)", "objective", s.objective, { area: true })}
    </section>
    <section class="panel"><h2>Summary builder (prompts)</h2>
      <p class="hint">Answer with your own true facts. The draft only joins your answers — nothing is invented. Edit it before use.</p>
      <div class="row2">
        <div class="field"><label for="sumLevel">Career level</label>
          <select id="sumLevel"><option>Fresh graduate</option><option>Experienced professional</option><option>Senior / executive</option><option>Career changer</option></select></div>
        <div class="field"><label for="sumYears">Years of experience (if any)</label><input id="sumYears" placeholder="e.g. 3"></div>
      </div>
      <div class="field"><label for="sumStrengths">Your strongest skills (comma separated)</label><input id="sumStrengths" placeholder="e.g. B2B sales, negotiation, CRM"></div>
      <div class="field"><label for="sumResult">One real result (optional, true numbers only)</label><input id="sumResult" placeholder="e.g. increased monthly sales by 30%"></div>
      <button type="button" class="btn soft" id="btnSummaryDraft">Draft summary from my answers</button>
    </section>`;
  }
  function skillsStep() {
    const sug = G ? G.skillSuggestions(s.personal.title) : { profession: "General", skills: [] };
    const have = new Set(s.lists.skills.map(x => x.name.toLowerCase()));
    return `${listPanel("skills")}
    <section class="panel"><h2>Skill suggestions (${esc(sug.profession)})</h2>
      <p class="hint">Local suggestions based on your job title. Tick only skills you truly have — nothing is added automatically.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap">${sug.skills.filter(x => !have.has(x.toLowerCase())).map(x =>
        `<button type="button" class="btn small soft" data-addskill="${esc(x)}">+ ${esc(x)}</button>`).join("") || "<p class=hint>All suggestions already added.</p>"}</div>
    </section>
    <section class="panel" id="panel-jd"><h2>Job Description Matcher</h2>
      <p class="hint">Paste a job description. Analysis is local and rule-based: skills present, skills missing,
      keyword coverage. Missing skills are never inserted for you — add only what is true.</p>
      <div class="field"><label for="jdText">Job description</label>
        <textarea id="jdText" placeholder="Paste the job ad here…"></textarea></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn teal" id="btnJdMatch">Match against my CV</button>
        <button type="button" class="btn soft" id="btnJdDuplicate">Duplicate CV for this job</button>
      </div>
      <div id="jdResults" style="margin-top:14px"></div>
    </section>
    <section class="panel" id="panel-ai-skills">
      <h2>AI help (optional)</h2>
      <p class="hint">AI only improves wording and suggests skills for you to tick.
      Personal details are removed before anything is sent.
      Limit: ${CFG.aiDailyPerVisitor || 8} AI requests per visitor per day.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">
        <button type="button" class="btn small soft" data-ai="skills">Suggest skills for my title</button>
      </div>
      <div class="field"><label for="aiJd">Tailor to a job description (paste it here)</label>
        <textarea id="aiJd" placeholder="Paste the job ad. We compare keywords — nothing is added to your CV unless you tick it."></textarea></div>
      <button type="button" class="btn small soft" data-ai="tailor">Compare with job description</button>
    </section>`;
  }
  function moreStep() {
    const available = OPTIONAL_SECTIONS.filter(id => !sectionVisible(id));
    const panels = OPTIONAL_SECTIONS.filter(sectionVisible).map(id =>
      id === "references" ? referencesPanel() : listPanel(id)).join("");
    return `<section class="panel">
      <h2>Additional sections</h2>
      <p class="hint">Add only what helps your application. Empty sections never appear on the CV.</p>
      <details class="menu" id="addSectionMenu">
        <summary class="btn primary">Add section</summary>
        <div class="menu-panel">
          ${available.length ? available.map(id =>
            `<button type="button" class="menu-item" data-addsection="${id}">${esc(LIST_TITLES[id])}</button>`).join("")
            : `<p class="hint">All optional sections are already added.</p>`}
          <button type="button" class="menu-item" id="btnAddCustom">Custom section</button>
        </div>
      </details>
      <div id="customWrap" style="margin-top:14px"></div>
    </section>
    ${panels}
    <details class="panel arrange-panel" id="panel-sections">
      <summary>Arrange sections</summary>
      <div class="body">
        <p class="hint">Move sections up or down, rename them, or hide them without deleting data.</p>
        <div id="sectionRows"></div>
      </div>
    </details>`;
  }
  function referencesPanel() {
    return `<section class="panel" id="panel-references">
      <h2>References, declaration &amp; signature</h2>
      <div data-listwrap="references">${s.lists.references.map((it, i) => itemHtml("references", it, i)).join("")}</div>
      <button type="button" class="add-btn" data-add="references">+ Add reference</button>
      <div style="margin-top:14px">
        <label class="check"><input type="checkbox" id="refsOnRequest" ${s.referencesOnRequest ? "checked" : ""}>
          Or show “References available on request”</label>
        <label class="check" style="margin-top:10px"><input type="checkbox" id="refsPublic" ${s.referencesPublic ? "checked" : ""}>
          Include reference names/contacts on the CV (off = kept private in this browser only)</label>
      </div>
      <div style="margin-top:14px">
        ${field("Declaration (optional)", "declaration", s.declaration, { area: true,
          ph: "I hereby declare that the above information is true to the best of my knowledge." })}
      </div>
      <div class="field">
        <label for="sigInput">Signature image (optional)</label>
        <input type="file" id="sigInput" accept="image/*">
        ${s.signature ? `<div style="margin-top:8px"><img src="${esc(s.signature)}" alt="Signature" style="max-height:56px;background:#fff;border:1px solid var(--line);border-radius:8px;padding:4px">
          <button type="button" class="btn small danger-soft" id="btnRemoveSig">Remove signature</button></div>` : ""}
      </div>
    </section>`;
  }
  function aiTemplatePanel() {
    const cd = s.template === "custom" && s.customDesign ? s.customDesign : null;
    const sel = (id, label, opts) => `<div class="field"><label for="${id}">${label}</label>
      <select id="${id}">${opts.map(([v, l]) =>
        `<option value="${v}" ${aiTplChoice[id.replace("aiTpl_", "")] === v ? "selected" : ""}>${l}</option>`).join("")}</select></div>`;
    return `<div class="ai-template-panel" id="aiTemplatePanel">
      <h3>${ICON.spark} AI se template banao</h3>
      <p class="hint">Dropdowns se apni pasand choose karo — AI unhi choices se tumhara
      Custom Made template design karega (colours, layout, font, headings).
      AI sirf design banata hai, CV ka content kabhi invent nahi karta.
      Sirf ye dropdown choices bheji jati hain, tumhari personal details nahi.</p>
      <div class="row2">
        ${sel("aiTpl_industry", "Industry / Field", [
          ["general", "General"], ["corporate", "Corporate / Office"], ["it", "IT / Software"],
          ["medical", "Medical / Healthcare"], ["education", "Education / Teaching"],
          ["finance", "Finance / Accounting"], ["sales", "Sales / Marketing"],
          ["engineering", "Engineering"], ["creative", "Creative / Design"], ["gulf", "Gulf jobs"]])}
        ${sel("aiTpl_style", "Style", [
          ["corporate", "Corporate"], ["creative", "Creative"], ["minimal", "Minimal"],
          ["executive", "Executive"], ["fresh", "Fresh Graduate"]])}
      </div>
      <div class="row2">
        ${sel("aiTpl_colourTheme", "Colour theme", [
          ["navy-blue", "Navy Blue"], ["teal", "Teal"], ["emerald", "Emerald Green"],
          ["gold", "Gold / Premium"], ["purple", "Purple"], ["maroon", "Maroon / Rose"],
          ["orange", "Warm Orange"], ["black-white", "Black & White"], ["slate", "Slate Grey"]])}
        ${sel("aiTpl_layout", "Layout", [
          ["single", "Single column"], ["sidebar-right", "Two-column (sidebar right)"],
          ["sidebar-left", "Sidebar left"], ["header-band", "Colour header band"]])}
      </div>
      <div class="row2">
        ${sel("aiTpl_photo", "Photo", [["on", "Photo on"], ["off", "Photo off"]])}
        ${sel("aiTpl_level", "Experience level", [
          ["fresh", "Fresh / Student"], ["experienced", "Experienced"],
          ["senior", "Senior / Manager"], ["executive", "Executive"]])}
      </div>
      <div id="aiTplTurnstile" style="margin:10px 0"></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn primary" id="btnAiTemplate">${cd ? "AI se dobara banao (Regenerate)" : "AI se template banao"}</button>
        <button type="button" class="btn soft" id="btnPresetTemplate">Preset style lagao (bina AI)</button>
      </div>
      ${cd ? `<div class="custom-design-current">
        <span class="custom-design-swatches" aria-hidden="true">
          <span style="background:${esc(cd.accent)}"></span><span style="background:${esc(cd.headingColor)}"></span>
          <span style="background:${esc(cd.headerBg)}"></span></span>
        <span><strong>${esc(cd.name)}</strong> · ${cd.source === "ai" ? "AI design" : "Local preset (AI nahi)"}
        · ${esc(cd.layout)} · ${esc(cd.font)}</span></div>
      <div class="row2">
        <div class="field"><label for="cdAccent">Accent colour (manual)</label>
          <input type="color" id="cdAccent" value="${esc(cd.accent)}"></div>
        <div class="field"><label for="cdHeading">Heading colour (manual)</label>
          <input type="color" id="cdHeading" value="${esc(cd.headingColor)}"></div>
      </div>
      <div class="row2">
        <div class="field"><label for="cdLayout">Layout (manual)</label>
          <select id="cdLayout">${[["single","Single column"],["sidebar-right","Sidebar right"],["sidebar-left","Sidebar left"],["header-band","Header band"]]
            .map(([v,l]) => `<option value="${v}" ${cd.layout === v ? "selected" : ""}>${l}</option>`).join("")}</select></div>
        <div class="field"><label for="cdPhotoShape">Photo shape (manual)</label>
          <select id="cdPhotoShape">${[["circle","Circle"],["rounded","Rounded"],["square","Square"],["none","No photo"]]
            .map(([v,l]) => `<option value="${v}" ${cd.photoShape === v ? "selected" : ""}>${l}</option>`).join("")}</select></div>
      </div>` : ""}
      ${aiTplVariants.length ? `<div class="ai-tpl-variants" id="aiTplVariants">
        ${aiTplVariants.map((v, i) => {
          const base = isBlankCv() ? C.sampleCV() : C.normalizeCV(JSON.parse(JSON.stringify(s)));
          C.applyCustomDesign(base, v.design);
          if (aiTplChoice.photo === "on" && v.design.photoShape !== "none") base.showPhoto = true;
          if (aiTplChoice.photo === "off") base.showPhoto = false;
          const picked = s.template === "custom" && s.customDesign &&
            s.customDesign.name === v.design.name && s.customDesign.accent === v.design.accent;
          return `<div class="ai-tpl-variant ${picked ? "picked" : ""}">
            <div class="thumb-wrap"><div class="thumb-scale">${C.renderCV(base)}</div></div>
            <div class="v-meta"><strong>Design ${i + 1}: ${esc(v.design.name)}</strong>
              <span class="hint">${v.source === "ai" ? "AI design" : "Local preset (AI nahi)"} · ${esc(v.design.layout)} · ${esc(v.design.font)}${isBlankCv() ? " · sample data preview" : ""}</span>
              <button type="button" class="btn ${picked ? "soft" : "primary"} small" data-pick-variant="${i}">
                ${picked ? "Ye design laga hua hai" : "Ye design lagao"}</button></div></div>`;
        }).join("")}
      </div>` : ""}
      <div class="ai-template-status" id="aiTplStatus" role="status">${aiTplStatus}</div>
    </div>`;
  }
  function designStep() {
    const tpl = C.TEMPLATES.find(t => t.id === s.template) ||
      (s.template === "custom" && s.customDesign
        ? { id: "custom", name: s.customDesign.name, desc: "Your Custom Made design. Regenerate with AI or tweak colours below — your CV data stays." }
        : C.TEMPLATES[2]);
    return `<section class="panel" id="panel-design">
      <h2>Template &amp; design</h2>
      <p class="hint">Change template any time — your data stays. <a href="/templates/">See full-size previews</a>.
      Applying on job portals? Pick an ATS template.</p>
      <div class="tpl-mini-grid">${C.TEMPLATES.map(t =>
        `<button type="button" class="tpl-mini ${t.id === s.template ? "active" : ""}" data-tpl="${t.id}"
          title="${esc(t.desc)}">${esc(t.name)}${t.ats ? " · ATS" : ""}</button>`).join("")}
        ${s.customDesign ? `<button type="button" class="tpl-mini ${s.template === "custom" ? "active" : ""}" id="btnUseCustom"
          title="Your Custom Made design">${esc(s.customDesign.name)} · Custom Made</button>` : ""}</div>
      <p class="hint" id="tplDesc" style="margin-top:10px">${esc(tpl.desc)}</p>
      ${aiTemplatePanel()}
      <div class="field"><label>Accent colour</label>
        <div class="swatches" id="swatches"></div></div>
      <div class="row2">
        <div class="field"><label for="fontSelect">Font</label>
          <select id="fontSelect">${C.FONTS.map(f =>
            `<option value="${f.id}" ${f.id === s.font ? "selected" : ""}>${esc(f.name)}</option>`).join("")}</select></div>
        <div class="field"><label for="pageSelect">Paper size</label>
          <select id="pageSelect">
            <option value="A4" ${s.pageSize === "A4" ? "selected" : ""}>A4 (Pakistan / Gulf / Europe)</option>
            <option value="Letter" ${s.pageSize === "Letter" ? "selected" : ""}>US Letter</option>
          </select></div>
      </div>
      <div class="row3">
        <div class="field"><label for="fontSize">Text size</label>
          <input type="range" id="fontSize" min="12.5" max="16.5" step="0.5" value="${s.fontSize}"></div>
        <div class="field"><label for="spacing">Section spacing</label>
          <input type="range" id="spacing" min="10" max="28" step="1" value="${s.spacing}"></div>
        <div class="field"><label for="margin">Page margins</label>
          <input type="range" id="margin" min="28" max="60" step="2" value="${s.margin}"></div>
      </div>
      <label class="check"><input type="checkbox" id="showPhoto" ${s.showPhoto ? "checked" : ""}>
        Show photo (ATS and Minimal templates hide it automatically)</label>
    </section>`;
  }
  function downloadStep() {
    return `<section class="panel" id="panel-checker">
      <h2>Check your CV</h2>
      <p class="hint">Honest checklist, no fake score. Works without AI.</p>
      <button type="button" class="btn" id="btnRunCheck">Check my CV</button>
      <div id="checkResults" style="margin-top:14px"></div>
    </section>
    <section class="panel" id="panel-download">
      <h2>Download</h2>
      <p class="hint">Free, no watermark. PDF text stays selectable (not a screenshot).</p>
      <details class="menu download-menu" id="downloadMenu">
        <summary class="btn primary">Download</summary>
        <div class="menu-panel">
          <button type="button" class="menu-item" id="btnPdf">PDF</button>
          <button type="button" class="menu-item" id="btnDocx">DOCX (editable)</button>
          <button type="button" class="menu-item" id="btnTxt">TXT (plain text)</button>
          <button type="button" class="menu-item" id="btnPrint">Print</button>
        </div>
      </details>
      <p class="hint" style="margin-top:12px">PDF: in the print window choose <strong>Save as PDF</strong>,
      paper <strong id="pdfPaper">${esc(s.pageSize)}</strong>, and turn
      <strong>Background graphics ON</strong> so colours print correctly. Page margins are
      built into the CV, so every page gets equal margins.</p>
      <p class="hint"><a href="/cover-letter/">Write a matching cover letter</a></p>
    </section>
    <section class="panel" id="panel-dashboard"><h2>Career dashboard</h2>
      ${(() => { const c = G ? G.completion(s) : { percent: 0, missing: [] };
        return `<p><strong>Profile completion: ${c.percent}%</strong> (checklist only, not a quality score)</p>
        <div class="progress" role="progressbar" aria-valuenow="${c.percent}" aria-valuemin="0" aria-valuemax="100"><span style="width:${c.percent}%"></span></div>
        ${c.missing.length ? `<p class="hint">Missing: ${esc(c.missing.join(", "))}</p>` : `<p class="hint">All checklist items complete.</p>`}
        <p class="hint">Saved CV versions: ${store.cvs.length} · Downloads on this device: ${store.downloads || 0}</p>`; })()}
      <h3>Master Career Profile</h3>
      <p class="hint">Reuse this CV as your master profile: create a tailored copy for another job,
      country or language, then choose which sections show in each version (Arrange sections).
      Data stays in this browser (localStorage) — clearing browser storage or switching devices
      can lose it, so export a backup below. No cloud backup is claimed.</p>
      <button type="button" class="btn soft" id="btnMasterCopy">Create tailored copy from this profile</button>
      <h3 style="margin-top:18px">Compare CV versions</h3>
      <div class="field"><label for="compareSelect">Compare this CV with</label>
        <select id="compareSelect">${store.cvs.filter(c => c.id !== s.id).map(c =>
          `<option value="${esc(c.id)}">${esc(c.label)}</option>`).join("") || '<option value="">No other CV yet</option>'}</select></div>
      <button type="button" class="btn soft" id="btnCompare">Compare</button>
      <div id="compareResults" style="margin-top:12px"></div>
    </section>
    <section class="panel">
      <h2>Backup &amp; privacy</h2>
      <p class="hint">Your CVs live only in this browser. Export a backup to move devices.
      Deleting removes everything from this browser permanently.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn soft" id="btnExport">Export backup (.json)</button>
        <label class="btn soft" style="margin:0">Import backup
          <input type="file" id="importJson" accept=".json,application/json" hidden></label>
        <button type="button" class="btn danger-soft" id="btnDeleteAll">Delete all my data</button>
      </div>
    </section>`;
  }
  function renderEditor() {
    if (G && s.uiLang) { document.documentElement.lang = s.uiLang;
      document.documentElement.dir = (G.I18N[s.uiLang] || {}).dir || "ltr"; }
    const stepHtml = [
      personalStep,
      summaryStep,
      () => listPanel("experience") + `<section class="panel"><h2>Achievement-writing assistant</h2>
        <p class="hint">Strong bullet = Action + Task + Result + measurable impact (only true numbers).
        Fill the boxes; the draft joins your words and never invents figures.</p>
        <div class="row2">
          <div class="field"><label for="achAction">Action verb</label><input id="achAction" placeholder="e.g. Increased"></div>
          <div class="field"><label for="achTask">Task / what</label><input id="achTask" placeholder="e.g. monthly sales"></div>
        </div>
        <div class="row2">
          <div class="field"><label for="achResult">Result</label><input id="achResult" placeholder="e.g. by 30%"></div>
          <div class="field"><label for="achImpact">Impact / timeframe</label><input id="achImpact" placeholder="e.g. within the first year"></div>
        </div>
        <button type="button" class="btn soft" id="btnAchDraft">Draft bullet</button>
        <p class="hint" id="achOut" role="status" style="margin-top:10px"></p></section>`,
      () => listPanel("education"),
      skillsStep,
      () => listPanel("projects"),
      moreStep,
      designStep,
      downloadStep
    ][step]();
    $("editorCol").innerHTML = `
    <div class="tabs" role="tablist" aria-label="Edit or preview">
      <button type="button" id="tabEdit" class="active">Edit</button>
      <button type="button" id="tabPreview">Preview</button>
    </div>
    ${myCvsMenu()}
    ${progressHtml()}
    <div class="step-body">${stepHtml}</div>
    ${stepNavBar()}`;
    renderSwatches();
    renderSectionRows();
    renderCustom();
    bindEditor();
    save();
  }
  function goStep(n, focusFirst) {
    step = Math.max(0, Math.min(STEPS.length - 1, n));
    const layout = $("builderLayout");
    if (layout) layout.dataset.view = "edit";
    renderEditor();
    renderPreview();
    const col = $("editorCol");
    if (col) col.scrollIntoView({ behavior: "smooth", block: "start" });
    if (focusFirst) {
      const first = document.querySelector(".step-body input, .step-body textarea, .step-body select");
      if (first) setTimeout(() => first.focus(), 350);
    }
  }


  const SWATCHES = ["#0e7c7b", "#123a63", "#0b2a4a", "#c2610e", "#8a6d1f",
    "#5a4a7a", "#7a2434", "#1e6b3a", "#111111"];
  function renderSwatches() {
    const el = $("swatches");
    if (!el) return;
    el.innerHTML = SWATCHES.map(c =>
      `<button type="button" class="swatch ${s.accent === c ? "active" : ""}" data-color="${c}"
        style="background:${c}" aria-label="Accent colour ${c}"></button>`).join("") +
      `<input type="color" id="customColor" value="${esc(s.accent)}" title="Custom colour" aria-label="Custom accent colour">`;
    el.querySelectorAll("[data-color]").forEach(b => b.addEventListener("click", () => {
      s.accent = b.dataset.color; renderSwatches(); update();
    }));
    el.querySelector("#customColor").addEventListener("input", e => {
      s.accent = e.target.value; update();
    });
  }
  function renderSectionRows() {
    const wrap = $("sectionRows");
    if (!wrap) return;
    wrap.innerHTML = s.sectionsOrder.map((id, i) => `
      <div class="sec-row" data-sec="${esc(id)}">
        <input type="text" value="${esc(C.sectionTitle(s, id))}" data-secrename="${esc(id)}"
          aria-label="Section name">
        <label class="check" style="font-size:.85rem"><input type="checkbox" data-sechide="${esc(id)}"
          ${s.hiddenSections.includes(id) ? "" : "checked"}> Show</label>
        <button type="button" class="mini-btn" data-secmove="up" data-idx="${i}" aria-label="Move section up">${ICON.up}</button>
        <button type="button" class="mini-btn" data-secmove="down" data-idx="${i}" aria-label="Move section down">${ICON.down}</button>
      </div>`).join("");
    wrap.querySelectorAll("[data-secrename]").forEach(inp =>
      inp.addEventListener("input", () => {
        s.sectionTitles[inp.dataset.secrename] = inp.value; update();
      }));
    wrap.querySelectorAll("[data-sechide]").forEach(inp =>
      inp.addEventListener("change", () => {
        const id = inp.dataset.sechide;
        s.hiddenSections = inp.checked
          ? s.hiddenSections.filter(x => x !== id)
          : [...new Set([...s.hiddenSections, id])];
        update();
      }));
    wrap.querySelectorAll("[data-secmove]").forEach(b =>
      b.addEventListener("click", () => {
        const i = Number(b.dataset.idx);
        const j = b.dataset.secmove === "up" ? i - 1 : i + 1;
        if (j < 0 || j >= s.sectionsOrder.length) return;
        [s.sectionsOrder[i], s.sectionsOrder[j]] = [s.sectionsOrder[j], s.sectionsOrder[i]];
        renderSectionRows(); update();
      }));
  }
  function renderCustom() {
    const wrap = $("customWrap");
    if (!wrap) return;
    wrap.innerHTML = s.custom.map((c, ci) => `
      <div class="item-card">
        <div class="item-head"><b>Custom: ${esc(c.title || "Untitled")}</b>
          <button type="button" class="mini-btn danger" data-custom-del="${ci}">Delete section</button></div>
        <div class="field"><label>Section title</label>
          <input data-custom-title="${ci}" value="${esc(c.title || "")}" placeholder="e.g. Volunteering Awards"></div>
        ${(c.items || []).map((it, ii) => `
          <div class="item-card">
            <div class="item-head"><b>Item ${ii + 1}</b>
              <div class="item-tools">
                <button type="button" class="mini-btn" data-custom-up="${ci}:${ii}" aria-label="Move item up">${ICON.up}</button>
                <button type="button" class="mini-btn" data-custom-down="${ci}:${ii}" aria-label="Move item down">${ICON.down}</button>
                <button type="button" class="mini-btn" data-custom-dup="${ci}:${ii}">Duplicate</button>
                <button type="button" class="mini-btn danger" data-custom-itemdel="${ci}:${ii}">Delete</button>
              </div></div>
            <div class="field"><label>Heading</label>
              <input data-custom-field="${ci}:${ii}:heading" value="${esc(it.heading || "")}"></div>
            <div class="row2">
              <div class="field"><label>Sub-heading</label>
                <input data-custom-field="${ci}:${ii}:sub" value="${esc(it.sub || "")}"></div>
              <div class="field"><label>Dates</label>
                <input data-custom-field="${ci}:${ii}:dates" value="${esc(it.dates || "")}"></div>
            </div>
            <div class="field"><label>Details (one per line)</label>
              <textarea data-custom-field="${ci}:${ii}:desc">${esc(it.desc || "")}</textarea></div>
          </div>`).join("")}
        <button type="button" class="add-btn" data-custom-add="${ci}">+ Add item</button>
      </div>`).join("");
    wrap.querySelectorAll("[data-custom-title]").forEach(inp =>
      inp.addEventListener("input", () => {
        s.custom[Number(inp.dataset.customTitle)].title = inp.value;
        renderSectionRows(); update();
      }));
    wrap.querySelectorAll("[data-custom-field]").forEach(inp =>
      inp.addEventListener("input", () => {
        const [ci, ii, f] = inp.dataset.customField.split(":");
        s.custom[+ci].items[+ii][f] = inp.value; update();
      }));
    const move = (ci, ii, dir) => {
      const items = s.custom[ci].items, j = ii + dir;
      if (j < 0 || j >= items.length) return;
      [items[ii], items[j]] = [items[j], items[ii]];
      renderCustom(); update();
    };
    wrap.querySelectorAll("[data-custom-up]").forEach(b => b.addEventListener("click", () => {
      const [ci, ii] = b.dataset.customUp.split(":").map(Number); move(ci, ii, -1);
    }));
    wrap.querySelectorAll("[data-custom-down]").forEach(b => b.addEventListener("click", () => {
      const [ci, ii] = b.dataset.customDown.split(":").map(Number); move(ci, ii, 1);
    }));
    wrap.querySelectorAll("[data-custom-dup]").forEach(b => b.addEventListener("click", () => {
      const [ci, ii] = b.dataset.customDup.split(":").map(Number);
      const copy = JSON.parse(JSON.stringify(s.custom[ci].items[ii])); copy.id = C.uid();
      s.custom[ci].items.splice(ii + 1, 0, copy); renderCustom(); update();
    }));
    wrap.querySelectorAll("[data-custom-itemdel]").forEach(b => b.addEventListener("click", () => {
      const [ci, ii] = b.dataset.customItemdel.split(":").map(Number);
      const removedItem = s.custom[ci].items.splice(ii, 1)[0];
      renderCustom(); update();
      if (window.absloToast) window.absloToast("Deleted.", "Undo", () => {
        s.custom[ci].items.splice(Math.min(ii, s.custom[ci].items.length), 0, removedItem);
        renderCustom(); update();
      });
    }));
    wrap.querySelectorAll("[data-custom-add]").forEach(b => b.addEventListener("click", () => {
      s.custom[Number(b.dataset.customAdd)].items.push(
        { id: C.uid(), heading: "", sub: "", dates: "", desc: "" });
      renderCustom(); update();
    }));
    wrap.querySelectorAll("[data-custom-del]").forEach(b => b.addEventListener("click", () => {
      const ci = Number(b.dataset.customDel);
      const removed = s.custom.splice(ci, 1)[0];
      const orderBefore = s.sectionsOrder.slice();
      s.sectionsOrder = s.sectionsOrder.filter(id => id !== "custom:" + removed.id);
      renderCustom(); renderSectionRows(); update();
      if (window.absloToast) window.absloToast("Section deleted.", "Undo", () => {
        s.custom.splice(Math.min(ci, s.custom.length), 0, removed);
        s.sectionsOrder = orderBefore;
        renderCustom(); renderSectionRows(); update();
      });
    }));
  }

  /* ---------- AI: one Improve button per text box ---------- */
  let aiUndo = null;
  let aiDialog = null;
  function ensureAiDialog() {
    if (aiDialog) return aiDialog;
    aiDialog = document.createElement("dialog");
    aiDialog.className = "modal ai-dialog";
    aiDialog.innerHTML = `<div class="modal-body">
      <h2 id="aiDialogTitle">Improve with AI</h2>
      <p class="hint">AI only improves wording of what you wrote — it never invents
      jobs, dates, skills or numbers. Your name, address, date of birth and other
      personal details are removed from the text before sending.</p>
      <div id="aiMenu" class="ai-menu"></div>
      <div id="turnstileBox" style="margin:12px 0"></div>
      <div id="aiResult"></div>
      <div class="modal-actions">
        <button type="button" class="btn" id="aiDialogClose">Close</button>
      </div></div>`;
    document.body.appendChild(aiDialog);
    aiDialog.querySelector("#aiDialogClose").addEventListener("click", () => aiDialog.close());
    return aiDialog;
  }
  function openAiDialog(title, menuItems) {
    const dlg = ensureAiDialog();
    dlg.querySelector("#aiDialogTitle").textContent = title;
    const menu = dlg.querySelector("#aiMenu");
    menu.innerHTML = "";
    (menuItems || []).forEach(([label, fn]) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "btn small soft"; b.textContent = label;
      b.addEventListener("click", fn);
      menu.appendChild(b);
    });
    aiShowResult("");
    if (!window.AbsloAI || !window.AbsloAI.configured()) {
      aiShowResult(`<div class="ai-off"><strong>AI help is not switched on yet.</strong>
        <p>Everything else on AbsloCV works fully without AI.</p></div>`);
    } else {
      window.AbsloAI.loadTurnstile(dlg.querySelector("#turnstileBox"));
    }
    if (typeof dlg.showModal === "function" && !dlg.open) dlg.showModal();
    else dlg.setAttribute("open", "");
  }
  function getByBind(bind) {
    const parts = bind.split(".");
    if (parts[0] === "lists") {
      const item = s.lists[parts[1]][Number(parts[2])];
      return item ? item[parts[3]] : "";
    }
    let cur = s;
    for (const p of parts) cur = cur ? cur[p] : "";
    return cur || "";
  }
  function setByBind(bind, value) {
    const parts = bind.split(".");
    if (parts[0] === "lists") {
      const item = s.lists[parts[1]][Number(parts[2])];
      if (item) item[parts[3]] = value;
    } else setByPath(s, bind, value);
  }
  function openImprove(bind) {
    const isSummary = bind === "summary";
    const isDuties = /\.duties$|\.achievements$/.test(bind);
    const items = [];
    if (isSummary) items.push(["Write from my details", () => runAi("summary")]);
    if (isDuties) items.push(["Stronger bullets", () => runAiField(bind, "bullets")]);
    items.push(["Fix grammar", () => isSummary ? runAi("grammar-summary") : runAiField(bind, "grammar")]);
    items.push(["Make shorter", () => isSummary ? runAi("shorter-summary") : runAiField(bind, "shorter")]);
    items.push(["More formal", () => isSummary ? runAi("formal-summary") : runAiField(bind, "formal")]);
    items.push(["Roman Urdu to English", () => runAiField(bind, "romanUrdu")]);
    openAiDialog("Improve this text", items);
  }
  async function runAiField(bind, task) {
    const before = String(getByBind(bind) || "");
    if (before.trim().length < 10) {
      aiError(new Error("Write a line or two first — the AI improves your wording, it does not invent content."));
      return;
    }
    aiShowResult(`<div class="ai-result"><p>Working…</p></div>`);
    aiUndo = null;
    try {
      const jobTitle = bind.startsWith("lists.experience.")
        ? (s.lists.experience[Number(bind.split(".")[2])] || {}).title : s.personal.title;
      const { result, placeholderMap } = await window.AbsloAI.request(task, s,
        { text: before, jobTitle: jobTitle || "" });
      let after = "";
      if (task === "bullets" && (result.bullets || []).length)
        after = result.bullets.map(b => C.restorePlaceholders(b, placeholderMap)).join("\n");
      else
        after = C.restorePlaceholders(result.text ||
          (result.bullets || []).join("\n"), placeholderMap);
      if (!after.trim()) throw new Error("The AI returned an empty suggestion. Nothing was changed.");
      aiShowResult(`<div class="ai-result"><h3>Suggestion</h3>
        <p class="ai-before">${esc(before)}</p>
        <p class="ai-after">${esc(after)}</p>
        ${needsInfoHtml(result)}
        <div class="ai-actions">
          <button type="button" class="btn small primary" id="aiAccept">Accept</button>
          <button type="button" class="btn small" id="aiEdit">Edit then accept</button>
          <button type="button" class="btn small" id="aiReject">Reject</button>
        </div></div>`);
      const apply = value => {
        aiUndo = () => { setByBind(bind, before); renderEditor(); renderPreview(); save(); };
        setByBind(bind, value);
        renderEditor(); renderPreview(); save();
        aiShowResult(undoHtml("Text updated."));
        bindUndo();
      };
      $("aiAccept").addEventListener("click", () => apply(after));
      $("aiEdit").addEventListener("click", () => {
        const edited = prompt("Edit the suggestion:", after);
        if (edited !== null) apply(edited);
      });
      $("aiReject").addEventListener("click", () => aiShowResult(""));
    } catch (err) { aiError(err); }
  }
    function aiShowResult(html) {
    const el = $("aiResult");
    if (el) {
      el.innerHTML = html;
      if (html) el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }
  function aiError(err) {
    aiShowResult(`<div class="ai-result" role="alert"><h3>AI help</h3>
      <p>${esc(err.message || String(err))}</p></div>`);
  }
  async function runAi(kind) {
    aiShowResult(`<div class="ai-result"><p>Working…</p></div>`);
    aiUndo = null;
    try {
      if (kind === "summary" || kind.endsWith("-summary")) {
        const task = kind === "summary" ? "summary"
          : kind.replace("-summary", "") === "grammar" ? "grammar"
          : kind.replace("-summary", "");
        const before = s.summary;
        const { result, placeholderMap } = await window.AbsloAI.request(task, s,
          { text: task === "summary" ? "" : s.summary });
        const after = C.restorePlaceholders(result.text || "", placeholderMap);
        if (!after) throw new Error("The AI returned an empty suggestion. Nothing was changed.");
        aiShowResult(`<div class="ai-result"><h3>Suggested summary</h3>
          ${before ? `<p class="ai-before">${esc(before)}</p>` : ""}
          <p class="ai-after">${esc(after)}</p>
          ${needsInfoHtml(result)}
          <div class="ai-actions">
            <button type="button" class="btn small primary" id="aiAccept">Accept</button>
            <button type="button" class="btn small" id="aiEdit">Edit then accept</button>
            <button type="button" class="btn small" id="aiReject">Reject</button>
          </div></div>`);
        $("aiAccept").addEventListener("click", () => {
          aiUndo = () => { s.summary = before; renderEditor(); renderPreview(); save(); };
          s.summary = after; renderEditor(); renderPreview(); save();
          aiShowResult(undoHtml("Summary updated."));
          bindUndo();
        });
        $("aiEdit").addEventListener("click", () => {
          const edited = prompt("Edit the suggestion:", after);
          if (edited === null) return;
          aiUndo = () => { s.summary = before; renderEditor(); renderPreview(); save(); };
          s.summary = edited; renderEditor(); renderPreview(); save();
          aiShowResult(undoHtml("Summary updated with your edit."));
          bindUndo();
        });
        $("aiReject").addEventListener("click", () => aiShowResult(""));
        return;
      }
      if (kind === "bullets") {
        const idx = 0;
        const job = s.lists.experience[idx];
        if (!job) throw new Error("Add a job first, then improve its bullets.");
        const before = [job.duties, job.achievements].filter(Boolean).join("\n");
        if (!before.trim()) throw new Error("Write your duties in plain words first — the AI improves wording, it does not invent duties.");
        const { result, placeholderMap } = await window.AbsloAI.request("bullets", s,
          { text: before, jobTitle: job.title });
        const bullets = (result.bullets || []).map(b => C.restorePlaceholders(b, placeholderMap));
        if (!bullets.length) throw new Error("The AI returned no bullets. Nothing was changed.");
        aiShowResult(`<div class="ai-result"><h3>Suggested bullets</h3>
          <p class="ai-before">${esc(before)}</p>
          <div class="ai-after">${bullets.map(b => "• " + esc(b)).join("<br>")}</div>
          ${needsInfoHtml(result)}
          <div class="ai-actions">
            <button type="button" class="btn small primary" id="aiAccept">Accept</button>
            <button type="button" class="btn small" id="aiReject">Reject</button>
          </div></div>`);
        $("aiAccept").addEventListener("click", () => {
          const oldDuties = job.duties, oldAch = job.achievements;
          aiUndo = () => { job.duties = oldDuties; job.achievements = oldAch; renderEditor(); renderPreview(); save(); };
          job.duties = bullets.join("\n"); job.achievements = "";
          renderEditor(); renderPreview(); save();
          aiShowResult(undoHtml("Bullets updated."));
          bindUndo();
        });
        $("aiReject").addEventListener("click", () => aiShowResult(""));
        return;
      }
      if (kind === "skills") {
        if (!s.personal.title.trim())
          throw new Error("Add your professional title first so suggestions match your field.");
        const { result } = await window.AbsloAI.request("skills", s, {});
        const suggested = (result.skills || []).filter(x =>
          !s.lists.skills.some(k => k.name.toLowerCase() === x.toLowerCase()));
        if (!suggested.length) throw new Error("No new skill suggestions came back. Nothing was added.");
        aiShowResult(`<div class="ai-result"><h3>Suggested skills — tick only ones you really have</h3>
          <div class="chip-pick">${suggested.map((x, i) =>
            `<label><input type="checkbox" data-skillpick="${i}" value="${esc(x)}"> ${esc(x)}</label>`).join("")}</div>
          ${needsInfoHtml(result)}
          <div class="ai-actions">
            <button type="button" class="btn small primary" id="aiAccept">Add ticked skills</button>
            <button type="button" class="btn small" id="aiReject">Reject all</button>
          </div></div>`);
        $("aiAccept").addEventListener("click", () => {
          const picked = [...document.querySelectorAll("[data-skillpick]:checked")].map(x => x.value);
          if (!picked.length) { toast("Tick at least one skill first."); return; }
          const beforeCount = s.lists.skills.length;
          aiUndo = () => { s.lists.skills.length = beforeCount; renderEditor(); renderPreview(); save(); };
          picked.forEach(n => s.lists.skills.push(
            Object.assign(C.blankItem("skills"), { name: n, category: "Technical" })));
          renderEditor(); renderPreview(); save();
          aiShowResult(undoHtml(picked.length + " skill(s) added."));
          bindUndo();
        });
        $("aiReject").addEventListener("click", () => aiShowResult(""));
        return;
      }
      if (kind === "tailor") {
        const jd = ($("aiJd") || {}).value || "";
        if (jd.trim().length < 80)
          throw new Error("Paste the full job description first (at least a few lines).");
        const { result } = await window.AbsloAI.request("tailor", s, { jobDescription: jd });
        const matching = result.matchingKeywords || [];
        const missing = result.missingKeywords || [];
        aiShowResult(`<div class="ai-result"><h3>Keyword comparison</h3>
          <p><strong>Already in your CV:</strong> ${matching.length ? esc(matching.join(", ")) : "none found"}</p>
          <p style="margin-top:8px"><strong>In the job ad but not your CV</strong> —
          tick only ones that are truly yours:</p>
          <div class="chip-pick">${missing.map((x, i) =>
            `<label><input type="checkbox" data-kwpick="${i}" value="${esc(x)}"> ${esc(x)}</label>`).join("") ||
            "<p>Nothing missing — your CV covers this ad's keywords.</p>"}</div>
          ${needsInfoHtml(result)}
          <div class="ai-actions">
            <button type="button" class="btn small primary" id="aiAccept">Add ticked as skills</button>
            <button type="button" class="btn small" id="aiReject">Close</button>
          </div></div>`);
        $("aiAccept").addEventListener("click", () => {
          const picked = [...document.querySelectorAll("[data-kwpick]:checked")].map(x => x.value);
          if (!picked.length) { toast("Tick only keywords that are truly yours."); return; }
          const beforeCount = s.lists.skills.length;
          aiUndo = () => { s.lists.skills.length = beforeCount; renderEditor(); renderPreview(); save(); };
          picked.forEach(n => s.lists.skills.push(
            Object.assign(C.blankItem("skills"), { name: n, category: "Technical" })));
          renderEditor(); renderPreview(); save();
          aiShowResult(undoHtml(picked.length + " keyword(s) added as skills."));
          bindUndo();
        });
        $("aiReject").addEventListener("click", () => aiShowResult(""));
        return;
      }
      if (kind === "romanUrdu") {
        const text = ($("aiRoman") || {}).value || "";
        if (text.trim().length < 15)
          throw new Error("Write a line or two in Roman Urdu first.");
        const { result, placeholderMap } = await window.AbsloAI.request("romanUrdu", s, { text });
        const after = C.restorePlaceholders(result.text ||
          (result.bullets || []).join("\n"), placeholderMap);
        if (!after) throw new Error("The AI returned nothing. Nothing was changed.");
        aiShowResult(`<div class="ai-result"><h3>Professional English</h3>
          <p class="ai-before">${esc(text)}</p>
          <p class="ai-after">${esc(after)}</p>
          ${needsInfoHtml(result)}
          <div class="ai-actions">
            <button type="button" class="btn small primary" id="aiAccept">Use as summary</button>
            <button type="button" class="btn small" id="aiCopy">Copy text</button>
            <button type="button" class="btn small" id="aiReject">Reject</button>
          </div></div>`);
        $("aiAccept").addEventListener("click", () => {
          const before = s.summary;
          aiUndo = () => { s.summary = before; renderEditor(); renderPreview(); save(); };
          s.summary = after; renderEditor(); renderPreview(); save();
          aiShowResult(undoHtml("Summary updated."));
          bindUndo();
        });
        $("aiCopy").addEventListener("click", async () => {
          try { await navigator.clipboard.writeText(after); toast("Copied"); }
          catch (e) { toast("Copy failed — select the text manually."); }
        });
        $("aiReject").addEventListener("click", () => aiShowResult(""));
        return;
      }
    } catch (err) {
      aiError(err);
    }
  }
  function needsInfoHtml(result) {
    if (!result.needsInfo || !result.needsInfo.length) return "";
    return `<p style="margin-top:10px"><strong>The AI needs from you:</strong></p>
      <ul style="padding-left:20px">${result.needsInfo.map(q => `<li>${esc(q)}</li>`).join("")}</ul>`;
  }
  function undoHtml(msg) {
    return `<div class="ai-result"><p>${esc(msg)}</p>
      <div class="ai-actions"><button type="button" class="btn small" id="aiUndo">Undo</button></div></div>`;
  }
  function bindUndo() {
    const b = $("aiUndo");
    if (b) b.addEventListener("click", () => {
      if (aiUndo) { const fn = aiUndo; aiUndo = null; fn(); toast("Undone."); }
    });
  }
  function bindAiButtons(scope) {
    (scope || document).querySelectorAll("[data-ai]").forEach(b => {
      if (b.dataset.aiBound) return;
      b.dataset.aiBound = "1";
      b.addEventListener("click", () => {
        if (!window.AbsloAI || !window.AbsloAI.configured()) {
          toast("AI help is not switched on yet — everything else works free.");
          openAiDialog("AI help", []);
          return;
        }
        openAiDialog(b.dataset.ai === "skills" ? "Suggest skills" : "Compare with job description", []);
        runAi(b.dataset.ai);
      });
    });
  }

  /* ---------- downloads ---------- */
  function downloadBlob(blob, filename) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  function printCv() {
    if (!s.personal.name.trim()) {
      toast("Add your name first, then download.");
      const el = document.querySelector('[data-bind="personal.name"]');
      if (el) { el.scrollIntoView({ behavior: "smooth" }); el.focus(); }
      return false;
    }
    let style = document.getElementById("printPageSize");
    if (!style) {
      style = document.createElement("style");
      style.id = "printPageSize";
      document.head.appendChild(style);
    }
    style.textContent = "@media print { @page { size: " +
      (s.pageSize === "Letter" ? "Letter" : "A4") + "; margin: 0; } }";
    const oldTitle = document.title;
    document.title = C.fileBaseName(s);
    const urdu = C.hasUrdu(JSON.stringify(s));
    if (urdu && !confirm("Your CV contains Urdu-script text. It should print correctly, " +
      "but please check the PDF carefully after saving — some portals handle Urdu poorly. Continue?")) {
      document.title = oldTitle;
      return false;
    }
    toast("Choose Save as PDF · " + s.pageSize + " · Background graphics ON");
    setTimeout(() => { window.print(); document.title = oldTitle; }, 450);
    return true;
  }

  /* ---------- checker UI ---------- */
  function runChecker() {
    const items = C.checkCV(s, pageInfo());
    const order = { bad: 0, warn: 1, ok: 2 };
    items.sort((a, b) => order[a.level] - order[b.level]);
    const bad = items.filter(i => i.level === "bad").length;
    const warn = items.filter(i => i.level === "warn").length;
    $("checkResults").innerHTML =
      `<p style="margin-bottom:12px"><strong>${bad ? bad + " must-fix, " : ""}${warn} suggestion(s).</strong>
       No score — just the list, most important first.</p>
       <ul class="check-list">${items.map(i => `
        <li class="${i.level}"><span class="mark" aria-hidden="true">${i.level === "ok" ? "✓" : i.level === "warn" ? "!" : "×"}</span>
          <p>${esc(i.text)}${i.detail ? `<small>${esc(i.detail)}</small>` : ""}</p>
          ${i.level !== "ok" && i.target
            ? `<button type="button" class="mini-btn" data-jump="${esc(i.target)}">Fix</button>` : ""}
        </li>`).join("")}</ul>`;
    $("checkResults").querySelectorAll("[data-jump]").forEach(b =>
      b.addEventListener("click", () => jumpTo(b.dataset.jump)));
  }
  function jumpTo(target) {
    const stepMap = { personal: 0, summary: 1, experience: 2, education: 3,
      skills: 4, projects: 5, design: 7 };
    if (target in stepMap) step = stepMap[target];
    else if (OPTIONAL_SECTIONS.includes(target)) {
      step = 6;
      if (!sectionVisible(target)) s.addedSections = [...(s.addedSections || []), target];
    }
    renderEditor(); renderPreview();
    const map = { personal: "panel-personal", summary: "panel-summary", design: "panel-design",
      experience: "panel-experience", education: "panel-education", skills: "panel-skills" };
    const el = document.getElementById(map[target] || ("panel-" + target));
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    const first = el.querySelector("input, textarea, select");
    if (first) setTimeout(() => first.focus(), 450);
  }

  /* ---------- photo crop ---------- */
  let cropImg = null, cropState = { x: 0, y: 0, zoom: 1, dragging: false, lastX: 0, lastY: 0 };
  function drawCrop() {
    const canvas = $("cropCanvas");
    if (!canvas || !cropImg) return;
    const ctx = canvas.getContext("2d");
    const size = canvas.width;
    ctx.fillStyle = "#888"; ctx.fillRect(0, 0, size, size);
    const base = Math.max(size / cropImg.width, size / cropImg.height) * cropState.zoom;
    const w = cropImg.width * base, h = cropImg.height * base;
    const x = (size - w) / 2 + cropState.x, y = (size - h) / 2 + cropState.y;
    ctx.drawImage(cropImg, x, y, w, h);
    ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2 - 4, 0, Math.PI * 2); ctx.stroke();
    cropState._draw = { x, y, w, h, base };
  }
  function openCrop(src) {
    const img = new Image();
    img.onload = () => {
      cropImg = img;
      cropState = { x: 0, y: 0, zoom: 1, dragging: false, lastX: 0, lastY: 0 };
      $("cropZoom").value = "1";
      $("cropBox").hidden = false;
      drawCrop();
    };
    img.onerror = () => toast("That image could not be read. Try a JPG or PNG.");
    img.src = src;
  }

  /* ---------- bind editor events ---------- */
  function bindEditor() {
    const col = $("editorCol");
    col.querySelectorAll("[data-bind]").forEach(inp => {
      const bind = inp.dataset.bind;
      const evt = inp.type === "checkbox" || inp.tagName === "SELECT" ? "change" : "input";
      inp.addEventListener(evt, () => {
        const value = inp.type === "checkbox" ? inp.checked : inp.value;
        /* list paths look like lists.experience.0.title */
        const parts = bind.split(".");
        if (parts[0] === "lists") {
          const item = s.lists[parts[1]][Number(parts[2])];
          if (item) item[parts[3]] = value;
        } else setByPath(s, bind, value);
        validateField(bind, String(value));
        if (bind.endsWith(".eduCountry")) { renderEditor(); renderPreview(); save(); return; }
        update();
      });
      validateField(bind, inp.type === "checkbox" ? "" : inp.value);
    });
    col.querySelectorAll("[data-add]").forEach(b => b.addEventListener("click", () => {
      const list = b.dataset.add;
      s.lists[list].push(C.blankItem(list));
      renderEditor(); renderPreview(); save();
      const panel = $("panel-" + list);
      if (panel) panel.scrollIntoView({ behavior: "smooth", block: "start" });
    }));
    col.querySelectorAll("[data-act]").forEach(b => b.addEventListener("click", () => {
      const list = b.dataset.list, idx = Number(b.dataset.idx), act = b.dataset.act;
      const arr = s.lists[list];
      if (act === "del") {
        const removed = arr.splice(idx, 1)[0];
        renderEditor(); renderPreview(); save();
        if (window.absloToast) window.absloToast("Deleted.", "Undo", () => {
          arr.splice(Math.min(idx, arr.length), 0, removed);
          renderEditor(); renderPreview(); save();
        });
        return;
      }
      else if (act === "dup") {
        const copy = JSON.parse(JSON.stringify(arr[idx])); copy.id = C.uid();
        arr.splice(idx + 1, 0, copy);
      } else if (act === "up" && idx > 0) [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
      else if (act === "down" && idx < arr.length - 1) [arr[idx + 1], arr[idx]] = [arr[idx], arr[idx + 1]];
      renderEditor(); renderPreview(); save();
    }));
    /* drag reorder */
    let dragKey = null;
    col.querySelectorAll("[data-item]").forEach(card => {
      card.addEventListener("dragstart", e => {
        if (e.target.closest("input,textarea,select,button")) { e.preventDefault(); return; }
        dragKey = card.dataset.item;
      });
      card.addEventListener("dragover", e => { if (dragKey) e.preventDefault(); });
      card.addEventListener("drop", e => {
        e.preventDefault();
        if (!dragKey || dragKey === card.dataset.item) return;
        const [listA, idxA] = dragKey.split(":");
        const [listB, idxB] = card.dataset.item.split(":");
        if (listA !== listB) return;
        const arr = s.lists[listA];
        const [moved] = arr.splice(Number(idxA), 1);
        arr.splice(Number(idxB), 0, moved);
        dragKey = null;
        renderEditor(); renderPreview(); save();
      });
    });
    col.querySelectorAll("[data-tpl]").forEach(b => b.addEventListener("click", () => {
      const tpl = C.TEMPLATES.find(t => t.id === b.dataset.tpl);
      s.template = tpl.id; s.accent = tpl.accent; s.accentDark = tpl.dark;
      renderEditor(); renderPreview(); save();
      toast(tpl.name + " template applied — your data is unchanged.");
    }));
    const on = (id, evt, fn) => { const el = $(id); if (el) el.addEventListener(evt, fn); };
    /* ---- global / country / i18n ---- */
    on("targetCountry", "change", e => {
      s.targetCountry = e.target.value;
      if (G && s.targetCountry) {
        const pr = G.profileFor(s.targetCountry);
        s.pageSize = pr.paper; /* recommendation; manual override in Design */
        toast(pr.label + " guidance applied — paper set to " + pr.paper + " (changeable in Design).");
      }
      renderEditor(); renderPreview(); save();
    });
    on("residenceCountry", "change", e => { s.residenceCountry = e.target.value; save(); });
    on("uiLang", "change", e => {
      s.uiLang = e.target.value;
      const lang = G && G.I18N[s.uiLang];
      document.documentElement.lang = s.uiLang;
      document.documentElement.dir = lang ? lang.dir : "ltr";
      renderEditor(); renderPreview(); save();
    });
    on("refsPublic", "change", e => { s.referencesPublic = e.target.checked; update(); });
    col.querySelectorAll("[data-addskill]").forEach(b => b.addEventListener("click", () => {
      s.lists.skills.push(Object.assign(C.blankItem("skills"), { name: b.dataset.addskill }));
      renderEditor(); renderPreview(); save();
    }));
    on("btnJdMatch", "click", () => {
      const jd = ($("jdText") || {}).value || "";
      const out = $("jdResults"); if (!out) return;
      if (!jd.trim()) { out.innerHTML = '<p class="hint">Paste a job description first.</p>'; return; }
      const r = G.matchJobDescription(C.cvPlainText(s), jd);
      out.innerHTML = `<p><strong>Recognised skill-term coverage: ${r.coverage === null ? "no recognised terms found" : r.coverage + "%"}</strong></p>
        <p class="hint">${esc(r.note)}</p>
        <p><strong>Already in your CV:</strong> ${esc(r.present.join(", ") || "none of the recognised terms")}</p>
        <p><strong>In the job ad, not in your CV:</strong> ${esc(r.missing.join(", ") || "none")}</p>
        <p class="hint">Add a missing skill only if you truly have it, and explain where you used it.</p>
        <p><strong>Top job-ad keywords:</strong> ${r.keywords.map(k =>
          esc(k.word) + (k.inCv ? " ✓" : "")).join(", ")}</p>`;
    });
    on("btnJdDuplicate", "click", () => {
      const copy = C.normalizeCV(JSON.parse(JSON.stringify(s)));
      copy.id = C.uid(); copy.label = (s.label || "My CV") + " — tailored";
      store.cvs.push(copy); store.activeId = copy.id; s = copy;
      renderEditor(); renderPreview(); save();
      toast("Tailored copy created. Edit it for this job; your original is unchanged.");
    });
    on("btnSummaryDraft", "click", () => {
      const level = $("sumLevel").value, years = $("sumYears").value.trim();
      const strengths = $("sumStrengths").value.trim(), result = $("sumResult").value.trim();
      const title = s.personal.title.trim();
      let draft = (title ? title : level) +
        (years ? " with " + years + " years of experience" : "") + ".";
      if (strengths) draft += " Strongest skills: " + strengths + ".";
      if (result) draft += " Proven result: " + result + ".";
      s.summary = draft;
      renderEditor(); renderPreview(); save();
      toast("Draft summary added from your answers — edit it in your own words.");
    });
    on("btnAchDraft", "click", () => {
      const parts = ["achAction", "achTask", "achResult", "achImpact"]
        .map(id => ($(id) || {}).value.trim()).filter(Boolean);
      const out = $("achOut");
      if (out) out.textContent = parts.length
        ? "Draft bullet: " + parts.join(" ") + " — paste it into Achievements and edit."
        : "Fill at least Action + Task + Result.";
    });
    on("btnMasterCopy", "click", () => {
      const copy = C.normalizeCV(JSON.parse(JSON.stringify(s)));
      copy.id = C.uid(); copy.label = (s.label || "My CV") + " — copy";
      store.cvs.push(copy); store.activeId = copy.id; s = copy;
      renderEditor(); renderPreview(); save();
      toast("Tailored copy created from your master profile.");
    });
    on("btnCompare", "click", () => {
      const sel = $("compareSelect"), out = $("compareResults");
      if (!sel || !sel.value || !out) return;
      const other = store.cvs.find(c => c.id === sel.value);
      if (!other) return;
      const d = G.diffLines(C.cvPlainText(s), C.cvPlainText(C.normalizeCV(other)));
      out.innerHTML = `<p class="hint">${d.common} identical lines.</p>
        <p><strong>Only in this CV:</strong></p><ul>${d.onlyA.slice(0, 30).map(x => `<li>${esc(x)}</li>`).join("") || "<li>—</li>"}</ul>
        <p><strong>Only in ${esc(other.label)}:</strong></p><ul>${d.onlyB.slice(0, 30).map(x => `<li>${esc(x)}</li>`).join("") || "<li>—</li>"}</ul>`;
    });

    /* ---- AI Custom Made template (dropdowns only, no free prompt) ---- */
    ["industry", "style", "colourTheme", "layout", "photo", "level"].forEach(k => {
      on("aiTpl_" + k, "change", e => { aiTplChoice[k] = e.target.value; });
    });
    const tplTurnstile = $("aiTplTurnstile");
    if (tplTurnstile && window.AbsloAI && window.AbsloAI.configured())
      window.AbsloAI.loadTurnstile(tplTurnstile);
    const applyDesign = (design, source, note) => {
      const d = C.applyCustomDesign(s, Object.assign({}, design, { source }));
      if (aiTplChoice.photo === "on" && d.photoShape !== "none") s.showPhoto = true;
      if (aiTplChoice.photo === "off") s.showPhoto = false;
      aiTplStatus = `<p class="hint"><strong>${esc(d.name)}</strong> lag gaya — ${note}
        Preview mein dekho, pasand na aaye to dobara generate karo ya colours manually badlo.
        PDF/DOCX download bhi isi design mein hoga.</p>`;
      renderEditor(); renderPreview(); save();
      toast(d.name + " template lag gaya.");
    };
    const showVariants = (designs, source, note) => {
      aiTplVariants = designs.slice(0, 3).map(d => ({
        design: C.validateCustomDesign(d, source), source }));
      aiTplStatus = `<p class="hint"><strong>${aiTplVariants.length} design tayyar hain</strong> — ${note}
        Jo pasand aaye us ke neeche “Ye design lagao” dabao.</p>`;
      renderEditor(); renderPreview(); save();
    };
    col.querySelectorAll("[data-pick-variant]").forEach(b =>
      b.addEventListener("click", () => {
        const v = aiTplVariants[Number(b.dataset.pickVariant)];
        if (v) applyDesign(v.design, v.source,
          v.source === "ai" ? "AI design tum ne choose kiya hai." : "ye local preset hai, AI nahi.");
      }));
    on("btnPresetTemplate", "click", () => {
      showVariants(C.presetDesignsFromChoices(aiTplChoice), "preset",
        "ye local presets hain, AI nahi (bina internet/AI ke kaam karte hain).");
    });
    on("btnUseCustom", "click", () => {
      if (s.customDesign) { C.applyCustomDesign(s, s.customDesign); renderEditor(); renderPreview(); save(); }
    });
    on("btnAiTemplate", "click", async () => {
      const btn = $("btnAiTemplate"), status = $("aiTplStatus");
      if (!window.AbsloAI || !window.AbsloAI.configured()) {
        aiTplStatus = `<div class="ai-off"><strong>AI abhi on nahi hai.</strong>
          <p>Preset style lagao wala button bina AI ke 3 design de dega.</p></div>`;
        if (status) status.innerHTML = aiTplStatus;
        return;
      }
      btn.disabled = true; btn.textContent = "AI design bana raha hai…";
      try {
        const { designs } = await window.AbsloAI.requestTemplateDesign(s, aiTplChoice);
        showVariants(designs, "ai", "AI ne tumhari dropdown choices se design banaye hain.");
      } catch (err) {
        const unknownTask = err && (err.code === "bad_request" || /unknown.*task/i.test(err.message || ""));
        aiTplStatus = unknownTask
          ? `<div class="ai-off"><strong>AI template abhi setup update mangta hai.</strong>
             <p>Server (Cloudflare Worker) par naya code paste karna baqi hai, is liye AI design
             abhi nahi ban saka. Tab tak neeche wala preset tumhari choices se design laga dega —
             ye preset hai, AI nahi.</p>
             <button type="button" class="btn soft" id="btnPresetFallback">Preset style lagao</button></div>`
          : `<div class="ai-off"><strong>AI design nahi ban saka.</strong>
             <p>${esc(err.message || "Dobara try karo.")}</p>
             <button type="button" class="btn soft" id="btnPresetFallback">Preset style lagao (bina AI)</button></div>`;
        if (status) {
          status.innerHTML = aiTplStatus;
          const fb = $("btnPresetFallback");
          if (fb) fb.addEventListener("click", () =>
            showVariants(C.presetDesignsFromChoices(aiTplChoice), "preset",
              "ye local presets hain, AI nahi."));
        }
      } finally {
        const b2 = $("btnAiTemplate");
        if (b2) { b2.disabled = false; }
      }
    });
    /* manual tweak of custom design */
    const tweak = patch => {
      if (!s.customDesign) return;
      C.applyCustomDesign(s, Object.assign({}, s.customDesign, patch));
      renderPreview(); save();
    };
    on("cdAccent", "input", e => tweak({ accent: e.target.value }));
    on("cdHeading", "input", e => tweak({ headingColor: e.target.value }));
    on("cdLayout", "change", e => {
      tweak({ layout: e.target.value, sidebar: e.target.value.startsWith("sidebar") });
      renderEditor(); renderPreview(); save();
    });
    on("cdPhotoShape", "change", e => {
      tweak({ photoShape: e.target.value });
      if (e.target.value !== "none") s.showPhoto = true;
      renderEditor(); renderPreview(); save();
    });
    on("fontSelect", "change", e => { s.font = e.target.value; update(); });
    on("pageSelect", "change", e => {
      s.pageSize = e.target.value;
      $("pdfPaper").textContent = s.pageSize;
      renderPreview(); save();
    });
    on("fontSize", "input", e => { s.fontSize = Number(e.target.value); update(); });
    on("spacing", "input", e => { s.spacing = Number(e.target.value); update(); });
    on("margin", "input", e => { s.margin = Number(e.target.value); update(); });
    on("showPhoto", "change", e => { s.showPhoto = e.target.checked; update(); });
    on("showExtra", "change", e => {
      s.showExtra = e.target.checked;
      $("extraFields").hidden = !s.showExtra;
      if (s.showExtra) s.hiddenSections = s.hiddenSections.filter(x => x !== "personalExtra");
      renderSectionRows(); update();
    });
    on("refsOnRequest", "change", e => { s.referencesOnRequest = e.target.checked; update(); });

    /* CV switcher */
    on("cvSelect", "change", e => {
      store.activeId = e.target.value;
      s = C.activeCV(store);
      renderEditor(); renderPreview(); save();
    });
    on("btnNewCv", "click", () => {
      const cv = C.blankCV("CV " + (store.cvs.length + 1));
      store.cvs.push(cv); store.activeId = cv.id; s = cv;
      renderEditor(); renderPreview(); save();
      toast("New blank CV created.");
    });
    on("btnDupCv", "click", () => {
      const copy = C.normalizeCV(JSON.parse(JSON.stringify(s)));
      copy.id = C.uid(); copy.label = s.label + " (copy)";
      store.cvs.push(copy); store.activeId = copy.id; s = copy;
      renderEditor(); renderPreview(); save();
      toast("CV duplicated — tailor the copy for the next job.");
    });
    on("btnRenameCv", "click", () => {
      const name = prompt("Rename this CV:", s.label);
      if (name && name.trim()) { s.label = name.trim(); renderEditor(); save(); }
    });
    on("btnDeleteCv", "click", () => {
      if (store.cvs.length === 1) { toast("This is your only CV. Use Delete all my data to remove everything."); return; }
      const removedCv = s, removedAt = store.cvs.indexOf(s);
      store.cvs = store.cvs.filter(c => c.id !== s.id);
      store.activeId = store.cvs[0].id; s = store.cvs[0];
      renderEditor(); renderPreview(); save();
      if (window.absloToast) window.absloToast("CV deleted.", "Undo", () => {
        store.cvs.splice(Math.min(removedAt, store.cvs.length), 0, removedCv);
        store.activeId = removedCv.id; s = removedCv;
        renderEditor(); renderPreview(); save();
      });
    });
    on("btnLoadSample", "click", () => {
      if (!confirm("Replace this CV with the fictional sample? Your current CV data in this slot will be lost.")) return;
      const sample = C.sampleCV();
      sample.id = s.id; sample.label = s.label;
      Object.assign(s, sample);
      renderEditor(); renderPreview(); save();
    });
    on("btnAddCustom", "click", () => {
      const c = { id: C.uid(), title: "Custom Section",
        items: [{ id: C.uid(), heading: "", sub: "", dates: "", desc: "" }] };
      s.custom.push(c);
      s.sectionsOrder.push("custom:" + c.id);
      renderEditor(); renderPreview(); save();
    });

    /* photo */
    on("photoInput", "change", e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => openCrop(reader.result);
      reader.readAsDataURL(file);
    });
    on("btnCropPhoto", "click", () => { if (s.personal.photo) openCrop(s.personal.photo); });
    on("btnRemovePhoto", "click", () => {
      s.personal.photo = ""; renderEditor(); renderPreview(); save();
    });
    on("cropZoom", "input", e => { cropState.zoom = Number(e.target.value); drawCrop(); });
    const canvas = $("cropCanvas");
    if (canvas) {
      const pos = e => {
        const r = canvas.getBoundingClientRect();
        const t = e.touches ? e.touches[0] : e;
        return { x: (t.clientX - r.left) * (canvas.width / r.width),
                 y: (t.clientY - r.top) * (canvas.height / r.height) };
      };
      canvas.addEventListener("pointerdown", e => {
        cropState.dragging = true;
        const p = pos(e); cropState.lastX = p.x; cropState.lastY = p.y;
        canvas.setPointerCapture(e.pointerId);
      });
      canvas.addEventListener("pointermove", e => {
        if (!cropState.dragging) return;
        const p = pos(e);
        cropState.x += p.x - cropState.lastX;
        cropState.y += p.y - cropState.lastY;
        cropState.lastX = p.x; cropState.lastY = p.y;
        drawCrop();
      });
      canvas.addEventListener("pointerup", () => { cropState.dragging = false; });
    }
    on("btnApplyCrop", "click", () => {
      const canvasEl = $("cropCanvas");
      if (!canvasEl || !cropImg) return;
      const out = document.createElement("canvas");
      out.width = out.height = 480;
      const ctx = out.getContext("2d");
      const d = cropState._draw;
      ctx.drawImage(cropImg, d.x, d.y, d.w, d.h);
      s.personal.photo = out.toDataURL("image/jpeg", 0.88);
      renderEditor(); renderPreview(); save();
      toast("Photo updated");
    });
    on("btnCancelCrop", "click", () => { $("cropBox").hidden = true; });
    on("sigInput", "change", e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => { s.signature = reader.result; renderEditor(); renderPreview(); save(); };
      reader.readAsDataURL(file);
    });
    on("btnRemoveSig", "click", () => { s.signature = ""; renderEditor(); renderPreview(); save(); });

    /* import */
    on("btnImportFile", "click", () => $("importFile").click());
    on("importFile", "change", async e => {
      const file = e.target.files[0];
      e.target.value = "";
      if (!file) return;
      toast("Reading " + file.name + " in your browser…");
      try {
        const buf = await file.arrayBuffer();
        const text = /\.pdf$/i.test(file.name)
          ? await C.extractPdfText(buf)
          : await C.extractDocxText(buf);
        applyImported(text);
      } catch (err) {
        toast(err.message || "Could not read that file.");
      }
    });
    on("btnImportText", "click", () => {
      const dlg = document.createElement("dialog");
      dlg.className = "modal";
      dlg.innerHTML = `<div class="modal-body"><h2>Paste your old CV text</h2>
        <p>We fill what we can find — name, contact, skills, experience. Check and correct everything after.</p>
        <textarea id="pasteCvText" style="min-height:220px" placeholder="Paste CV text here…"></textarea>
        <div class="modal-actions">
          <button type="button" class="btn" id="pasteCancel">Cancel</button>
          <button type="button" class="btn primary" id="pasteGo">Import</button>
        </div></div>`;
      document.body.appendChild(dlg);
      dlg.querySelector("#pasteCancel").addEventListener("click", () => { dlg.close(); dlg.remove(); });
      dlg.querySelector("#pasteGo").addEventListener("click", () => {
        const text = dlg.querySelector("#pasteCvText").value;
        dlg.close(); dlg.remove();
        if (text.trim().length < 40) { toast("Paste a bit more text first."); return; }
        applyImported(text);
      });
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    });
    function applyImported(text) {
      const imported = C.normalizeCV(C.parseCvText(text));
      store.cvs.push(imported);
      store.activeId = imported.id;
      s = imported;
      renderEditor(); renderPreview(); save();
      toast("Imported as a new CV — now check and correct every field.");
    }

    /* backup / delete */
    on("btnExport", "click", () => {
      downloadBlob(new Blob([JSON.stringify(store, null, 2)], { type: "application/json" }),
        "abslocv-backup.json");
      toast("Backup downloaded");
    });
    on("importJson", "change", async e => {
      const file = e.target.files[0];
      e.target.value = "";
      if (!file) return;
      try {
        const data = JSON.parse(await file.text());
        if (data && Array.isArray(data.cvs) && data.cvs.length) {
          store = data;
          store.cvs = store.cvs.map(C.normalizeCV);
          if (!store.cvs.find(c => c.id === store.activeId)) store.activeId = store.cvs[0].id;
          s = C.activeCV(store);
        } else if (data && data.personal) {
          const cv = C.normalizeCV(data);
          store.cvs.push(cv); store.activeId = cv.id; s = cv;
        } else throw new Error("bad backup");
        renderEditor(); renderPreview(); save();
        toast("Backup imported");
      } catch (err) {
        toast("That backup file is not valid. Choose an AbsloCV .json backup.");
      }
    });
    on("btnDeleteAll", "click", () => {
      if (!confirm("Delete ALL your CVs and data from this browser? This cannot be undone.")) return;
      if (!confirm("Are you sure? Export a backup first if you might need this data.")) return;
      try {
        localStorage.removeItem(CFG.storageKey || "abslocv-v2");
        localStorage.removeItem("abslocv-v1");
        localStorage.removeItem("abslocv-ai-consent-v1");
      } catch (e) {}
      store = C.loadStore();
      store.cvs = store.cvs.map(C.normalizeCV);
      s = C.activeCV(store);
      step = 0; startDismissed = false;
      renderEditor(); renderPreview(); save();
      toast("All your data was deleted from this browser.");
    });

    /* checker + download */
    on("btnRunCheck", "click", runChecker);
    on("btnPdf", "click", () => { store.downloads = (store.downloads || 0) + 1; save(); printCv(); });
    on("btnPrint", "click", printCv);
    on("btnDocx", "click", () => {
      if (!s.personal.name.trim()) { toast("Add your name first, then download."); return; }
      store.downloads = (store.downloads || 0) + 1; save(); downloadBlob(C.buildDocx(s), C.fileBaseName(s) + ".docx");
      toast("DOCX downloaded");
    });
    on("btnTxt", "click", () => {
      downloadBlob(new Blob([C.cvPlainText(s)], { type: "text/plain;charset=utf-8" }),
        C.fileBaseName(s) + ".txt");
      toast("TXT downloaded");
    });

    /* step navigation */
    const layout = $("builderLayout");
    col.querySelectorAll("[data-gostep]").forEach(b =>
      b.addEventListener("click", () => goStep(Number(b.dataset.gostep))));
    on("btnBack", "click", () => goStep(step - 1));
    on("btnNext", "click", () => goStep(step + 1));
    on("btnNextDownload", "click", printCv);
    on("tabPreview", "click", () => {
      $("builderLayout").dataset.view = "preview"; fitPreview();
      const t = $("tabPreview"); if (t) t.classList.add("active");
      const e = $("tabEdit"); if (e) e.classList.remove("active");
    });
    on("tabEdit", "click", () => { $("builderLayout").dataset.view = "edit"; });
    on("btnPreviewToggle", "click", () => {
      const toPreview = layout.dataset.view !== "preview";
      layout.dataset.view = toPreview ? "preview" : "edit";
      $("btnPreviewToggle").textContent = toPreview ? "Edit" : "Preview";
      if (toPreview) fitPreview();
    });
    /* start choices */
    on("btnStartNew", "click", () => {
      startDismissed = true; renderEditor(); renderPreview();
      const el = document.querySelector('[data-bind="personal.name"]');
      if (el) el.focus();
    });
    on("btnStartUpload", "click", () => { const f = $("importFile"); if (f) f.click(); });
    on("btnStartSample", "click", () => { const b = $("btnLoadSample"); if (b) b.click(); });
    /* add optional section */
    col.querySelectorAll("[data-addsection]").forEach(b =>
      b.addEventListener("click", () => {
        const id = b.dataset.addsection;
        s.addedSections = [...new Set([...(s.addedSections || []), id])];
        if (!s.lists[id].length && id !== "references") s.lists[id].push(C.blankItem(id));
        renderEditor(); renderPreview(); save();
        const panel = $("panel-" + id);
        if (panel) panel.scrollIntoView({ behavior: "smooth", block: "start" });
      }));
    /* one Improve button per text box */
    col.querySelectorAll("[data-improve]").forEach(b =>
      b.addEventListener("click", () => openImprove(b.dataset.improve)));
    bindAiButtons(col);
  }

  /* template chosen from gallery via ?template=id */
  const params = new URLSearchParams(location.search);
  if (params.get("blank") === "custom") {
    if (!isBlankCv()) {
      const cv = C.blankCV("Custom Made CV");
      store.cvs.push(cv); store.activeId = cv.id; s = cv;
    } else if (s.label === "My CV") s.label = "Custom Made CV";
  }
  if (params.get("blank") === "custom" && !s.customDesign) step = 7; /* Design: AI template panel */
  const wanted = params.get("template");
  if (wanted && C.TEMPLATES.some(t => t.id === wanted) && s.template !== wanted) {
    const tpl = C.TEMPLATES.find(t => t.id === wanted);
    s.template = tpl.id; s.accent = tpl.accent; s.accentDark = tpl.dark;
  }
  const previewPdfBtn = $("btnPreviewPdf");
  const topDl = $("btnTopDownload");
  if (topDl) topDl.addEventListener("click", () => goStep(STEPS.length - 1));
  const zoomIn = $("zoomIn"), zoomOut = $("zoomOut");
  if (zoomIn) zoomIn.addEventListener("click", () => {
    zoomFactor = Math.min(2.2, +(zoomFactor + 0.2).toFixed(2)); fitPreview(); });
  if (zoomOut) zoomOut.addEventListener("click", () => {
    zoomFactor = Math.max(0.6, +(zoomFactor - 0.2).toFixed(2)); fitPreview(); });
  if (previewPdfBtn) previewPdfBtn.addEventListener("click", printCv);
  renderEditor();
  renderPreview();
  save();
  /* expose for checker page / tests */
  window.AbsloBuilder = { getStore: () => store, getCV: () => s, runChecker, printCv,
    goStep, getStep: () => step };
})();
