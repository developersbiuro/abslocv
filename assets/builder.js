/* AbsloCV builder UI. All data stays in this browser (localStorage). */
(function () {
  "use strict";
  const C = window.AbsloCV, CFG = window.ABSLOCV_CONFIG || {};
  const esc = C.esc;
  let store = C.loadStore();
  store.cvs = store.cvs.map(C.normalizeCV);
  let s = C.activeCV(store);
  const $ = id => document.getElementById(id);
  const toast = m => window.absloToast && window.absloToast(m);

  function save() {
    const ok = C.saveStore(store);
    const el = $("saveState");
    if (el) el.textContent = ok ? "Saved on this device ✓" :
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
      ? s.pageSize + " · fits on 1 page ✓ · updates as you type"
      : s.pageSize + " · currently " + info.pages + " pages — 1–2 pages is ideal";
  }
  function fitPreview() {
    const wrap = $("cvScaleWrap"), scaler = $("cvScaler");
    const cv = scaler.querySelector(".cv");
    if (!cv || !wrap.parentElement) return;
    const avail = wrap.parentElement.clientWidth;
    const w = s.pageSize === "Letter" ? 816 : 794;
    const scale = Math.min(1, avail / w);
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
      return `<div class="field"><label for="${id}">${esc(label)}</label>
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
      if (kind === "level") return field(label, bind, item[f], { select: ["", ...C.EDU_LEVELS] });
      if (kind === "skillcat") return field(label, bind, item[f], { select: ["", "Technical", "Soft", "Tools"] });
      if (kind === "skilllevel") return field(label, bind, item[f], { select: ["", "Beginner", "Intermediate", "Advanced", "Expert"] });
      if (kind === "langlevel") return field(label, bind, item[f], { select: ["", "Basic", "Conversational", "Professional", "Fluent", "Native"] });
      return field(label, bind, item[f]);
    }).join("");
    const title = item.title || item.name || item.degree || (LIST_TITLES[list] + " " + (idx + 1));
    return `<div class="item-card" draggable="true" data-item="${list}:${idx}">
      <div class="item-head"><b>${esc(title)}</b>
        <div class="item-tools">
          <button type="button" class="mini-btn" data-act="up" data-list="${list}" data-idx="${idx}" aria-label="Move up">↑</button>
          <button type="button" class="mini-btn" data-act="down" data-list="${list}" data-idx="${idx}" aria-label="Move down">↓</button>
          <button type="button" class="mini-btn" data-act="dup" data-list="${list}" data-idx="${idx}">Duplicate</button>
          <button type="button" class="mini-btn danger" data-act="del" data-list="${list}" data-idx="${idx}">Delete</button>
        </div></div>${fields}</div>`;
  }
  function listPanel(list, open) {
    const items = s.lists[list];
    return `<details class="panel" id="panel-${list}" ${open ? "open" : ""}>
      <summary>${esc(LIST_TITLES[list])}${items.length ? ` (${items.length})` : ""}</summary>
      <div class="body">
        <div data-listwrap="${list}">${items.map((it, i) => itemHtml(list, it, i)).join("") ||
          `<p class="hint">Nothing added yet — this section stays hidden on the CV until you add something.</p>`}</div>
        <button type="button" class="add-btn" data-add="${list}">+ Add ${esc(LIST_TITLES[list].replace(/s$/, "").toLowerCase())}</button>
      </div></details>`;
  }

  function renderEditor() {
    const p = s.personal, e = s.extra;
    const tpl = C.TEMPLATES.find(t => t.id === s.template) || C.TEMPLATES[2];
    $("editorCol").innerHTML = `
    <div class="tabs">
      <button type="button" id="tabEdit" class="active">Edit details</button>
      <button type="button" id="tabPreview">Preview</button>
    </div>
    <div class="stepbar" aria-label="Steps">
      <span><b>1</b> Template</span><span><b>2</b> Fill form</span>
      <span><b>3</b> AI improve (optional)</span><span><b>4</b> Check</span><span><b>5</b> Download</span>
    </div>

    <section class="panel">
      <h2>Your CVs</h2>
      <p class="hint">Make a different CV for each job. Everything auto-saves in this browser only.
      <span id="saveState"></span></p>
      <div class="cv-switcher">
        <select id="cvSelect" aria-label="Choose CV">${store.cvs.map(c =>
          `<option value="${esc(c.id)}" ${c.id === s.id ? "selected" : ""}>${esc(c.label)}</option>`).join("")}</select>
        <button type="button" class="btn small soft" id="btnNewCv">New</button>
        <button type="button" class="btn small soft" id="btnDupCv">Duplicate</button>
        <button type="button" class="btn small soft" id="btnRenameCv">Rename</button>
        <button type="button" class="btn small danger-soft" id="btnDeleteCv">Delete</button>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <button type="button" class="btn small" id="btnLoadSample">Load sample</button>
        <button type="button" class="btn small" id="btnImportFile">Import old CV (PDF/DOCX)</button>
        <button type="button" class="btn small" id="btnImportText">Paste CV text</button>
        <input type="file" id="importFile" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden>
      </div>
      <p class="hint" style="margin-top:10px">Import reads the file in your browser and fills what it can find.
      Always check and correct the result — no importer is perfect.</p>
    </section>

    <section class="panel" id="panel-design">
      <h2>Step 1 — Template &amp; design</h2>
      <p class="hint">Change template any time — your data stays. <a href="/templates/">See full-size previews</a>.
      Applying on job portals? Pick an ATS template.</p>
      <div class="tpl-mini-grid">${C.TEMPLATES.map(t =>
        `<button type="button" class="tpl-mini ${t.id === s.template ? "active" : ""}" data-tpl="${t.id}"
          title="${esc(t.desc)}">${esc(t.name)}${t.ats ? " ✓ATS" : ""}</button>`).join("")}</div>
      <p class="hint" id="tplDesc" style="margin-top:10px">${esc(tpl.desc)}</p>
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
    </section>

    <details class="panel" id="panel-personal" open>
      <summary>Step 2 — Personal details</summary>
      <div class="body">
        <div class="photo-row field">
          <div class="photo-preview" id="photoPreview">${p.photo ? `<img src="${esc(p.photo)}" alt="">` : esc(C.renderCV ? (p.name || "?").trim().split(/\s+/).slice(0,2).map(w=>w[0]||"").join("").toUpperCase() || "?" : "?")}</div>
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
          ${field("City", "personal.city", p.city)}
        </div>
        <div class="row2">
          ${field("Country", "personal.country", p.country)}
          ${field("Full address (optional)", "personal.address", p.address)}
        </div>
        <div class="row2">
          ${field("LinkedIn", "personal.linkedin", p.linkedin, { ph: "linkedin.com/in/yourname" })}
          ${field("GitHub", "personal.github", p.github, { ph: "github.com/yourname" })}
        </div>
        <div class="row2">
          ${field("Portfolio / website", "personal.portfolio", p.portfolio)}
          ${field("Other links (one per line)", "personal.otherLinks", p.otherLinks, { area: true })}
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
          <p class="hint">These details are only printed on your CV. They are never sent to the AI.</p>
        </div>
      </div>
    </details>

    <details class="panel" id="panel-summary" open>
      <summary>Professional summary / objective</summary>
      <div class="body">
        ${field("Professional summary (2–4 lines)", "summary", s.summary, { area: true,
          ph: "Your experience, strongest skills and one real result." })}
        ${field("Career objective (optional, fresh graduates)", "objective", s.objective, { area: true })}
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn small soft" data-ai="summary">AI: write from my details</button>
          <button type="button" class="btn small soft" data-ai="grammar-summary">AI: fix grammar</button>
          <button type="button" class="btn small soft" data-ai="shorter-summary">AI: make shorter</button>
          <button type="button" class="btn small soft" data-ai="formal-summary">AI: more formal</button>
        </div>
      </div>
    </details>

    ${listPanel("experience", true)}
    ${listPanel("education", false)}
    ${listPanel("skills", false)}
    ${listPanel("internships", false)}
    ${listPanel("projects", false)}
    ${listPanel("certifications", false)}
    ${listPanel("courses", false)}
    ${listPanel("training", false)}
    ${listPanel("languages", false)}
    ${listPanel("volunteer", false)}
    ${listPanel("awards", false)}
    ${listPanel("publications", false)}
    ${listPanel("research", false)}
    ${listPanel("memberships", false)}
    ${listPanel("conferences", false)}
    ${listPanel("hobbies", false)}

    <details class="panel" id="panel-references">
      <summary>References, declaration &amp; signature</summary>
      <div class="body">
        <div data-listwrap="references">${s.lists.references.map((it, i) => itemHtml("references", it, i)).join("")}</div>
        <button type="button" class="add-btn" data-add="references">+ Add reference</button>
        <div style="margin-top:14px">
          <label class="check"><input type="checkbox" id="refsOnRequest" ${s.referencesOnRequest ? "checked" : ""}>
            Or show “References available on request”</label>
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
      </div>
    </details>

    <section class="panel" id="panel-sections">
      <h2>Sections — order, rename, hide</h2>
      <p class="hint">Move sections up or down, rename them, or hide them without deleting data.
      Empty sections never appear on the CV.</p>
      <div id="sectionRows"></div>
      <button type="button" class="add-btn" id="btnAddCustom">+ Add custom section</button>
      <div id="customWrap" style="margin-top:14px"></div>
    </section>

    <section class="panel" id="panel-ai">
      <h2>Step 3 — AI help (optional)</h2>
      <div id="aiArea"></div>
    </section>

    <section class="panel" id="panel-checker">
      <h2>Step 4 — Check your CV</h2>
      <p class="hint">Honest checklist, no fake score. Works without AI.</p>
      <button type="button" class="btn primary" id="btnRunCheck">Check my CV</button>
      <div id="checkResults" style="margin-top:14px"></div>
    </section>

    <section class="panel" id="panel-download">
      <h2>Step 5 — Download</h2>
      <p class="hint">Free, no watermark. PDF text stays selectable (not a screenshot).</p>
      <div class="dl-grid">
        <button type="button" class="btn primary" id="btnPdf">Download PDF</button>
        <button type="button" class="btn navy" id="btnDocx">Download DOCX (editable)</button>
        <button type="button" class="btn" id="btnTxt">Download TXT</button>
        <button type="button" class="btn" id="btnPrint">Print</button>
      </div>
      <p class="hint" style="margin-top:12px">PDF: in the print window choose <strong>Save as PDF</strong>,
      paper <strong id="pdfPaper">${esc(s.pageSize)}</strong>, margins <strong>None</strong>, and turn
      <strong>Background graphics ON</strong> so colours print correctly.</p>
      <p class="hint"><a href="/cover-letter/">Write a matching cover letter →</a></p>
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
    renderSwatches();
    renderSectionRows();
    renderCustom();
    renderAiArea();
    bindEditor();
    save();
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
        <button type="button" class="mini-btn" data-secmove="up" data-idx="${i}" aria-label="Move section up">↑</button>
        <button type="button" class="mini-btn" data-secmove="down" data-idx="${i}" aria-label="Move section down">↓</button>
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
                <button type="button" class="mini-btn" data-custom-up="${ci}:${ii}">↑</button>
                <button type="button" class="mini-btn" data-custom-down="${ci}:${ii}">↓</button>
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
      s.custom[ci].items.splice(ii, 1); renderCustom(); update();
    }));
    wrap.querySelectorAll("[data-custom-add]").forEach(b => b.addEventListener("click", () => {
      s.custom[Number(b.dataset.customAdd)].items.push(
        { id: C.uid(), heading: "", sub: "", dates: "", desc: "" });
      renderCustom(); update();
    }));
    wrap.querySelectorAll("[data-custom-del]").forEach(b => b.addEventListener("click", () => {
      const ci = Number(b.dataset.customDel);
      const removed = s.custom.splice(ci, 1)[0];
      s.sectionsOrder = s.sectionsOrder.filter(id => id !== "custom:" + removed.id);
      renderCustom(); renderSectionRows(); update();
    }));
  }

  /* ---------- AI panel ---------- */
  let aiUndo = null;
  function renderAiArea() {
    const el = $("aiArea");
    if (!el) return;
    if (!window.AbsloAI || !window.AbsloAI.configured()) {
      el.innerHTML = `<div class="ai-off"><strong>AI help is not switched on yet.</strong>
        <p>Everything else on AbsloCV works fully without AI — templates, checker,
        PDF and DOCX download are all free right now. When AI is switched on, it will
        only improve your wording and will never invent jobs, dates, skills or numbers.</p></div>`;
      return;
    }
    const expOptions = s.lists.experience.map((x, i) =>
      `<option value="${i}">${esc(x.title || x.company || ("Job " + (i + 1)))}</option>`).join("");
    el.innerHTML = `
      <p class="hint">AI only improves wording of what you wrote. Personal details are
      stripped out before anything is sent. Limit: ${CFG.aiDailyPerVisitor || 8} AI requests
      per visitor per day. Each request needs a fresh security check.</p>
      <div id="turnstileBox" style="margin:10px 0"></div>
      <div class="field"><label for="aiExpSelect">Improve bullets for</label>
        <select id="aiExpSelect">${expOptions || '<option value="">Add a job first</option>'}</select></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">
        <button type="button" class="btn small soft" data-ai="bullets">AI: stronger bullets</button>
        <button type="button" class="btn small soft" data-ai="skills">AI: suggest skills</button>
      </div>
      <div class="field"><label for="aiJd">Tailor to a job description (paste it here)</label>
        <textarea id="aiJd" placeholder="Paste the job ad. We compare keywords — nothing is added to your CV unless you tick it."></textarea></div>
      <button type="button" class="btn small soft" data-ai="tailor" style="margin-bottom:14px">AI: compare with job description</button>
      <div class="field"><label for="aiRoman">Write in Roman Urdu, get professional English</label>
        <textarea id="aiRoman" placeholder="e.g. mein ne 2 saal dukaan par sales ki aur har month target pura kiya"></textarea></div>
      <button type="button" class="btn small soft" data-ai="romanUrdu">AI: convert to English</button>
      <div id="aiResult"></div>`;
    window.AbsloAI.loadTurnstile($("turnstileBox"));
    bindAiButtons(el);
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
        const idx = Number(($("aiExpSelect") || {}).value || 0);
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
          try { await navigator.clipboard.writeText(after); toast("Copied ✓"); }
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
          const panel = $("panel-ai");
          if (panel) panel.scrollIntoView({ behavior: "smooth" });
          return;
        }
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
    toast("Choose Save as PDF · " + s.pageSize + " · margins None · Background graphics ON");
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
        <li class="${i.level}"><span class="mark">${i.level === "ok" ? "✓" : i.level === "warn" ? "!" : "×"}</span>
          <p>${esc(i.text)}${i.detail ? `<small>${esc(i.detail)}</small>` : ""}</p>
          ${i.level !== "ok" && i.target
            ? `<button type="button" class="mini-btn" data-jump="${esc(i.target)}">Fix</button>` : ""}
        </li>`).join("")}</ul>`;
    $("checkResults").querySelectorAll("[data-jump]").forEach(b =>
      b.addEventListener("click", () => jumpTo(b.dataset.jump)));
  }
  function jumpTo(target) {
    const map = { personal: "panel-personal", summary: "panel-summary", design: "panel-design",
      experience: "panel-experience", education: "panel-education", skills: "panel-skills" };
    const el = document.getElementById(map[target] || ("panel-" + target));
    if (!el) return;
    if (el.tagName === "DETAILS") el.open = true;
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
        update();
      });
      validateField(bind, inp.type === "checkbox" ? "" : inp.value);
    });
    col.querySelectorAll("[data-add]").forEach(b => b.addEventListener("click", () => {
      const list = b.dataset.add;
      s.lists[list].push(C.blankItem(list));
      renderEditor(); renderPreview(); save();
      const panel = $("panel-" + list);
      if (panel) { panel.open = true; panel.scrollIntoView({ behavior: "smooth" }); }
    }));
    col.querySelectorAll("[data-act]").forEach(b => b.addEventListener("click", () => {
      const list = b.dataset.list, idx = Number(b.dataset.idx), act = b.dataset.act;
      const arr = s.lists[list];
      if (act === "del") arr.splice(idx, 1);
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
      if (!confirm("Delete “" + s.label + "” permanently from this browser?")) return;
      store.cvs = store.cvs.filter(c => c.id !== s.id);
      store.activeId = store.cvs[0].id; s = store.cvs[0];
      renderEditor(); renderPreview(); save();
      toast("CV deleted.");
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
      toast("Photo updated ✓");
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
      toast("Backup downloaded ✓");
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
        toast("Backup imported ✓");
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
      renderEditor(); renderPreview(); save();
      toast("All your data was deleted from this browser.");
    });

    /* checker + download */
    on("btnRunCheck", "click", runChecker);
    on("btnPdf", "click", printCv);
    on("btnPrint", "click", printCv);
    on("btnDocx", "click", () => {
      if (!s.personal.name.trim()) { toast("Add your name first, then download."); return; }
      downloadBlob(C.buildDocx(s), C.fileBaseName(s) + ".docx");
      toast("DOCX downloaded ✓");
    });
    on("btnTxt", "click", () => {
      downloadBlob(new Blob([C.cvPlainText(s)], { type: "text/plain;charset=utf-8" }),
        C.fileBaseName(s) + ".txt");
      toast("TXT downloaded ✓");
    });

    /* mobile tabs */
    const layout = $("builderLayout");
    on("tabEdit", "click", () => {
      layout.dataset.view = "edit";
      $("tabEdit").classList.add("active"); $("tabPreview").classList.remove("active");
    });
    on("tabPreview", "click", () => {
      layout.dataset.view = "preview";
      $("tabPreview").classList.add("active"); $("tabEdit").classList.remove("active");
      fitPreview();
    });
    bindAiButtons(col);
  }

  /* template chosen from gallery via ?template=id */
  const params = new URLSearchParams(location.search);
  const wanted = params.get("template");
  if (wanted && C.TEMPLATES.some(t => t.id === wanted) && s.template !== wanted) {
    const tpl = C.TEMPLATES.find(t => t.id === wanted);
    s.template = tpl.id; s.accent = tpl.accent; s.accentDark = tpl.dark;
  }
  renderEditor();
  renderPreview();
  save();
  /* expose for checker page / tests */
  window.AbsloBuilder = { getStore: () => store, getCV: () => s, runChecker, printCv };
})();
