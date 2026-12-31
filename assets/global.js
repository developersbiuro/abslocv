/* AbsloCV global layer: target job markets, guidance profiles, JD matcher,
   skill suggestions, interface languages, version diff, completion.
   Everything is local and rule-based; nothing is sent anywhere. */
(function () {
  "use strict";
  const REGIONS = [
    ["North America", ["United States", "Canada", "Mexico"]],
    ["Europe", ["United Kingdom", "Ireland", "Germany", "France", "Netherlands",
      "Switzerland", "Sweden", "Norway", "Denmark", "Spain", "Italy", "Portugal",
      "Poland", "Other European countries"]],
    ["Asia", ["Pakistan", "India", "Bangladesh", "China", "Japan", "Singapore",
      "Malaysia", "Indonesia", "Philippines", "South Korea"]],
    ["Middle East and Gulf", ["United Arab Emirates", "Saudi Arabia", "Qatar",
      "Kuwait", "Bahrain", "Oman", "Other Middle Eastern countries"]],
    ["Oceania", ["Australia", "New Zealand"]],
    ["Other markets", ["South Africa", "Brazil", "Other countries",
      "General International CV"]]
  ];
  const COUNTRIES = REGIONS.flatMap(r => r[1]);
  const GULF = ["United Arab Emirates", "Saudi Arabia", "Qatar", "Kuwait",
    "Bahrain", "Oman", "Other Middle Eastern countries"];
  const EUROPE = REGIONS[1][1];

  /* Guidance profiles — recommendations, never rigid rules. */
  function profileFor(country) {
    const base = { term: "CV", paper: "A4", dateFormat: "Jan 2025 (month + year)",
      photo: "Usually not expected; add only if the employer asks.",
      personal: "Keep personal details minimal: name, city/country and contact details.",
      spelling: "Use one consistent spelling style throughout.",
      order: ["summary", "experience", "education", "skills"],
      templates: ["ats", "classic", "minimal"], label: "General International CV" };
    if (country === "United States") return Object.assign(base, {
      term: "Resume", paper: "Letter", label: "US Resume",
      dateFormat: "January 2025 (month + year); US numeric dates are MM/DD/YYYY",
      photo: "Do not include a photo for most US applications.",
      personal: "No photo, date of birth, gender, marital status or nationality. City + state is enough.",
      spelling: "US spelling (organize, center, program).",
      templates: ["ats", "classic", "minimal", "executive"] });
    if (country === "Canada") return Object.assign(base, {
      term: "Resume", paper: "Letter", label: "Canadian Resume",
      photo: "Do not include a photo for most Canadian applications.",
      personal: "No photo or sensitive personal details. City + province is enough.",
      spelling: "Canadian spelling mixes British and US forms; be consistent.",
      templates: ["ats", "classic", "minimal"] });
    if (country === "United Kingdom" || country === "Ireland") return Object.assign(base, {
      term: "CV", paper: "A4", label: "UK CV",
      photo: "Photos are not expected on UK CVs.",
      personal: "No date of birth, gender or marital status. Town/city only, no full address.",
      spelling: "British spelling (organise, centre, programme where apt).",
      templates: ["ats", "classic", "teacher", "finance"] });
    if (EUROPE.includes(country)) return Object.assign(base, {
      term: "CV", paper: "A4", label: "Europass-inspired CV",
      photo: "Practice varies: common in Germany and some EU countries, uncommon in others. Follow the job ad.",
      personal: "Nationality/work-authorisation only if relevant and you choose to add it.",
      spelling: "Match the job ad language; British spelling for English CVs in Europe.",
      templates: ["europass", "ats", "classic", "teacher"] });
    if (country === "Australia") return Object.assign(base, {
      term: "Resume / CV", paper: "A4", label: "Australian CV",
      photo: "Photos are generally not expected in Australia.",
      personal: "No photo, date of birth or marital status. Suburb/city + state is enough.",
      spelling: "Australian (British-style) spelling.",
      templates: ["ats", "classic", "modern"] });
    if (country === "New Zealand") return Object.assign(base, {
      term: "CV", paper: "A4", label: "New Zealand CV",
      photo: "Photos are generally not expected in New Zealand.",
      personal: "Keep personal details minimal; referees often listed or on request.",
      spelling: "New Zealand (British-style) spelling.",
      templates: ["ats", "classic", "modern"] });
    if (GULF.includes(country)) return Object.assign(base, {
      term: "CV", paper: "A4", label: "Gulf-region CV",
      photo: "A professional photo is commonly expected for many Gulf applications.",
      personal: "Nationality, visa status and driving licence are often relevant — add only what is true and you choose to share.",
      spelling: "British or US spelling both appear; be consistent.",
      templates: ["gulf", "modern", "classic", "engineering"] });
    if (country === "Pakistan") return Object.assign(base, {
      term: "CV", paper: "A4", label: "Pakistani CV",
      photo: "A photo is common for local applications; portals often prefer no photo.",
      personal: "Father's name/CNIC only where an employer or bio-data form asks for them.",
      spelling: "British spelling is standard in Pakistan.",
      templates: ["biodata", "modern", "ats", "fresh"] });
    if (country === "India") return Object.assign(base, {
      term: "Resume / CV", paper: "A4", label: "Indian CV",
      photo: "Photos appear in some sectors; most tech/portal applications skip them.",
      personal: "Keep sensitive details out unless a form explicitly asks.",
      spelling: "British/Indian spelling is standard.",
      templates: ["ats", "modern", "it", "classic"] });
    return base;
  }

  /* ---------- Job Description Matcher (local, rule-based) ---------- */
  const STOP = new Set(("the and for with you your our are will have has this that from " +
    "work team role job candidate experience years year skills ability strong good " +
    "including include required requirements responsibilities qualifications preferred " +
    "plus using use used day days all any per etc who what when where which while " +
    "about into over under more most other some such than then them they their " +
    "we us an as at be by in is it of on or to a").split(" "));
  const SKILL_TERMS = ["javascript", "typescript", "python", "java", "sql", "excel",
    "power bi", "tableau", "react", "node", "html", "css", "php", "wordpress", "seo",
    "google analytics", "crm", "salesforce", "sap", "quickbooks", "tally", "autocad",
    "photoshop", "illustrator", "figma", "canva", "communication", "negotiation",
    "customer service", "project management", "data analysis", "accounting", "audit",
    "teaching", "nursing", "patient care", "driving", "forklift", "welding",
    "electrical", "mechanical", "civil", "surveying", "procurement", "logistics",
    "inventory", "marketing", "social media", "content writing", "copywriting",
    "translation", "typing", "ms office", "microsoft office", "word", "powerpoint",
    "leadership", "team management", "problem solving", "time management",
    "quality control", "hse", "safety", "first aid", "cpr", "ielts", "arabic",
    "english", "urdu", "german", "french", "spanish", "machine learning", "aws",
    "azure", "docker", "kubernetes", "git", "linux", "networking", "cyber security",
    "financial reporting", "bookkeeping", "payroll", "recruitment", "hr",
    "business development", "b2b sales", "retail sales", "cash handling"];
  function matchJobDescription(cvText, jdText) {
    const cv = " " + String(cvText || "").toLowerCase() + " ";
    const jd = String(jdText || "").toLowerCase();
    const inJd = SKILL_TERMS.filter(t => jd.includes(t));
    const present = inJd.filter(t => cv.includes(t));
    const missing = inJd.filter(t => !cv.includes(t));
    const freq = {};
    jd.replace(/[^a-z0-9+#. ]/g, " ").split(/\s+/).forEach(w => {
      if (w.length > 3 && !STOP.has(w)) freq[w] = (freq[w] || 0) + 1;
    });
    const keywords = Object.entries(freq).sort((a, b) => b[1] - a[1])
      .slice(0, 25).map(([w, n]) => ({ word: w, count: n, inCv: cv.includes(w) }));
    const coverage = inJd.length
      ? Math.round((present.length / inJd.length) * 100) : null;
    return { present, missing, keywords, coverage,
      note: "Keyword coverage of recognised skill terms only — not an ATS score. " +
        "Add a missing skill only if you truly have it." };
  }

  /* ---------- Skill suggestions by profession (local dataset) ---------- */
  const SKILL_SUGGESTIONS = {
    "Sales": ["B2B Sales", "Negotiation", "CRM Software", "MS Excel", "Customer Service", "Market Research"],
    "Developer": ["JavaScript", "HTML", "CSS", "Git", "SQL", "REST APIs", "Problem Solving"],
    "Teacher": ["Lesson Planning", "Classroom Management", "Assessment", "MS Office", "Communication"],
    "Nurse": ["Patient Care", "Vital Signs", "Medication Administration", "First Aid", "Record Keeping"],
    "Accountant": ["Bookkeeping", "MS Excel", "QuickBooks", "Financial Reporting", "Payroll", "Audit Support"],
    "Engineer": ["AutoCAD", "Project Management", "Quality Control", "MS Office", "Technical Reporting"],
    "Designer": ["Photoshop", "Illustrator", "Figma", "Canva", "Typography"],
    "Marketing": ["SEO", "Social Media", "Content Writing", "Google Analytics", "Email Marketing"],
    "Customer Service": ["Communication", "CRM Software", "Problem Solving", "Typing", "MS Office"],
    "Driver": ["Defensive Driving", "Route Planning", "Vehicle Inspection", "Customer Service"],
    "General": ["Communication", "MS Office", "Time Management", "Teamwork", "Problem Solving"]
  };
  function skillSuggestions(title) {
    const t = String(title || "").toLowerCase();
    const key = Object.keys(SKILL_SUGGESTIONS).find(k =>
      k !== "General" && t.includes(k.toLowerCase().split(" ")[0]));
    return { profession: key || "General",
      skills: SKILL_SUGGESTIONS[key || "General"] };
  }

  /* ---------- Interface languages (chrome labels; CV content unchanged) ---------- */
  const I18N = {
    en: { name: "English", dir: "ltr", t: { steps: ["Personal Details", "Professional Summary", "Work Experience", "Education", "Skills", "Projects", "Additional Sections", "Design", "Download"], back: "Back", next: "Next", preview: "Preview", edit: "Edit", saved: "✓ Saved", myCvs: "My CVs" } },
    ur: { name: "اردو (Urdu)", dir: "rtl", t: { steps: ["ذاتی تفصیلات", "پیشہ ورانہ خلاصہ", "کام کا تجربہ", "تعلیم", "مہارتیں", "منصوبے", "اضافی حصے", "ڈیزائن", "ڈاؤن لوڈ"], back: "پیچھے", next: "اگلا", preview: "پیش نظارہ", edit: "ترمیم", saved: "✓ محفوظ", myCvs: "میری CVs" } },
    ar: { name: "العربية (Arabic)", dir: "rtl", t: { steps: ["البيانات الشخصية", "الملخص المهني", "الخبرة العملية", "التعليم", "المهارات", "المشاريع", "أقسام إضافية", "التصميم", "تنزيل"], back: "رجوع", next: "التالي", preview: "معاينة", edit: "تحرير", saved: "✓ تم الحفظ", myCvs: "سيرتي الذاتية" } },
    es: { name: "Español (Spanish)", dir: "ltr", t: { steps: ["Datos personales", "Resumen profesional", "Experiencia laboral", "Educación", "Habilidades", "Proyectos", "Secciones adicionales", "Diseño", "Descargar"], back: "Atrás", next: "Siguiente", preview: "Vista previa", edit: "Editar", saved: "✓ Guardado", myCvs: "Mis CV" } },
    fr: { name: "Français (French)", dir: "ltr", t: { steps: ["Informations personnelles", "Résumé professionnel", "Expérience professionnelle", "Formation", "Compétences", "Projets", "Sections supplémentaires", "Design", "Télécharger"], back: "Retour", next: "Suivant", preview: "Aperçu", edit: "Modifier", saved: "✓ Enregistré", myCvs: "Mes CV" } },
    de: { name: "Deutsch (German)", dir: "ltr", t: { steps: ["Persönliche Daten", "Berufsprofil", "Berufserfahrung", "Bildung", "Kenntnisse", "Projekte", "Weitere Abschnitte", "Design", "Herunterladen"], back: "Zurück", next: "Weiter", preview: "Vorschau", edit: "Bearbeiten", saved: "✓ Gespeichert", myCvs: "Meine Lebensläufe" } }
  };

  /* ---------- Version comparison + completion ---------- */
  function diffLines(aText, bText) {
    const a = String(aText || "").split("\n").map(x => x.trim()).filter(Boolean);
    const b = String(bText || "").split("\n").map(x => x.trim()).filter(Boolean);
    const setA = new Set(a), setB = new Set(b);
    return { onlyA: a.filter(x => !setB.has(x)), onlyB: b.filter(x => !setA.has(x)),
      common: a.filter(x => setB.has(x)).length };
  }
  function completion(s) {
    const checks = [
      ["Name", Boolean(s.personal.name.trim())],
      ["Contact (email or phone)", Boolean(s.personal.email.trim() || s.personal.phone.trim())],
      ["Professional title", Boolean(s.personal.title.trim())],
      ["Summary", Boolean(s.summary.trim())],
      ["Work experience", s.lists.experience.some(x => x.title || x.company)],
      ["Education", s.lists.education.some(x => x.degree || x.institute)],
      ["Skills (3+)", s.lists.skills.filter(x => x.name).length >= 3],
      ["Target job market", Boolean(s.targetCountry)],
      ["Languages", s.lists.languages.some(x => x.name)]
    ];
    const done = checks.filter(c => c[1]).length;
    return { percent: Math.round((done / checks.length) * 100),
      missing: checks.filter(c => !c[1]).map(c => c[0]), checks };
  }

  window.AbsloGlobal = { REGIONS, COUNTRIES, profileFor, matchJobDescription,
    skillSuggestions, SKILL_SUGGESTIONS, I18N, diffLines, completion };
})();
