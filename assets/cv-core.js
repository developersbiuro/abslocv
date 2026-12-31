/* AbsloCV core: data model, templates, storage, rendering, checker,
   privacy scrubbing, DOCX/TXT export, PDF/DOCX/text import.
   Everything runs in the browser. No CV data is sent anywhere. */
(function () {
  "use strict";
  const CFG = window.ABSLOCV_CONFIG || {};
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  const lines = s => String(s || "").split(/\n+/).map(x => x.trim()).filter(Boolean);
  const hasUrdu = s => /[\u0600-\u06FF]/.test(String(s || ""));
  const dirAttr = s => hasUrdu(s) ? ' dir="rtl" lang="ur"' : "";

  /* ---------------- Templates ---------------- */
  const TEMPLATES = [
    { id: "ats", name: "ATS Single Column", ats: true, cat: "ATS-Friendly", layout: "single", tags: ["ats", "corporate"], accent: "#333333", dark: "#111111",
      desc: "Safest for Rozee, Indeed and LinkedIn portals. One column, no photo, plain headings software can read." },
    { id: "classic", name: "Classic Corporate", ats: true, cat: "ATS-Friendly", layout: "single", tags: ["ats", "corporate"], accent: "#123a63", dark: "#0b2a4a",
      desc: "Traditional corporate layout with a serif name. Single column, portal-safe." },
    { id: "modern", name: "Modern Two-Column", ats: false, cat: "Corporate", layout: "cols2", tags: ["creative"], accent: "#0e7c7b", dark: "#0b2a4a",
      desc: "Colour header with a skills sidebar. Great for emailing a person; portals may scramble two columns." },
    { id: "executive", name: "Executive", ats: false, cat: "Corporate", layout: "single", tags: ["corporate"], accent: "#8a6d1f", dark: "#14202e",
      desc: "Dark centred header with gold rules for senior and management roles." },
    { id: "fresh", name: "Fresh Graduate", ats: false, cat: "ATS-Friendly", layout: "cols2", tags: ["fresh"], accent: "#0e7c7b", dark: "#0b2a4a",
      desc: "Friendly layout that puts education, projects and skills first when experience is short." },
    { id: "it", name: "IT / Developer", ats: false, cat: "Industry", layout: "cols2", tags: ["creative"], accent: "#0e7c7b", dark: "#0d1b2a",
      desc: "Mono-spaced, dark header, skills-forward. Built for developers and IT roles." },
    { id: "teacher", name: "Teacher / Academic", ats: true, cat: "Industry", layout: "single", tags: ["ats", "corporate"], accent: "#5a4a7a", dark: "#33284d",
      desc: "Serif academic layout with room for publications, research and conferences." },
    { id: "medical", name: "Medical", ats: false, cat: "Industry", layout: "cols2", tags: ["corporate"], accent: "#0e7c7b", dark: "#0a4a4a",
      desc: "Clean clinical layout; licences and certifications are easy to scan." },
    { id: "engineering", name: "Engineering", ats: false, cat: "Industry", layout: "cols2", tags: ["corporate"], accent: "#33546e", dark: "#22374c",
      desc: "Structured, squared-off layout for engineers and technicians." },
    { id: "finance", name: "Accounting / Finance", ats: true, cat: "Corporate", layout: "single", tags: ["ats", "corporate"], accent: "#22374c", dark: "#16283a",
      desc: "Sober serif layout with aligned dates for accounting and finance roles." },
    { id: "sales", name: "Sales / Marketing", ats: false, cat: "Industry", layout: "cols2", tags: ["creative"], accent: "#c2610e", dark: "#7a3c08",
      desc: "Warm colour header that leads with achievements and numbers." },
    { id: "creative", name: "Creative (Restrained)", ats: false, cat: "Industry", layout: "single", tags: ["creative"], accent: "#0e7c7b", dark: "#1d2733",
      desc: "Large light name and quiet rules. Creative without looking unprofessional." },
    { id: "gulf", name: "Gulf Job Style", ats: false, cat: "Regional", layout: "gulf", tags: ["gulf"], accent: "#0e7c7b", dark: "#0b2a4a",
      desc: "Photo sidebar with personal details, as commonly expected for UAE, Saudi and Qatar applications." },
    { id: "biodata", name: "Pakistani Bio-Data", ats: false, cat: "Regional", layout: "single", tags: ["pakistan"], accent: "#444444", dark: "#111111",
      desc: "Traditional bio-data tables: father's name, CNIC, date of birth and declaration." },
    { id: "europass", name: "Europass-Inspired", ats: false, cat: "Regional", layout: "single", tags: ["corporate"], accent: "#123a63", dark: "#0b2a4a",
      desc: "European-style section bands and personal-information table. Original layout, not an official Europass document." },
    { id: "minimal", name: "Minimal Black & White", ats: true, cat: "ATS-Friendly", layout: "single", tags: ["ats"], accent: "#111111", dark: "#111111",
      desc: "Plain black and white, no photo. Prints perfectly on any printer and parses cleanly." }
  ];
  const FONTS = [
    { id: "sans", name: "Modern Sans", stack: '"Segoe UI",system-ui,-apple-system,Roboto,Arial,sans-serif' },
    { id: "serif", name: "Classic Serif", stack: 'Georgia,"Times New Roman",serif' },
    { id: "humanist", name: "Humanist", stack: '"Trebuchet MS","Segoe UI",Verdana,sans-serif' },
    { id: "mono", name: "Mono", stack: '"Consolas","SF Mono",Menlo,monospace' }
  ];
  const SECTION_DEFS = [
    ["summary", "Professional Summary"], ["experience", "Work Experience"],
    ["internships", "Internships"], ["volunteer", "Volunteer Work"],
    ["education", "Education"], ["skills", "Skills"], ["projects", "Projects"],
    ["certifications", "Certifications"], ["courses", "Courses"], ["training", "Training"],
    ["languages", "Languages"], ["awards", "Awards"], ["publications", "Publications"],
    ["research", "Research"], ["memberships", "Memberships"], ["conferences", "Conferences"],
    ["hobbies", "Hobbies & Interests"], ["personalExtra", "Personal Details"],
    ["references", "References"], ["declaration", "Declaration"]
  ];
  const ASIDE_SECTIONS = ["skills", "languages", "certifications", "hobbies", "memberships"];
  const LIST_FIELDS = {
    experience: [["title", "Job title"], ["company", "Company"], ["city", "City"], ["country", "Country"], ["employmentType", "Employment type", "emptype"], ["workMode", "Work mode", "workmode"], ["start", "Start (e.g. Jan 2023)"], ["end", "End (e.g. Dec 2025)"], ["current", "Currently working here", "check"], ["duties", "Responsibilities (one per line)", "area"], ["achievements", "Achievements (one per line, add numbers if you have them)", "area"], ["skillsUsed", "Skills / technologies used (comma separated)"]],
    internships: [["title", "Role"], ["company", "Organisation"], ["city", "City"], ["start", "Start"], ["end", "End"], ["current", "Currently here", "check"], ["duties", "What you did (one per line)", "area"]],
    volunteer: [["title", "Role"], ["company", "Organisation"], ["city", "City"], ["start", "Start"], ["end", "End"], ["current", "Currently here", "check"], ["duties", "What you did (one per line)", "area"]],
    education: [["eduCountry", "Country of education", "educountry"], ["level", "Qualification preset (or type custom below)", "level"], ["degree", "Qualification / Degree (exact name as awarded)"], ["major", "Field of study / Major"], ["minor", "Minor / Specialization (optional)"], ["institute", "Institution (school / college / university)"], ["board", "Board / Awarding authority"], ["city", "City"], ["start", "Start date / year"], ["end", "End date / year"], ["studying", "Currently studying", "check"], ["expectedGrad", "Expected graduation (if studying)"], ["grade", "Grade / GPA / Percentage"], ["gradeScale", "Grade scale (e.g. 4.0, 100%)"], ["classification", "Classification / Division / Honors"], ["coursework", "Relevant coursework (optional)"], ["thesis", "Thesis / Research (optional)"], ["eduAchievements", "Achievements (optional)", "area"], ["eduDesc", "Description (optional)", "area"]],
    skills: [["name", "Skill"], ["category", "Category", "skillcat"], ["level", "Level (optional)", "skilllevel"]],
    projects: [["name", "Project name"], ["link", "Link (optional)"], ["desc", "Description", "area"]],
    certifications: [["name", "Certificate"], ["issuer", "Issued by"], ["year", "Year"]],
    courses: [["name", "Course"], ["provider", "Provider"], ["year", "Year"]],
    training: [["name", "Training"], ["provider", "Provider"], ["year", "Year"]],
    languages: [["name", "Language"], ["level", "Level", "langlevel"]],
    awards: [["name", "Award"], ["issuer", "Given by"], ["year", "Year"], ["desc", "Details (optional)", "area"]],
    publications: [["title", "Title"], ["publisher", "Publisher / Journal"], ["year", "Year"], ["link", "Link (optional)"]],
    research: [["title", "Research title"], ["org", "Institution"], ["year", "Year"], ["desc", "Summary", "area"]],
    memberships: [["name", "Membership"], ["org", "Organisation"], ["year", "Since / Year"]],
    conferences: [["name", "Talk / Paper"], ["event", "Conference / Event"], ["year", "Year"]],
    hobbies: [["name", "Hobby / Interest"]],
    references: [["name", "Reference name"], ["role", "Their role / company"], ["contact", "Phone or email"]]
  };
  const EDU_LEVELS = ["Matric", "Intermediate", "Diploma", "DAE", "Bachelor", "Master", "MPhil", "PhD", "Other"];

  function blankItem(list) {
    const o = { id: uid() };
    (LIST_FIELDS[list] || []).forEach(([f, , kind]) => { o[f] = kind === "check" ? false : ""; });
    return o;
  }
  function blankCV(label) {
    return {
      id: uid(), label: label || "My CV", template: "modern",
      accent: "#b4552d", accentDark: "#14213d", font: "sans", fontSize: 14.5,
      spacing: 18, margin: 44, pageSize: "A4", showPhoto: false,
      targetCountry: "", residenceCountry: "", uiLang: "en",
      personal: { name: "", title: "", photo: "", phone: "", callingCode: "", email: "", whatsapp: "",
        address: "", city: "", region: "", postal: "", country: "", linkedin: "", github: "",
        portfolio: "", website: "", otherLinks: "" },
      extra: { fatherName: "", cnic: "", dob: "", gender: "", marital: "", nationality: "",
        religion: "", passport: "", licence: "", visa: "" },
      showExtra: false, summary: "", objective: "",
      sectionsOrder: SECTION_DEFS.map(s => s[0]),
      sectionTitles: {}, hiddenSections: ["personalExtra"],
      lists: { experience: [blankItem("experience")], internships: [], volunteer: [],
        education: [blankItem("education")], skills: [], projects: [], certifications: [],
        courses: [], training: [], languages: [], awards: [], publications: [], research: [],
        memberships: [], conferences: [], hobbies: [], references: [] },
      custom: [], referencesOnRequest: false, referencesPublic: false, declaration: "", signature: "", addedSections: []
    };
  }
  function sampleCV() {
    const s = blankCV("Sample — Ali Raza (fictional)");
    s.personal = { name: "Ali Raza", title: "Sales Executive", photo: "",
      phone: "+92 300 1234567", email: "ali.raza@example.com", whatsapp: "+92 300 1234567",
      address: "", city: "Lahore", country: "Pakistan",
      linkedin: "linkedin.com/in/aliraza", github: "", portfolio: "", otherLinks: "" };
    s.targetCountry = "Pakistan"; s.residenceCountry = "Pakistan";
    s.summary = "Sales executive with 3 years of experience in retail and B2B sales. Known for building long-term customer relationships, consistently beating monthly targets and keeping accurate records in CRM tools.";
    s.lists.experience = [
      Object.assign(blankItem("experience"), { title: "Sales Executive", company: "ABC Traders", city: "Lahore",
        start: "Jan 2023", end: "", current: true,
        duties: "Manage a portfolio of 80+ retail customers across Lahore\nVisit 12-15 shops daily and record orders in CRM",
        achievements: "Increased monthly sales by 30% within the first year\nTrained and mentored 3 junior sales staff" }),
      Object.assign(blankItem("experience"), { title: "Sales Assistant", company: "City Electronics", city: "Lahore",
        start: "Feb 2022", end: "Dec 2022", current: false,
        duties: "Helped customers choose products and handled billing",
        achievements: "Top-seller award in 4 out of 12 months" })
    ];
    s.lists.education = [Object.assign(blankItem("education"),
      { level: "Bachelor", degree: "B.Com", major: "Commerce", institute: "Hailey College of Commerce",
        board: "University of the Punjab", city: "Lahore", start: "2018", end: "2022", grade: "3.2 CGPA" })];
    s.lists.skills = ["B2B Sales", "Negotiation", "CRM Software", "MS Excel", "Market Research", "Customer Service"]
      .map(n => Object.assign(blankItem("skills"), { name: n, category: "Technical" }));
    s.lists.languages = [
      Object.assign(blankItem("languages"), { name: "Urdu", level: "Native" }),
      Object.assign(blankItem("languages"), { name: "English", level: "Professional" }),
      Object.assign(blankItem("languages"), { name: "Punjabi", level: "Native" })];
    s.lists.certifications = [Object.assign(blankItem("certifications"),
      { name: "Google Digital Marketing Certificate", issuer: "Google", year: "2025" })];
    s.lists.projects = [Object.assign(blankItem("projects"),
      { name: "Customer Follow-up Tracker", desc: "Built a simple Excel tracker that reduced missed follow-ups and improved repeat orders." })];
    return s;
  }

  /* ---------------- Storage (multiple CVs) ---------------- */
  const KEY = CFG.storageKey || "abslocv-v2";
  function loadStore() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const st = JSON.parse(raw);
        if (st && Array.isArray(st.cvs) && st.cvs.length) return st;
      }
    } catch (e) { /* fall through */ }
    const migrated = migrateV1();
    if (migrated) return migrated;
    /* New visitors start with an EMPTY CV. The fictional sample loads
       only when the user asks for it ("Load sample" in My CVs). */
    const blank = blankCV("My CV");
    return { cvs: [blank], activeId: blank.id, aiConsent: false, coverLetters: {} };
  }
  function migrateV1() {
    try {
      const raw = localStorage.getItem("abslocv-v1");
      if (!raw) return null;
      const v1 = JSON.parse(raw);
      if (!v1 || !v1.name) return null;
      const s = blankCV(v1.name + " CV");
      s.personal.name = v1.name || ""; s.personal.title = v1.title || "";
      s.personal.email = v1.email || ""; s.personal.phone = v1.phone || "";
      s.personal.city = v1.city || ""; s.personal.linkedin = v1.link || "";
      s.personal.photo = v1.photo || ""; s.summary = v1.summary || "";
      s.lists.skills = lines(String(v1.skills || "").replace(/,/g, "\n"))
        .map(n => Object.assign(blankItem("skills"), { name: n }));
      s.lists.languages = lines(v1.languages).map(n => Object.assign(blankItem("languages"), { name: n }));
      s.lists.certifications = lines(v1.certs).map(n => Object.assign(blankItem("certifications"), { name: n }));
      s.lists.experience = (v1.experience || []).map(e => Object.assign(blankItem("experience"),
        { title: e.role || "", company: e.org || "", start: "", end: e.dates || "", duties: e.desc || "" }));
      s.lists.education = (v1.education || []).map(e => Object.assign(blankItem("education"),
        { degree: e.degree || "", institute: e.org || "", end: e.dates || "" }));
      s.lists.projects = (v1.projects || []).map(p => Object.assign(blankItem("projects"),
        { name: p.name || "", link: p.link || "", desc: p.desc || "" }));
      return { cvs: [s], activeId: s.id, aiConsent: false, coverLetters: {} };
    } catch (e) { return null; }
  }
  function saveStore(store) {
    try { localStorage.setItem(KEY, JSON.stringify(store)); return true; }
    catch (e) { return false; }
  }
  function activeCV(store) {
    return store.cvs.find(c => c.id === store.activeId) || store.cvs[0];
  }
  function normalizeCV(s) {
    const base = blankCV(s.label || "My CV");
    const out = Object.assign(base, s);
    out.personal = Object.assign(base.personal, s.personal || {});
    out.extra = Object.assign(base.extra, s.extra || {});
    out.lists = Object.assign(base.lists, s.lists || {});
    Object.keys(out.lists).forEach(k => {
      if (!Array.isArray(out.lists[k])) out.lists[k] = [];
      out.lists[k] = out.lists[k].map(it => Object.assign(blankItem(k), it, { id: it.id || uid() }));
    });
    if (!Array.isArray(out.custom)) out.custom = [];
    if (!Array.isArray(out.sectionsOrder) || !out.sectionsOrder.length)
      out.sectionsOrder = SECTION_DEFS.map(x => x[0]);
    SECTION_DEFS.forEach(([id]) => { if (!out.sectionsOrder.includes(id)) out.sectionsOrder.push(id); });
    out.custom.forEach(c => {
      const cid = "custom:" + c.id;
      if (!out.sectionsOrder.includes(cid)) out.sectionsOrder.push(cid);
    });
    if (!Array.isArray(out.hiddenSections)) out.hiddenSections = [];
    if (!out.sectionTitles) out.sectionTitles = {};
    if (!Array.isArray(out.addedSections)) out.addedSections = [];
    return out;
  }

  /* ---------------- Rendering ---------------- */
  function initials(name) {
    return String(name || "?").trim().split(/\s+/).slice(0, 2)
      .map(w => (w[0] || "")).join("").toUpperCase() || "?";
  }
  function sectionTitle(s, id) {
    if (s.sectionTitles[id]) return s.sectionTitles[id];
    if (id.startsWith("custom:")) {
      const c = s.custom.find(x => "custom:" + x.id === id);
      return c ? (c.title || "Custom Section") : "Custom Section";
    }
    const def = SECTION_DEFS.find(d => d[0] === id);
    return def ? def[1] : id;
  }
  function entryHtml(title, org, dates, bodyLines) {
    const bullets = (bodyLines || []).filter(Boolean);
    return `<div class="entry"><div class="entry-top"><h3>${esc(title)}${org ? ` · <span class="org">${esc(org)}</span>` : ""}</h3>` +
      (dates ? `<span class="dates">${esc(dates)}</span>` : "") + `</div>` +
      (bullets.length ? `<ul>${bullets.map(b => `<li${dirAttr(b)}>${esc(b)}</li>`).join("")}</ul>` : "") + `</div>`;
  }
  function dateRange(it) {
    const end = it.current ? "Present" : (it.end || "");
    return [it.start, end].filter(Boolean).join(" — ");
  }
  function extraRows(s) {
    const e = s.extra, rows = [
      ["Father's Name", e.fatherName], ["CNIC", e.cnic], ["Date of Birth", e.dob],
      ["Gender", e.gender], ["Marital Status", e.marital], ["Nationality", e.nationality],
      ["Religion", e.religion], ["Passport No.", e.passport],
      ["Driving Licence", e.licence], ["Visa Status", e.visa]
    ].filter(r => r[1] && String(r[1]).trim());
    if (!rows.length) return "";
    return `<table class="kv">${rows.map(r =>
      `<tr><td class="k">${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join("")}</table>`;
  }
  function sectionHtml(s, id) {
    if (s.hiddenSections.includes(id)) return "";
    const L = s.lists;
    let inner = "";
    if (id === "summary") {
      const txt = [s.summary, s.objective].filter(x => x && x.trim()).join("\n\n");
      if (txt.trim()) inner = `<p class="summary"${dirAttr(txt)}>${esc(txt.trim())}</p>`;
    } else if (id === "personalExtra") {
      inner = extraRows(s);
    } else if (id === "declaration") {
      if (s.declaration && s.declaration.trim())
        inner = `<p class="summary"${dirAttr(s.declaration)}>${esc(s.declaration.trim())}</p>`;
      if (s.signature) inner += `<div class="sig"><img src="${esc(s.signature)}" alt="Signature"></div>`;
    } else if (id === "references") {
      const refs = s.referencesPublic ? L.references.filter(r => r.name) : [];
      if (refs.length) inner = refs.map(r =>
        `<div class="entry"><h3>${esc(r.name)}</h3><p>${esc([r.role, r.contact].filter(Boolean).join(" · "))}</p></div>`).join("");
      else if (s.referencesOnRequest) inner = `<p class="summary">References available on request.</p>`;
    } else if (id === "skills") {
      const sk = L.skills.filter(x => x.name);
      if (sk.length) inner = `<div class="chips">${sk.map(x =>
        `<span class="chip">${esc(x.name)}${x.level ? ` (${esc(x.level)})` : ""}</span>`).join("")}</div>`;
    } else if (id === "languages") {
      const la = L.languages.filter(x => x.name);
      if (la.length) inner = `<ul class="plain">${la.map(x =>
        `<li>${esc(x.name)}${x.level ? ` — ${esc(x.level)}` : ""}</li>`).join("")}</ul>`;
    } else if (id === "hobbies") {
      const h = L.hobbies.filter(x => x.name);
      if (h.length) inner = `<ul class="plain">${h.map(x => `<li>${esc(x.name)}</li>`).join("")}</ul>`;
    } else if (["experience", "internships", "volunteer"].includes(id)) {
      inner = L[id].filter(x => x.title || x.company).map(x =>
        entryHtml(x.title, [x.company, x.city, x.country,
          [x.employmentType, x.workMode].filter(Boolean).join(" · ")].filter(Boolean).join(", "),
          dateRange(x),
          [...lines(x.duties), ...lines(x.achievements),
           x.skillsUsed ? "Skills: " + x.skillsUsed : ""])).join("");
    } else if (id === "education") {
      inner = L.education.filter(x => x.degree || x.institute).map(x => {
        const org = [x.institute, x.board, x.city, x.eduCountry].filter(Boolean).join(", ");
        const bits = [];
        if (x.major) bits.push("Major: " + x.major);
        if (x.minor) bits.push("Minor: " + x.minor);
        if (x.grade) bits.push("Grade: " + x.grade + (x.gradeScale ? " (" + x.gradeScale + ")" : ""));
        if (x.classification) bits.push(x.classification);
        if (x.coursework) bits.push("Coursework: " + x.coursework);
        if (x.thesis) bits.push("Thesis: " + x.thesis);
        bits.push(...lines(x.eduAchievements), ...lines(x.eduDesc));
        const endLbl = x.studying ? ("Expected " + (x.expectedGrad || "graduation")) : x.end;
        return entryHtml(x.degree || x.level, org,
          [x.start, endLbl].filter(Boolean).join(" — "), bits);
      }).join("");
    } else if (id === "projects") {
      inner = L.projects.filter(x => x.name).map(x =>
        entryHtml(x.name, "", x.link || "", lines(x.desc))).join("");
    } else if (["certifications", "courses", "training"].includes(id)) {
      inner = L[id].filter(x => x.name).map(x =>
        entryHtml(x.name, x.issuer || x.provider || "", x.year || "", [])).join("");
    } else if (id === "awards") {
      inner = L.awards.filter(x => x.name).map(x =>
        entryHtml(x.name, x.issuer || "", x.year || "", lines(x.desc))).join("");
    } else if (id === "publications") {
      inner = L.publications.filter(x => x.title).map(x =>
        entryHtml(x.title, x.publisher || "", x.year || "", x.link ? [x.link] : [])).join("");
    } else if (id === "research") {
      inner = L.research.filter(x => x.title).map(x =>
        entryHtml(x.title, x.org || "", x.year || "", lines(x.desc))).join("");
    } else if (id === "memberships") {
      inner = L.memberships.filter(x => x.name).map(x =>
        entryHtml(x.name, x.org || "", x.year || "", [])).join("");
    } else if (id === "conferences") {
      inner = L.conferences.filter(x => x.name || x.event).map(x =>
        entryHtml(x.name || x.event, x.name ? x.event : "", x.year || "", [])).join("");
    } else if (id.startsWith("custom:")) {
      const c = s.custom.find(x => "custom:" + x.id === id);
      if (c) inner = (c.items || []).filter(x => x.heading || x.desc).map(x =>
        entryHtml(x.heading || "", x.sub || "", x.dates || "", lines(x.desc))).join("");
    }
    if (!inner) return "";
    return `<section data-section="${esc(id)}"><h2 class="sec">${esc(sectionTitle(s, id))}</h2>${inner}</section>`;
  }
  function renderCV(s, opts) {
    opts = opts || {};
    const tpl = TEMPLATES.find(t => t.id === s.template) || TEMPLATES[2];
    const font = FONTS.find(f => f.id === s.font) || FONTS[0];
    const p = s.personal;
    const contactBits = [[p.callingCode, p.phone].filter(Boolean).join(" "), p.email,
      p.whatsapp && p.whatsapp !== p.phone ? "WhatsApp: " + p.whatsapp : "",
      [p.address, p.city, p.region, p.postal, p.country].filter(Boolean).join(", "),
      p.linkedin, p.github, p.portfolio, p.website, ...lines(p.otherLinks)
    ].filter(x => x && String(x).trim());
    const photo = s.showPhoto
      ? (p.photo ? `<img class="photo" src="${esc(p.photo)}" alt="">`
                 : `<div class="photo-fallback" aria-hidden="true">${esc(initials(p.name))}</div>`)
      : "";
    const order = s.sectionsOrder.filter(id => id !== "personalExtra" || s.showExtra || tpl.id === "biodata" || tpl.id === "gulf");
    let mainHtml = "", asideHtml = "";
    if (tpl.layout === "cols2") {
      asideHtml = order.filter(id => ASIDE_SECTIONS.includes(id)).map(id => sectionHtml(s, id)).join("");
      mainHtml = order.filter(id => !ASIDE_SECTIONS.includes(id)).map(id => sectionHtml(s, id)).join("");
    } else if (tpl.layout === "gulf") {
      const gulfAside = ["skills", "languages", "certifications"];
      asideHtml = gulfAside.map(id => sectionHtml(s, id)).join("");
      mainHtml = order.filter(id => !gulfAside.includes(id)).map(id => sectionHtml(s, id)).join("");
    } else {
      mainHtml = order.map(id => sectionHtml(s, id)).join("");
    }
    if (!mainHtml && !asideHtml)
      mainHtml = `<section><p class="empty-note">Fill in your details and your CV will appear here.</p></section>`;
    const layoutClass = tpl.layout === "cols2" ? " cols-2" : "";
    const headAside = tpl.layout === "gulf" && asideHtml ? `<aside>${asideHtml}</aside>` : "";
    const bodyAside = tpl.layout === "cols2" && asideHtml ? `<aside>${asideHtml}</aside>` : "";
    const style = `--accent:${esc(s.accent || tpl.accent)};--accent-dark:${esc(s.accentDark || tpl.dark)};` +
      `--cv-font:${font.stack};--cv-pad:${Number(s.margin) || 44}px;--cv-gap:${Number(s.spacing) || 18}px;` +
      `font-size:${Number(s.fontSize) || 14.5}px`;
    return `<div class="cv t-${tpl.id}${layoutClass}${s.pageSize === "Letter" ? " letter" : ""}" style="${style}" ${opts.id ? `id="${esc(opts.id)}"` : ""}>
      <div class="cv-head"><div class="head-flex">${photo}<div>
        <h1 class="name"${dirAttr(p.name)}>${esc((p.name || "").trim() || "Your Name")}</h1>
        ${p.title && p.title.trim() ? `<div class="role">${esc(p.title.trim())}</div>` : ""}
        ${contactBits.length ? `<div class="contact">${contactBits.map(c => `<span>${esc(c)}</span>`).join("")}</div>` : ""}
      </div></div>${headAside}</div>
      <div class="cv-body"><div class="cols"><main>${mainHtml}</main>${bodyAside}</div></div>
    </div>`;
  }
  function cvPlainText(s) {
    const p = s.personal, out = [];
    out.push((p.name || "Your Name").toUpperCase());
    if (p.title) out.push(p.title);
    const contact = [p.phone, p.email, p.whatsapp, [p.address, p.city, p.country].filter(Boolean).join(", "),
      p.linkedin, p.github, p.portfolio].filter(Boolean).join(" | ");
    if (contact) out.push(contact);
    const strip = html => {
      const d = document.createElement("div");
      d.innerHTML = html.replace(/<\/li>/g, "\n").replace(/<\/h2>/g, "\n").replace(/<br>/g, "\n");
      return d.textContent.replace(/\n{3,}/g, "\n\n").trim();
    };
    s.sectionsOrder.forEach(id => {
      if (id === "personalExtra" && !s.showExtra) return;
      const html = sectionHtml(s, id);
      if (html) { out.push(""); out.push(strip(html)); }
    });
    return out.join("\n").trim() + "\n";
  }
  function fileBaseName(s) {
    const n = (s.personal.name || "My").trim().replace(/[^\w\- ]/g, "").replace(/\s+/g, "-") || "My";
    return n + "-CV";
  }

  /* ---------------- Checker (no AI, no fake score) ---------------- */
  const WEAK_PHRASES = ["responsible for", "duties included", "hardworking", "hard working",
    "team player", "go-getter", "go getter", "dynamic", "passionate", "results-driven",
    "results driven", "synergy", "various tasks", "etc.", "stuff", "things"];
  function parseDateLoose(str) {
    if (!str) return null;
    const s = String(str).trim().toLowerCase();
    if (/present|current|now/.test(s)) return new Date();
    const months = { jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11 };
    let m = s.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*(\d{4})/);
    if (m) return new Date(+m[2], months[m[1]], 1);
    m = s.match(/(\d{4})[-/](\d{1,2})/);
    if (m) return new Date(+m[1], +m[2] - 1, 1);
    m = s.match(/(\d{4})/);
    if (m) return new Date(+m[1], 0, 1);
    return null;
  }
  function checkCV(s, pageInfo) {
    const items = [];
    const add = (level, text, detail, target) => items.push({ level, text, detail: detail || "", target: target || "" });
    const p = s.personal;
    if (!p.name.trim()) add("bad", "Your name is missing", "A CV must start with your full name.", "personal");
    else add("ok", "Name added", "", "personal");
    if (!p.email.trim() && !p.phone.trim())
      add("bad", "No contact method", "Add at least an email address or a phone number so employers can reach you.", "personal");
    else add("ok", "Contact details added", "", "personal");
    if (p.email.trim()) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email.trim()))
        add("bad", "Email address looks invalid", "Check the spelling — a wrong email means missed interview calls.", "personal");
      else if (/(cool|sexy|killer|lover|boy|girl|king|queen|rock|star|786|007|420|69)/i.test(p.email.split("@")[0]) ||
               /\d{5,}/.test(p.email.split("@")[0]))
        add("warn", "Email looks unprofessional", "Use a simple name-based email, for example firstname.lastname@gmail.com.", "personal");
      else add("ok", "Professional email", "", "personal");
    }
    if (p.phone.trim() && p.phone.replace(/\D/g, "").length < 10)
      add("warn", "Phone number looks too short", "Include the full number with country or area code.", "personal");
    if (!p.title.trim())
      add("warn", "No professional title", "Add the job title you are applying for under your name.", "personal");
    const sumWords = (s.summary || "").trim().split(/\s+/).filter(Boolean).length;
    if (!s.summary.trim() && !s.objective.trim())
      add("warn", "No summary or objective", "Two to four lines about your experience and strengths help the reader decide fast.", "summary");
    else if (sumWords > 0 && sumWords < 25)
      add("warn", "Summary is very short", "Aim for 40-80 words: experience, strongest skills, one result.", "summary");
    else if (sumWords > 130)
      add("warn", "Summary is long", "Over 130 words is hard to scan. Shorten it to the strongest points.", "summary");
    else add("ok", "Summary looks right", "", "summary");

    const exp = s.lists.experience.filter(x => x.title || x.company);
    const edu = s.lists.education.filter(x => x.degree || x.institute);
    if (!exp.length && !s.lists.internships.length && !s.lists.projects.length)
      add("bad", "No experience, internship or project", "Add at least one — projects and internships count for fresh graduates.", "experience");
    else if (!exp.length)
      add("warn", "No work experience section", "That is fine for fresh graduates if internships/projects are strong.", "experience");
    else add("ok", "Experience added", "", "experience");
    if (!edu.length) add("warn", "Education is missing", "Add your highest qualification first.", "education");
    else add("ok", "Education added", "", "education");
    const skillCount = s.lists.skills.filter(x => x.name).length;
    if (skillCount < 4) add("warn", "Few skills listed (" + skillCount + ")", "List 6-12 skills that match the job you want. Only claim skills you really have.", "skills");
    else add("ok", skillCount + " skills listed", "", "skills");

    /* bullets quality */
    let weak = 0, long = 0, noNumber = 0, totalBullets = 0;
    const allText = [];
    [...s.lists.experience, ...s.lists.internships, ...s.lists.volunteer].forEach(x => {
      [...lines(x.duties), ...lines(x.achievements)].forEach(b => {
        totalBullets++; allText.push(b.toLowerCase());
        if (WEAK_PHRASES.some(w => b.toLowerCase().includes(w))) weak++;
        if (b.split(/\s+/).length > 26) long++;
        if (!/\d/.test(b)) noNumber++;
      });
    });
    if (totalBullets && weak)
      add("warn", weak + " weak bullet(s) found", "Phrases like “responsible for” or “hardworking” say little. Start with an action verb and a result.", "experience");
    if (long)
      add("warn", long + " bullet(s) are very long", "Keep bullets under about 25 words so they can be scanned.", "experience");
    if (totalBullets >= 4 && noNumber === totalBullets)
      add("warn", "No numbers in your bullets", "If true numbers exist (sales, customers, time saved), add them. Never invent numbers.", "experience");
    if (totalBullets && !weak && !long) add("ok", "Bullets are clear and scannable", "", "experience");

    /* repeated words */
    const words = allText.join(" ").replace(/[^a-z\s]/g, " ").split(/\s+/).filter(w => w.length > 4);
    const freq = {};
    words.forEach(w => { freq[w] = (freq[w] || 0) + 1; });
    const repeated = Object.entries(freq).filter(([, n]) => n >= 5).map(([w]) => w).slice(0, 4);
    if (repeated.length)
      add("warn", "Repeated words: " + repeated.join(", "), "Vary your wording so the CV does not read as copy-pasted.", "experience");

    /* dates: order, gaps, overlaps */
    const ranges = exp.map(x => ({ x, start: parseDateLoose(x.start), end: x.current ? new Date() : parseDateLoose(x.end) }))
      .filter(r => r.start);
    let dateProblem = false;
    ranges.forEach(r => {
      if (r.end && r.end < r.start) {
        dateProblem = true;
        add("bad", "End date is before start date (" + (r.x.title || "a job") + ")", "Fix the dates — employers notice this.", "experience");
      }
    });
    const sorted = [...ranges].sort((a, b) => a.start - b.start);
    for (let i = 1; i < sorted.length; i++) {
      const prev = sorted[i - 1], cur = sorted[i];
      if (prev.end && cur.start < prev.end && !(prev.x.current && cur.x.current)) {
        const overlapMonths = (prev.end - cur.start) / 2629800000;
        if (overlapMonths > 2) {
          dateProblem = true;
          add("warn", "Jobs overlap in time", "“" + (prev.x.title || "One job") + "” and “" + (cur.x.title || "another") +
            "” overlap by over 2 months. That is fine if true (part-time/freelance) — just be ready to explain.", "experience");
        }
      }
      if (prev.end && cur.start > prev.end) {
        const gapMonths = (cur.start - prev.end) / 2629800000;
        if (gapMonths > 8) {
          dateProblem = true;
          add("warn", "Gap of about " + Math.round(gapMonths) + " months between jobs",
            "Gaps are normal. If you studied, freelanced or cared for family, a short honest line helps.", "experience");
        }
      }
    }
    if (ranges.length && !dateProblem) add("ok", "Dates look consistent", "", "experience");
    exp.forEach(x => {
      if (!x.start && !x.end && !x.current)
        add("warn", "A job has no dates (" + (x.title || x.company || "untitled") + ")", "Employers and portals expect start and end dates.", "experience");
    });

    if (Number(s.fontSize) < 13)
      add("warn", "Text size is very small", "Below 13px is hard to read in print. Shorten content instead.", "design");
    if (pageInfo && pageInfo.pages > 2)
      add("warn", "CV is " + pageInfo.pages + " pages", "1 page suits under 5 years of experience; 2 pages is the usual maximum.", "design");
    else if (pageInfo) add("ok", "Fits on " + pageInfo.pages + (pageInfo.pages === 1 ? " page" : " pages"), "", "design");
    const tpl = TEMPLATES.find(t => t.id === s.template);
    if (tpl && !tpl.ats)
      add("warn", "Template is design-led, not ATS-first",
        "Two columns and photos can be scrambled by job portals. For Rozee/Indeed/LinkedIn, switch to ATS Single Column or Minimal.", "design");
    else add("ok", "ATS-friendly template", "", "design");
    if (hasUrdu(JSON.stringify(s.personal) + s.summary))
      add("warn", "Urdu-script text detected", "Check the PDF carefully after download — some printers and portals handle Urdu script poorly.", "personal");
    /* ATS readability additions (still no score) */
    const stdTitles = new Set(SECTION_DEFS.map(d => d[1].toLowerCase()));
    const unusual = Object.values(s.sectionTitles || {}).filter(t => t && !stdTitles.has(String(t).toLowerCase()));
    if (unusual.length) add("warn", "Unusual section title(s): " + unusual.join(", "),
      "Portals recognise standard headings (Work Experience, Education, Skills). Creative titles can be missed.", "design");
    else add("ok", "Standard section headings", "", "design");
    if (s.showPhoto && p.photo && tpl && tpl.ats)
      add("warn", "Photo on an ATS template", "Many portals ignore or mishandle photos. Keep the photo version for direct email where a photo is expected.", "design");
    const bulletTexts = s.lists.experience.flatMap(x => [...lines(x.duties), ...lines(x.achievements)]);
    const noVerb = bulletTexts.filter(b => b.length > 12 && !/^[A-Z][a-z]+(ed|d|s)?\b/.test(b) && !/^\d/.test(b)).length;
    if (bulletTexts.length >= 3 && noVerb > bulletTexts.length / 2)
      add("warn", "Many bullets do not start with an action verb",
        "Start bullets with verbs like Managed, Built, Reduced, Trained — then the result.", "experience");
    if (!s.targetCountry)
      add("warn", "No target job market selected",
        "Choose where you are applying (Personal step) for paper-size, photo and terminology guidance.", "personal");
    else add("ok", "Target job market: " + s.targetCountry, "", "personal");
    return items;
  }

  /* ---------------- Privacy scrubbing for AI ----------------
     Everything personal the user typed ANYWHERE (including inside duties,
     summary or a pasted job description) is removed before sending:
     own name (full + each part), father's name, address, city/address
     lines, date of birth (several formats), CNIC, passport number, phone,
     email and links. Employer/school names become placeholders restored
     locally. Automatic removal is strong but not perfect — the consent
     notice says so plainly. */
  function escapeRegExp(x) { return String(x).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function personalIdentifiers(s) {
    const p = s.personal || {}, e = s.extra || {};
    const ids = [];
    const push = (v, label) => { if (v && String(v).trim().length >= 2) ids.push([String(v).trim(), label]); };
    push(p.name, "[name removed]");
    String(p.name || "").split(/\s+/).forEach(part => { if (part.length >= 3) push(part, "[name removed]"); });
    push(e.fatherName, "[name removed]");
    String(e.fatherName || "").split(/\s+/).forEach(part => { if (part.length >= 3) push(part, "[name removed]"); });
    push(p.address, "[address removed]");
    String(p.address || "").split(/[,\n]/).forEach(part => { if (part.trim().length >= 4) push(part.trim(), "[address removed]"); });
    push(e.dob, "[date of birth removed]");
    /* DOB variants: 12 March 1998 / March 12, 1998 / 12/03/1998 / 1998-03-12 */
    const dob = String(e.dob || "").trim();
    const months = { jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12 };
    const monthNames = ["", "January","February","March","April","May","June","July","August","September","October","November","December"];
    let m = dob.match(/(\d{1,2})\s+([A-Za-z]+)\.?\s+(\d{4})/) ||
            dob.match(/([A-Za-z]+)\.?\s+(\d{1,2}),?\s+(\d{4})/);
    let d, mo, y;
    if (m && /^\d/.test(m[1])) { d = +m[1]; mo = months[m[2].slice(0,3).toLowerCase()]; y = +m[3]; }
    else if (m) { mo = months[m[1].slice(0,3).toLowerCase()]; d = +m[2]; y = +m[3]; }
    else {
      const n = dob.match(/(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/) || dob.match(/(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})/);
      if (n && n[1].length === 4) { y = +n[1]; mo = +n[2]; d = +n[3]; }
      else if (n) { d = +n[1]; mo = +n[2]; y = +n[3]; }
    }
    if (d && mo && y) {
      const dd = String(d).padStart(2, "0"), mm = String(mo).padStart(2, "0");
      [d + " " + monthNames[mo] + " " + y, monthNames[mo] + " " + d + ", " + y,
       monthNames[mo] + " " + d + " " + y, dd + "/" + mm + "/" + y, d + "/" + mo + "/" + y,
       dd + "-" + mm + "-" + y, y + "-" + mm + "-" + dd, mm + "/" + dd + "/" + y]
        .forEach(v => push(v, "[date of birth removed]"));
    }
    push(e.cnic, "[id removed]");
    push(e.passport, "[passport removed]");
    push(p.phone, "[phone removed]"); push(p.whatsapp, "[phone removed]");
    push(p.email, "[email removed]");
    [p.linkedin, p.github, p.portfolio].forEach(v => push(v, "[link removed]"));
    lines(p.otherLinks).forEach(v => push(v, "[link removed]"));
    (s.lists && s.lists.references || []).forEach(r => { push(r.name, "[name removed]"); push(r.contact, "[contact removed]"); });
    /* Longest first so full names/addresses win over their parts. */
    return ids.sort((a, b) => b[0].length - a[0].length);
  }
  function scrubText(text, placeholderMap, identifiers) {
    let t = String(text || "");
    (identifiers || []).forEach(([real, label]) => {
      t = t.replace(new RegExp(escapeRegExp(real), "gi"), label);
    });
    t = t.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[email removed]");
    t = t.replace(/https?:\/\/\S+|www\.\S+|linkedin\.com\/\S+|github\.com\/\S+/gi, "[link removed]");
    t = t.replace(/\b\d{5}-\d{7}-\d\b/g, "[id removed]");               // CNIC style
    t = t.replace(/(\+?\d[\d\s-]{8,}\d)/g, m =>
      m.replace(/\D/g, "").length >= 10 ? "[phone removed]" : m);        // phone-like
    if (placeholderMap) {
      Object.entries(placeholderMap).sort((a,b)=>b[0].length-a[0].length).forEach(([real, ph]) => {
        if (real && real.trim().length > 2)
          t = t.replace(new RegExp(escapeRegExp(real.trim()), "gi"), ph);
      });
    }
    return t.trim();
  }
  function buildPlaceholders(s) {
    const map = {}; let ei = 1, si = 1;
    [...s.lists.experience, ...s.lists.internships, ...s.lists.volunteer].forEach(x => {
      if (x.company && x.company.trim() && !map[x.company.trim()])
        map[x.company.trim()] = "[Employer " + (ei++) + "]";
    });
    s.lists.education.forEach(x => {
      [x.institute, x.board].forEach(n => {
        if (n && n.trim() && !map[n.trim()]) map[n.trim()] = "[School " + (si++) + "]";
      });
    });
    return map;
  }
  function restorePlaceholders(text, map) {
    let t = String(text || "");
    Object.entries(map || {}).forEach(([real, ph]) => { t = t.split(ph).join(real); });
    return t;
  }
  /* Only job-related text leaves the browser. Never personal fields, and
     personal identifiers typed inside job text are removed (see above). */
  function buildAiPayload(task, s, extra) {
    extra = extra || {};
    const map = buildPlaceholders(s);
    const ids = personalIdentifiers(s);
    const scrub = v => scrubText(v, map, ids);
    const duties = [];
    [...s.lists.experience, ...s.lists.internships, ...s.lists.volunteer].forEach(x => {
      [...lines(x.duties), ...lines(x.achievements)].forEach(d => duties.push(scrub(d)));
    });
    const payload = {
      jobTitle: scrub(extra.jobTitle || s.personal.title || ""),
      targetJobTitle: scrub(extra.targetJobTitle || ""),
      text: scrub(extra.text || ""),
      duties: duties.slice(0, 30),
      skills: s.lists.skills.filter(x => x.name).map(x => scrub(x.name)),
      educationSubject: scrub((s.lists.education[0] &&
        [s.lists.education[0].level, s.lists.education[0].degree, s.lists.education[0].major]
          .filter(Boolean).join(", ")) || ""),
      yearsExperience: scrub(extra.yearsExperience || ""),
      jobDescription: scrub(extra.jobDescription || ""),
      tone: extra.tone || ""
    };
    return { payload, placeholderMap: map };
  }

  /* ---------------- Minimal ZIP (store) + unzip (deflate-raw) ---------------- */
  const CRC_TABLE = (() => {
    const t = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c;
    }
    return t;
  })();
  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  function zipStore(files) {
    const enc = new TextEncoder();
    const chunks = [], central = [];
    let offset = 0;
    files.forEach(f => {
      const name = enc.encode(f.name);
      const data = typeof f.data === "string" ? enc.encode(f.data) : f.data;
      const crc = crc32(data);
      const head = new DataView(new ArrayBuffer(30));
      head.setUint32(0, 0x04034b50, true); head.setUint16(4, 20, true);
      head.setUint16(6, 0x0800, true);               // UTF-8 flag
      head.setUint16(8, 0, true);                    // store
      head.setUint32(14, crc, true);
      head.setUint32(18, data.length, true); head.setUint32(22, data.length, true);
      head.setUint16(26, name.length, true);
      chunks.push(new Uint8Array(head.buffer), name, data);
      const cen = new DataView(new ArrayBuffer(46));
      cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true);
      cen.setUint16(8, 0x0800, true); cen.setUint16(10, 0, true);
      cen.setUint32(16, crc, true);
      cen.setUint32(20, data.length, true); cen.setUint32(24, data.length, true);
      cen.setUint16(28, name.length, true); cen.setUint32(42, offset, true);
      central.push(new Uint8Array(cen.buffer), name);
      offset += 30 + name.length + data.length;
    });
    const centralSize = central.reduce((a, c) => a + c.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, centralSize, true); end.setUint32(16, offset, true);
    return new Blob([...chunks, ...central, new Uint8Array(end.buffer)],
      { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
  }
  async function unzipEntry(buf, wanted) {
    const bytes = new Uint8Array(buf);
    const dv = new DataView(buf);
    let eocd = -1;
    for (let i = bytes.length - 22; i >= 0 && i > bytes.length - 66000; i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error("Not a valid DOCX/ZIP file.");
    const count = dv.getUint16(eocd + 10, true);
    let p = dv.getUint32(eocd + 16, true);
    const dec = new TextDecoder();
    for (let i = 0; i < count; i++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      const method = dv.getUint16(p + 10, true);
      const compSize = dv.getUint32(p + 20, true);
      const nameLen = dv.getUint16(p + 28, true);
      const extraLen = dv.getUint16(p + 30, true);
      const commentLen = dv.getUint16(p + 32, true);
      const localOff = dv.getUint32(p + 42, true);
      const name = dec.decode(bytes.slice(p + 46, p + 46 + nameLen));
      if (name === wanted) {
        const lNameLen = dv.getUint16(localOff + 26, true);
        const lExtraLen = dv.getUint16(localOff + 28, true);
        const start = localOff + 30 + lNameLen + lExtraLen;
        const comp = bytes.slice(start, start + compSize);
        if (method === 0) return comp;
        if (method === 8 && typeof DecompressionStream !== "undefined") {
          const stream = new Blob([comp]).stream()
            .pipeThrough(new DecompressionStream("deflate-raw"));
          return new Uint8Array(await new Response(stream).arrayBuffer());
        }
        throw new Error("This browser cannot unpack that DOCX compression.");
      }
      p += 46 + nameLen + extraLen + commentLen;
    }
    throw new Error("File not found inside DOCX: " + wanted);
  }

  /* ---------------- DOCX export (real OOXML) ---------------- */
  function xmlEsc(s) {
    return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function docxParagraph(text, style, bold, size) {
    const pStyle = style ? `<w:pStyle w:val="${style}"/>` : "";
    const rPr = (bold || size)
      ? `<w:rPr>${bold ? "<w:b/>" : ""}${size ? `<w:sz w:val="${size}"/>` : ""}</w:rPr>` : "";
    return `<w:p><w:pPr>${pStyle}</w:pPr><w:r>${rPr}<w:t xml:space="preserve">${xmlEsc(text)}</w:t></w:r></w:p>`;
  }
  function buildDocx(s, coverText) {
    const body = [];
    if (coverText) {
      coverText.split(/\n/).forEach(l => body.push(docxParagraph(l, null, false, 22)));
    } else {
      const p = s.personal;
      body.push(docxParagraph(p.name || "Your Name", "Title", true, 40));
      if (p.title) body.push(docxParagraph(p.title, null, true, 26));
      const contact = [p.phone, p.email, p.whatsapp,
        [p.address, p.city, p.country].filter(Boolean).join(", "),
        p.linkedin, p.github, p.portfolio].filter(Boolean).join(" | ");
      if (contact) body.push(docxParagraph(contact, null, false, 20));
      const strip = html => {
        const d = document.createElement("div");
        d.innerHTML = html;
        return d;
      };
      s.sectionsOrder.forEach(id => {
        if (id === "personalExtra" && !s.showExtra) return;
        const html = sectionHtml(s, id);
        if (!html) return;
        const d = strip(html);
        const heading = d.querySelector("h2");
        if (heading) body.push(docxParagraph(heading.textContent.toUpperCase(), "Heading1", true, 26));
        d.querySelectorAll(".entry, .summary, .chips, ul.plain, table.kv").forEach(node => {
          if (node.classList.contains("entry")) {
            const h3 = node.querySelector("h3");
            const dates = node.querySelector(".dates");
            if (h3) body.push(docxParagraph(
              h3.textContent + (dates ? "  (" + dates.textContent + ")" : ""), "Heading2", true, 23));
            node.querySelectorAll("li, p").forEach(li =>
              body.push(docxParagraph("• " + li.textContent, null, false, 22)));
          } else if (node.classList.contains("chips")) {
            body.push(docxParagraph([...node.querySelectorAll(".chip")]
              .map(c => c.textContent).join(", "), null, false, 22));
          } else if (node.tagName === "TABLE") {
            node.querySelectorAll("tr").forEach(tr => {
              const cells = [...tr.querySelectorAll("td")].map(td => td.textContent);
              body.push(docxParagraph(cells.join(": "), null, false, 22));
            });
          } else if (node.tagName === "UL") {
            node.querySelectorAll("li").forEach(li =>
              body.push(docxParagraph("• " + li.textContent, null, false, 22)));
          } else {
            body.push(docxParagraph(node.textContent, null, false, 22));
          }
        });
      });
    }
    const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body.join("")}
<w:sectPr><w:pgSz w:w="${s && s.pageSize === "Letter" ? 12240 : 11906}" w:h="${s && s.pageSize === "Letter" ? 15840 : 16838}"/>
<w:pgMar w:top="720" w:right="720" w:bottom="720" w:left="720"/></w:sectPr></w:body></w:document>`;
    const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/>
<w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="22"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/>
<w:rPr><w:b/><w:sz w:val="40"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/>
<w:pPr><w:spacing w:before="280" w:after="100"/><w:keepNext/></w:pPr>
<w:rPr><w:b/><w:sz w:val="26"/><w:color w:val="0B2A4A"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/>
<w:pPr><w:spacing w:before="180" w:after="60"/><w:keepNext/></w:pPr>
<w:rPr><w:b/><w:sz w:val="23"/></w:rPr></w:style></w:styles>`;
    const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`;
    const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;
    const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;
    return zipStore([
      { name: "[Content_Types].xml", data: contentTypes },
      { name: "_rels/.rels", data: rels },
      { name: "word/document.xml", data: documentXml },
      { name: "word/styles.xml", data: stylesXml },
      { name: "word/_rels/document.xml.rels", data: docRels }
    ]);
  }

  /* ---------------- Import: DOCX / PDF / pasted text ---------------- */
  async function extractDocxText(buf) {
    const xmlBytes = await unzipEntry(buf, "word/document.xml");
    const xml = new TextDecoder().decode(xmlBytes);
    return xml
      .replace(/<w:tab[^>]*\/>/g, "\t")
      .replace(/<\/w:p>/g, "\n")
      .replace(/<[^>]+>/g, "")
      .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
      .replace(/\n{3,}/g, "\n\n").trim();
  }
  async function extractPdfText(buf) {
    /* Best-effort text extraction from FlateDecode content streams.
       Works for most text-based CV PDFs; scanned/image PDFs have no text. */
    const bytes = new Uint8Array(buf);
    const latin = new TextDecoder("latin1").decode(bytes);
    if (!latin.startsWith("%PDF")) throw new Error("That file is not a PDF.");
    const texts = [];
    const streamRe = /stream\r?\n/g;
    let m;
    while ((m = streamRe.exec(latin)) !== null) {
      const start = m.index + m[0].length;
      const end = latin.indexOf("endstream", start);
      if (end < 0) break;
      const header = latin.slice(Math.max(0, m.index - 400), m.index);
      const lenMatch = header.match(/\/Length\s+(\d+)/);
      let data = lenMatch
        ? bytes.slice(start, start + Number(lenMatch[1]))
        : bytes.slice(start, end);
      if (!lenMatch) {
        while (data.length && (data[data.length - 1] === 10 || data[data.length - 1] === 13))
          data = data.slice(0, -1);
      }
      if (/FlateDecode/.test(header) && typeof DecompressionStream !== "undefined") {
        try {
          const stream = new Blob([data]).stream()
            .pipeThrough(new DecompressionStream("deflate"));
          data = new Uint8Array(await new Response(stream).arrayBuffer());
        } catch (e) { continue; }
      }
      const content = new TextDecoder("latin1").decode(data);
      if (!/\b(Tj|TJ|')\b/.test(content) && !content.includes("Tj") && !content.includes("TJ")) continue;
      const parts = [];
      const strRe = /\((?:\\.|[^()\\])*\)\s*(?:Tj|')|\[(?:[^\]])*\]\s*TJ/g;
      let sm;
      while ((sm = strRe.exec(content)) !== null) {
        const chunk = sm[0];
        const inner = [...chunk.matchAll(/\((?:\\.|[^()\\])*\)/g)]
          .map(x => x[0].slice(1, -1)
            .replace(/\\n/g, "\n").replace(/\\r/g, "").replace(/\\t/g, " ")
            .replace(/\\([()\\])/g, "$1")
            .replace(/\\(\d{3})/g, (a, o) => String.fromCharCode(parseInt(o, 8))));
        if (inner.length) parts.push(inner.join(""));
      }
      if (parts.length) texts.push(parts.join("\n"));
    }
    const text = texts.join("\n").replace(/[ \t]{2,}/g, " ").trim();
    if (text.length < 40)
      throw new Error("No readable text found in that PDF. It may be a scanned image — paste the CV text instead.");
    return text;
  }
  function parseCvText(text) {
    /* Best-effort: fills what it can find; user corrects everything. */
    const s = blankCV("Imported CV");
    const rawLines = String(text || "").split(/\n+/).map(l => l.trim()).filter(Boolean);
    const joined = rawLines.join("\n");
    const email = joined.match(/[\w.+-]+@[\w-]+\.[\w.]+/);
    if (email) s.personal.email = email[0];
    const phone = joined.match(/(\+?\d[\d\s-]{9,}\d)/);
    if (phone && phone[1].replace(/\D/g, "").length >= 10) s.personal.phone = phone[1].trim();
    const li = joined.match(/linkedin\.com\/[^\s]+/i);
    if (li) s.personal.linkedin = li[0];
    const gh = joined.match(/github\.com\/[^\s]+/i);
    if (gh) s.personal.github = gh[0];
    const nameLine = rawLines.find(l =>
      l.length >= 3 && l.length <= 45 && /^[A-Za-z][A-Za-z .'-]+$/.test(l) &&
      !/curriculum|resume|cv|profile|summary|experience|education|skills/i.test(l));
    if (nameLine) s.personal.name = nameLine.replace(/\s+/g, " ");
    const titleLine = rawLines.find(l =>
      /(engineer|developer|teacher|nurse|accountant|executive|manager|designer|officer|technician|doctor|pharmacist|analyst|consultant|supervisor|assistant|specialist)/i.test(l) &&
      l.length <= 60 && l !== nameLine);
    if (titleLine) s.personal.title = titleLine;
    /* section splitting by common headings */
    const heads = [
      ["summary", /^(professional\s+)?(summary|profile|objective|about)/i],
      ["experience", /^(work\s+)?(experience|employment|career history)/i],
      ["education", /^education/i],
      ["skills", /^(technical\s+)?skills/i],
      ["projects", /^projects/i],
      ["languages", /^languages/i],
      ["certifications", /^(certifications|certificates|courses)/i]
    ];
    const buckets = {}; let current = "summary";
    rawLines.forEach(l => {
      const hit = heads.find(([, re]) => re.test(l) && l.length <= 45);
      if (hit) { current = hit[0]; return; }
      if (l === nameLine || l === titleLine) return;
      (buckets[current] = buckets[current] || []).push(l);
    });
    if (buckets.summary) s.summary = buckets.summary.join(" ").slice(0, 1200);
    if (buckets.skills) {
      const skillText = buckets.skills.join(", ");
      s.lists.skills = skillText.split(/[,•|·]/).map(x => x.trim())
        .filter(x => x.length >= 2 && x.length <= 45).slice(0, 30)
        .map(n => Object.assign(blankItem("skills"), { name: n }));
    }
    if (buckets.languages) {
      s.lists.languages = buckets.languages.join(", ").split(/[,•|·]/)
        .map(x => x.trim()).filter(x => x.length >= 2 && x.length <= 40).slice(0, 10)
        .map(n => Object.assign(blankItem("languages"), { name: n }));
    }
    if (buckets.experience && buckets.experience.length) {
      s.lists.experience = [Object.assign(blankItem("experience"), {
        title: s.personal.title || "Imported experience — please split into jobs",
        duties: buckets.experience.join("\n").slice(0, 4000)
      })];
    }
    if (buckets.education && buckets.education.length) {
      s.lists.education = [Object.assign(blankItem("education"), {
        degree: buckets.education[0].slice(0, 120),
        institute: (buckets.education[1] || "").slice(0, 120)
      })];
    }
    if (buckets.projects && buckets.projects.length) {
      s.lists.projects = [Object.assign(blankItem("projects"), {
        name: "Imported projects — please split",
        desc: buckets.projects.join("\n").slice(0, 2000)
      })];
    }
    if (buckets.certifications) {
      s.lists.certifications = buckets.certifications.slice(0, 10)
        .map(n => Object.assign(blankItem("certifications"), { name: n.slice(0, 120) }));
    }
    s.label = (s.personal.name || "Imported") + " CV";
    return s;
  }

  window.AbsloCV = {
    esc, uid, lines, hasUrdu, TEMPLATES, FONTS, SECTION_DEFS, LIST_FIELDS, EDU_LEVELS,
    ASIDE_SECTIONS, blankItem, blankCV, sampleCV, loadStore, saveStore, activeCV,
    normalizeCV, renderCV, sectionHtml, sectionTitle, cvPlainText, fileBaseName,
    checkCV, parseDateLoose, scrubText, personalIdentifiers, buildPlaceholders, restorePlaceholders,
    buildAiPayload, buildDocx, extractDocxText, extractPdfText, parseCvText, zipStore
  };
})();
