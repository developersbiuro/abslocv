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
    { id: "ats-essential", name: "ATS Essential", ats: true, cat: "ATS & Traditional", layout: "single", tags: ['ats', 'minimal'], accent: "#AAAAAA", dark: "#333333", market: "Global",
      desc: "Plain single column, standard headings, no photo. Safest portal format." },
    { id: "classic-chron", name: "Classic Chronological", ats: true, cat: "ATS & Traditional", layout: "single", tags: ['ats', 'corporate'], accent: "#526A85", dark: "#123A63", market: "Global",
      desc: "Reverse-chronological career history with centred name and double rules." },
    { id: "ats-modern", name: "ATS Modern", ats: true, cat: "ATS & Traditional", layout: "single", tags: ['ats', 'modern'], accent: "#477CA8", dark: "#174A7E", market: "Global",
      desc: "Modern sans single column with teal rules; parses cleanly in portals." },
    { id: "hybrid", name: "Hybrid Professional", ats: true, cat: "ATS & Traditional", layout: "single", tags: ['ats', 'modern'], accent: "#829AB1", dark: "#243B53", market: "Global",
      desc: "Skills summary first, then chronology. Single column, standard headings." },
    { id: "skills-focus", name: "Skills Focus", ats: false, cat: "ATS & Traditional", layout: "cols2", tags: ['ats', 'career'], accent: "#DCE6F1", dark: "#1E4976", market: "Global",
      desc: "Competency-led single column for career changers and functional CVs." },
    { id: "compact", name: "Compact One-Page", ats: true, cat: "ATS & Traditional", layout: "single", tags: ['ats', 'minimal'], accent: "#6B7280", dark: "#202A35", market: "Global",
      desc: "Tight spacing and small headings to fit one page without cramming." },
    { id: "minimal", name: "Swiss Minimal", ats: true, cat: "Modern & Minimal", layout: "single", tags: ['minimal', 'ats'], accent: "#2563EB", dark: "#111827", market: "Global",
      desc: "Black-and-white grid, no photo, generous whitespace." },
    { id: "editorial", name: "Editorial Serif", ats: false, cat: "Modern & Minimal", layout: "single", tags: ['modern', 'creative'], accent: "#536B58", dark: "#222222", market: "Global",
      desc: "Magazine serif, centred contact, quiet hairlines." },
    { id: "mono", name: "Mono Professional", ats: false, cat: "Modern & Minimal", layout: "cols2", tags: ['minimal', 'ats'], accent: "#737373", dark: "#171717", market: "Global",
      desc: "Monospaced text-first layout, single column." },
    { id: "modern", name: "Contemporary Minimal", ats: false, cat: "Modern & Minimal", layout: "cols2", tags: ['modern'], accent: "#E0A458", dark: "#293241", market: "Global",
      desc: "Slate header with skills sidebar for direct email applications." },
    { id: "modern-split", name: "Modern Split", ats: false, cat: "Modern & Minimal", layout: "cols2", tags: ['modern'], accent: "#D9E2EC", dark: "#17324D", market: "Global",
      desc: "Split header band with right rail for skills and languages." },
    { id: "elegant-sidebar", name: "Elegant Sidebar", ats: false, cat: "Modern & Minimal", layout: "cols2", tags: ['modern', 'creative'], accent: "#B89B65", dark: "#202B3C", market: "Global",
      desc: "Left tinted sidebar, refined serif name, calm spacing." },
    { id: "executive", name: "Executive Prestige", ats: false, cat: "Executive & Corporate", layout: "single", tags: ['corporate', 'executive'], accent: "#C5A46D", dark: "#102A43", market: "Global",
      desc: "Dark centred header with gold rules for senior leadership." },
    { id: "leader", name: "Leadership Pro", ats: false, cat: "Executive & Corporate", layout: "cols2", tags: ['corporate', 'executive'], accent: "#D7E3ED", dark: "#183B56", market: "Global",
      desc: "Boardroom layout, tinted sidebar, achievement focus." },
    { id: "board", name: "Board Director", ats: false, cat: "Executive & Corporate", layout: "single", tags: ['corporate', 'executive'], accent: "#A78B58", dark: "#17212B", market: "Global",
      desc: "Formal serif, governance and board-appointment emphasis." },
    { id: "consulting", name: "Consulting Pro", ats: true, cat: "Executive & Corporate", layout: "single", tags: ['corporate', 'ats'], accent: "#73869B", dark: "#16324F", market: "Global",
      desc: "Section labels in a left rail; single column, ATS-safe." },
    { id: "finance", name: "Finance Professional", ats: false, cat: "Executive & Corporate", layout: "single", tags: ['corporate', 'industry', 'ats', 'finance'], accent: "#526579", dark: "#1F2937", market: "Global",
      desc: "Sober single column, aligned tabular dates." },
    { id: "classic", name: "Corporate Classic", ats: false, cat: "Executive & Corporate", layout: "cols2", tags: ['corporate', 'ats'], accent: "#52718C", dark: "#142B45", market: "Global",
      desc: "Traditional corporate single column, portal-safe." },
    { id: "it", name: "Software Engineer", ats: false, cat: "Technology & Digital", layout: "cols2", tags: ['tech'], accent: "#36A3A5", dark: "#142536", market: "Global",
      desc: "Dark header, skills-forward sidebar for engineers." },
    { id: "data", name: "Data Science & AI", ats: false, cat: "Technology & Digital", layout: "cols2", tags: ['tech'], accent: "#7288C5", dark: "#243B67", market: "Global",
      desc: "Analytical layout with tools rail and project emphasis." },
    { id: "cyber", name: "Cybersecurity", ats: false, cat: "Technology & Digital", layout: "cols2", tags: ['tech'], accent: "#4B9B8A", dark: "#172A3A", market: "Global",
      desc: "Terminal-inspired headings, certifications prominent." },
    { id: "product", name: "Product Manager", ats: false, cat: "Technology & Digital", layout: "cols2", tags: ['tech', 'modern'], accent: "#3D78A5", dark: "#172F4B", market: "Global",
      desc: "Outcome-led layout with metrics sidebar." },
    { id: "itsystems", name: "IT Systems", ats: false, cat: "Technology & Digital", layout: "cols2", tags: ['tech', 'ats'], accent: "#647F91", dark: "#233746", market: "Global",
      desc: "Structured single column for systems and support roles." },
    { id: "devops", name: "DevOps & Cloud", ats: false, cat: "Technology & Digital", layout: "cols2", tags: ['tech'], accent: "#3D9A9A", dark: "#182B3A", market: "Global",
      desc: "Cloud/platform layout, stack sidebar, squared chips." },
    { id: "sales", name: "Marketing & Growth", ats: false, cat: "Business & Creative", layout: "single", tags: ['creative', 'modern'], accent: "#D78A45", dark: "#253858", market: "Global",
      desc: "Warm header leading with campaigns and results." },
    { id: "sales-pro", name: "Sales Professional", ats: false, cat: "Business & Creative", layout: "single", tags: ['corporate'], accent: "#4D83A8", dark: "#193B59", market: "Global",
      desc: "Target-and-territory layout with achievement bullets." },
    { id: "operations", name: "Project & Operations", ats: false, cat: "Business & Creative", layout: "cols2", tags: ['career', 'corporate'], accent: "#9BB7A5", dark: "#284B43", market: "Global",
      desc: "Delivery-focused with tools-and-methods sidebar." },
    { id: "hr", name: "HR & People", ats: false, cat: "Business & Creative", layout: "cols2", tags: ['corporate', 'modern'], accent: "#A7B9C8", dark: "#30475E", market: "Global",
      desc: "Warm people-first layout, soft sidebar tint." },
    { id: "designer", name: "UX/UI Designer", ats: false, cat: "Business & Creative", layout: "cols2", tags: ['creative'], accent: "#7964A8", dark: "#252238", market: "Global",
      desc: "Left portfolio sidebar, project-led main column." },
    { id: "graphic", name: "Graphic & Brand", ats: false, cat: "Business & Creative", layout: "single", tags: ['creative'], accent: "#D89A34", dark: "#202020", market: "Global",
      desc: "Large light name, quiet rules, portfolio-forward." },
    { id: "medical", name: "Healthcare", ats: false, cat: "Industry & Career", layout: "cols2", tags: ['industry', 'healthcare'], accent: "#A8D5CC", dark: "#145C59", market: "Global",
      desc: "Clean clinical layout; licences easy to scan." },
    { id: "engineering", name: "Engineering", ats: false, cat: "Industry & Career", layout: "cols2", tags: ['industry'], accent: "#829AB1", dark: "#243B53", market: "Global",
      desc: "Structured squared layout for engineers." },
    { id: "education", name: "Education", ats: false, cat: "Industry & Career", layout: "cols2", tags: ['industry', 'education'], accent: "#9B8CB5", dark: "#40345B", market: "Global",
      desc: "Teaching layout with subjects and outcomes sidebar." },
    { id: "legal", name: "Legal & Compliance", ats: false, cat: "Industry & Career", layout: "single", tags: ['industry', 'ats'], accent: "#9B835D", dark: "#202A35", market: "Global",
      desc: "Formal serif single column, matter/practice emphasis." },
    { id: "teacher", name: "Academic & Research", ats: false, cat: "Industry & Career", layout: "single", tags: ['industry', 'ats', 'academic'], accent: "#8797AD", dark: "#293A55", market: "Global",
      desc: "Serif single column with publications room." },
    { id: "fresh", name: "Graduate & Early Career", ats: false, cat: "Industry & Career", layout: "cols2", tags: ['fresh', 'career', 'graduate'], accent: "#9FC5C1", dark: "#235C65", market: "Global",
      desc: "Education, projects and skills first." },
    { id: "us", name: "United States Resume", ats: true, cat: "Country-Specific", layout: "single", tags: ['international', 'ats'], accent: "#64748B", dark: "#202A35", market: "United States",
      desc: "US convention: no photo, Letter-friendly, results bullets." },
    { id: "uk", name: "United Kingdom CV", ats: false, cat: "Country-Specific", layout: "cols2", tags: ['international', 'ats'], accent: "#829AB1", dark: "#183B56", market: "United Kingdom",
      desc: "UK convention: no photo, personal statement first." },
    { id: "europass", name: "European CV", ats: false, cat: "Country-Specific", layout: "single", tags: ['international'], accent: "#D6E3F5", dark: "#003399", market: "Europe",
      desc: "European structured layout with labelled sections." },
    { id: "gulf", name: "GCC Professional CV", ats: false, cat: "Country-Specific", layout: "gulf", tags: ['gulf', 'international'], accent: "#B59A70", dark: "#17324D", market: "GCC",
      desc: "Photo sidebar and personal details for UAE, Saudi, Qatar." }
  ];
  /* Saved CVs using a retired template id keep working. */
  const TEMPLATE_ALIASES = { ats: "ats-essential", biodata: "gulf", creative: "graphic", experienced: "hybrid", research: "teacher" };
  const templateById = id => TEMPLATES.find(t => t.id === (TEMPLATE_ALIASES[id] || id));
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
      custom: [], customDesign: null, referencesOnRequest: false, referencesPublic: false, declaration: "", signature: "", addedSections: []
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


  /* ---------------- Custom Made design tokens (AI or local preset) ----------------
     AI may ONLY choose design tokens from safe lists below. It never writes
     CV content. Every value is validated/clamped here before use, so a bad
     or hostile model response cannot inject CSS/HTML or unreadable colours. */
  const CUSTOM_LAYOUTS = ["single", "sidebar-right", "sidebar-left", "header-band"];
  const CUSTOM_HEADINGS = ["rule", "band", "accent-bar", "small-caps", "boxed"];
  const CUSTOM_PHOTO_SHAPES = ["circle", "rounded", "square", "none"];
  const CUSTOM_SPACING = { compact: 12, comfortable: 18, spacious: 24 };
  function hexOk(v) { return typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v.trim()); }
  function hexRgb(v) { const n = parseInt(v.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function luminance(v) {
    const c = hexRgb(v).map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function contrast(a, b) {
    const l1 = luminance(a), l2 = luminance(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }
  function mixHex(a, b, amt) {
    const A = hexRgb(a), B = hexRgb(b);
    return "#" + A.map((x, i) => Math.round(x + (B[i] - x) * amt).toString(16).padStart(2, "0")).join("");
  }
  function darkenUntil(v, bg, min) {
    let out = v.toLowerCase(), guard = 0;
    while (contrast(out, bg) < min && guard++ < 24) out = mixHex(out, "#000000", 0.12);
    return out;
  }
  function validateCustomDesign(raw, source) {
    raw = (raw && typeof raw === "object" && !Array.isArray(raw)) ? raw : {};
    const pick = (v, list, dflt) => list.includes(v) ? v : dflt;
    const col = (v, dflt) => hexOk(v) ? v.trim().toLowerCase() : dflt;
    let layout = pick(raw.layout, CUSTOM_LAYOUTS, "single");
    const sidebar = raw.sidebar === true || layout.startsWith("sidebar");
    if (sidebar && layout === "single") layout = "sidebar-right";
    if (!sidebar && layout.startsWith("sidebar")) layout = "single";
    const accent = darkenUntil(col(raw.accent, "#355c9a"), "#ffffff", 3);
    const headingColor = darkenUntil(col(raw.headingColor, "#1e293b"), "#ffffff", 4.5);
    const textColor = darkenUntil(col(raw.textColor, "#334155"), "#ffffff", 7);
    const headerBg = col(raw.headerBg, layout === "header-band" ? accent : "#ffffff");
    let headerText = col(raw.headerText, contrast(headerBg, "#ffffff") >= contrast(headerBg, "#111827") ? "#ffffff" : "#111827");
    if (contrast(headerBg, headerText) < 4.5)
      headerText = contrast(headerBg, "#ffffff") >= contrast(headerBg, "#111827") ? "#ffffff" : "#111827";
    const spacingName = pick(raw.spacing, Object.keys(CUSTOM_SPACING), "comfortable");
    const fontSize = Math.max(13, Math.min(15.5, Number(raw.fontSize) || 14.5));
    return {
      name: String(raw.name || "Custom Made").replace(/[<>"']/g, "").trim().slice(0, 40) || "Custom Made",
      layout, sidebar,
      accent, headingColor, textColor, headerBg, headerText,
      sidebarBg: mixHex(accent, "#ffffff", 0.92),
      font: pick(raw.font, FONTS.map(f => f.id), "sans"),
      headingStyle: pick(raw.headingStyle, CUSTOM_HEADINGS, "rule"),
      spacing: spacingName,
      photoShape: pick(raw.photoShape, CUSTOM_PHOTO_SHAPES, "circle"),
      fontSize,
      source: source === "ai" ? "ai" : "preset"
    };
  }
  /* Honest local fallback: keyword-matched style presets. NOT AI. */
  function presetDesignFromDescription(desc, industry, level) {
    const d = (" " + String(desc || "") + " " + String(industry || "") + " " + String(level || "") + " ").toLowerCase();
    const has = (...ws) => ws.some(w => d.includes(w));
    let raw;
    if (has("dark blue", "navy", "corporate", "bank", "finance", "executive", "formal"))
      raw = { name: "Navy Corporate", layout: "header-band", accent: "#355c9a", headingColor: "#17365d", textColor: "#2b3a4a", headerBg: "#14213d", headerText: "#ffffff", font: "sans", headingStyle: "rule", spacing: "comfortable", photoShape: "rounded" };
    else if (has("teal", "creative", "design", "colourful", "colorful", "modern", "fresh"))
      raw = { name: "Creative Teal", layout: "sidebar-right", sidebar: true, accent: "#0e7c7b", headingColor: "#0b4f4e", textColor: "#2f3e46", headerBg: "#ffffff", font: "humanist", headingStyle: "accent-bar", spacing: "comfortable", photoShape: "circle" };
    else if (has("minimal", "simple", "clean", "black", "white", "ats", "plain"))
      raw = { name: "Minimal Clean", layout: "single", accent: "#111111", headingColor: "#111111", textColor: "#222222", headerBg: "#ffffff", font: "sans", headingStyle: "small-caps", spacing: "spacious", photoShape: "none" };
    else if (has("green", "medical", "health", "nurse", "doctor"))
      raw = { name: "Clinical Green", layout: "sidebar-right", sidebar: true, accent: "#1e6b3a", headingColor: "#14532d", textColor: "#2f3e46", headerBg: "#eef7f0", font: "sans", headingStyle: "band", spacing: "comfortable", photoShape: "rounded" };
    else if (has("gold", "luxury", "premium", "senior", "director", "manager"))
      raw = { name: "Executive Gold", layout: "header-band", accent: "#8a6d1f", headingColor: "#5c4a08", textColor: "#33302a", headerBg: "#1c2733", headerText: "#ffffff", font: "serif", headingStyle: "rule", spacing: "spacious", photoShape: "circle" };
    else if (has("purple", "violet", "teacher", "academic", "education"))
      raw = { name: "Academic Violet", layout: "single", accent: "#5a4a7a", headingColor: "#33284d", textColor: "#34313d", headerBg: "#ffffff", font: "serif", headingStyle: "boxed", spacing: "comfortable", photoShape: "rounded" };
    else if (has("orange", "sales", "marketing", "warm", "bold"))
      raw = { name: "Warm Sales", layout: "header-band", accent: "#c2610e", headingColor: "#7a3c08", textColor: "#3a2f28", headerBg: "#c2610e", headerText: "#ffffff", font: "humanist", headingStyle: "accent-bar", spacing: "comfortable", photoShape: "circle" };
    else if (has("developer", "software", "it ", "tech", "engineer", "code"))
      raw = { name: "Tech Slate", layout: "sidebar-left", sidebar: true, accent: "#0e7c7b", headingColor: "#0d1b2a", textColor: "#2b3a4a", headerBg: "#0d1b2a", headerText: "#ffffff", font: "mono", headingStyle: "small-caps", spacing: "compact", photoShape: "square" };
    else if (has("gulf", "dubai", "uae", "saudi", "qatar", "photo"))
      raw = { name: "Gulf Photo", layout: "sidebar-left", sidebar: true, accent: "#0e7c7b", headingColor: "#0b2a4a", textColor: "#2b3a4a", headerBg: "#0b2a4a", headerText: "#ffffff", font: "sans", headingStyle: "rule", spacing: "comfortable", photoShape: "rounded" };
    else if (has("pink", "rose", "maroon", "red"))
      raw = { name: "Rose Professional", layout: "sidebar-right", sidebar: true, accent: "#7a2434", headingColor: "#5c1a28", textColor: "#3a2b2e", headerBg: "#ffffff", font: "humanist", headingStyle: "accent-bar", spacing: "comfortable", photoShape: "circle" };
    else
      raw = { name: "Custom Blue", layout: "sidebar-right", sidebar: true, accent: "#355c9a", headingColor: "#17365d", textColor: "#2b3a4a", headerBg: "#ffffff", font: "sans", headingStyle: "rule", spacing: "comfortable", photoShape: "circle" };
    return validateCustomDesign(raw, "preset");
  }
  const AI_TPL_CHOICES = {
    industry: ["general", "corporate", "it", "medical", "education", "finance", "sales", "engineering", "creative", "gulf"],
    style: ["corporate", "creative", "minimal", "executive", "fresh"],
    colourTheme: ["navy-blue", "teal", "emerald", "gold", "purple", "maroon", "orange", "black-white", "slate"],
    layout: ["single", "sidebar-right", "sidebar-left", "header-band"],
    photo: ["on", "off"],
    level: ["fresh", "experienced", "senior", "executive"]
  };
  function cleanTplChoices(c) {
    c = (c && typeof c === "object") ? c : {};
    const out = {};
    Object.keys(AI_TPL_CHOICES).forEach(k => {
      out[k] = AI_TPL_CHOICES[k].includes(c[k]) ? c[k] : AI_TPL_CHOICES[k][0];
    });
    if (!AI_TPL_CHOICES.layout.includes(c.layout)) out.layout = "sidebar-right";
    if (!AI_TPL_CHOICES.colourTheme.includes(c.colourTheme)) out.colourTheme = "navy-blue";
    if (!AI_TPL_CHOICES.level.includes(c.level)) out.level = "experienced";
    if (!AI_TPL_CHOICES.photo.includes(c.photo)) out.photo = "on";
    return out;
  }
  /* Honest local fallback from dropdown choices. NOT AI. */
  function presetDesignFromChoices(choices) {
    const c = cleanTplChoices(choices);
    const palettes = {
      "navy-blue": ["#355c9a", "#17365d", "#14213d"], "teal": ["#0e7c7b", "#0b4f4e", "#0b3b3a"],
      "emerald": ["#1e6b3a", "#14532d", "#123524"], "gold": ["#8a6d1f", "#5c4a08", "#1c2733"],
      "purple": ["#5a4a7a", "#33284d", "#2a2140"], "maroon": ["#7a2434", "#5c1a28", "#3d1220"],
      "orange": ["#c2610e", "#7a3c08", "#8a4508"], "black-white": ["#111111", "#111111", "#111111"],
      "slate": ["#475569", "#1e293b", "#202a36"]
    };
    const [accent, heading, headerBg] = palettes[c.colourTheme];
    const fonts = { corporate: "sans", creative: "humanist", minimal: "sans", executive: "serif", fresh: "humanist" };
    const headings = { corporate: "rule", creative: "accent-bar", minimal: "small-caps", executive: "rule", fresh: "band" };
    const names = { corporate: "Corporate", creative: "Creative", minimal: "Minimal", executive: "Executive", fresh: "Fresh" };
    return validateCustomDesign({
      name: names[c.style] + " " + c.colourTheme.replace(/-/g, " ").replace(/\b\w/g, x => x.toUpperCase()),
      layout: c.style === "minimal" && c.layout !== "header-band" ? "single" : c.layout,
      sidebar: c.layout.startsWith("sidebar"),
      accent, headingColor: heading, textColor: "#2b3a4a",
      headerBg: c.layout === "header-band" ? headerBg : "#ffffff",
      headerText: "#ffffff",
      font: c.industry === "it" ? "mono" : fonts[c.style],
      headingStyle: headings[c.style],
      spacing: c.level === "fresh" ? "comfortable" : (c.style === "executive" ? "spacious" : "comfortable"),
      photoShape: c.photo === "off" ? "none" : (c.style === "corporate" ? "rounded" : "circle")
    }, "preset");
  }
  function presetDesignsFromChoices(choices) {
    const c = cleanTplChoices(choices);
    const base = presetDesignFromChoices(c);
    const altLayout = c.layout === "single" ? "header-band"
      : c.layout === "header-band" ? "sidebar-right"
      : c.layout === "sidebar-right" ? "sidebar-left" : "sidebar-right";
    const v2 = validateCustomDesign(Object.assign({}, base, {
      name: base.name + " II", layout: altLayout, sidebar: altLayout.startsWith("sidebar"),
      headingStyle: base.headingStyle === "rule" ? "accent-bar" : "rule",
      headerBg: altLayout === "header-band" ? base.headingColor : "#ffffff"
    }), "preset");
    const v3 = validateCustomDesign(Object.assign({}, base, {
      name: base.name + " III", layout: "single", sidebar: false,
      headingStyle: "band", spacing: "spacious",
      font: base.font === "serif" ? "sans" : "serif",
      headerBg: "#ffffff"
    }), "preset");
    return [base, v2, v3];
  }
  function applyCustomDesign(s, design) {
    const d = validateCustomDesign(design, design && design.source);
    s.customDesign = d;
    s.template = "custom";
    s.accent = d.accent; s.accentDark = d.headingColor;
    s.font = d.font; s.spacing = CUSTOM_SPACING[d.spacing]; s.fontSize = d.fontSize;
    if (d.photoShape === "none") s.showPhoto = false;
    return d;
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
    out.customDesign = out.customDesign ? validateCustomDesign(out.customDesign, out.customDesign.source) : null;
    if (out.template === "custom" && !out.customDesign) out.template = "modern";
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
    const cd = (s.template === "custom" && s.customDesign)
      ? validateCustomDesign(s.customDesign, s.customDesign.source) : null;
    const tpl = cd
      ? { id: "custom", name: cd.name, ats: false, cat: "Custom Made",
          layout: cd.layout.startsWith("sidebar") ? "cols2" : "single",
          accent: cd.accent, dark: cd.headingColor, desc: "Your custom-made design." }
      : (templateById(s.template) || TEMPLATES[2]);
    const font = FONTS.find(f => f.id === s.font) || FONTS[0];
    const p = s.personal;
    const contactBits = [[p.callingCode, p.phone].filter(Boolean).join(" "), p.email,
      p.whatsapp && p.whatsapp !== p.phone ? "WhatsApp: " + p.whatsapp : "",
      [p.address, p.city, p.region, p.postal, p.country].filter(Boolean).join(", "),
      p.linkedin, p.github, p.portfolio, p.website, ...lines(p.otherLinks)
    ].filter(x => x && String(x).trim());
    const photo = (s.showPhoto && !(cd && cd.photoShape === "none"))
      ? (p.photo ? `<img class="photo" src="${esc(p.photo)}" alt="">`
                 : `<div class="photo-fallback" aria-hidden="true">${esc(initials(p.name))}</div>`)
      : "";
    const order = s.sectionsOrder.filter(id => id !== "personalExtra" || s.showExtra || tpl.id === "gulf");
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
    const layoutClass = tpl.layout === "cols2"
      ? (cd && cd.layout === "sidebar-left" ? " cols-2 cols-2r" : " cols-2") : "";
    const headAside = tpl.layout === "gulf" && asideHtml ? `<aside>${asideHtml}</aside>` : "";
    const bodyAside = tpl.layout === "cols2" && asideHtml ? `<aside>${asideHtml}</aside>` : "";
    const style = `--accent:${esc(cd ? cd.accent : (s.accent || tpl.accent))};--accent-dark:${esc(cd ? cd.headingColor : (s.accentDark || tpl.dark))};` +
      (cd ? `--cv-text:${cd.textColor};--cv-heading:${cd.headingColor};--cv-header-bg:${cd.headerBg};--cv-header-text:${cd.headerText};--cv-sidebar-bg:${cd.sidebarBg};` : "") +
      `--cv-font:${font.stack};--cv-pad:${Number(s.margin) || 44}px;--cv-gap:${Number(s.spacing) || 18}px;` +
      `font-size:${Number(s.fontSize) || 14.5}px`;
    const customClass = cd ? ` layout-${cd.layout} heading-${cd.headingStyle} photo-${cd.photoShape}` : "";
    return `<div class="cv t-${tpl.id}${customClass}${layoutClass}${s.pageSize === "Letter" ? " letter" : ""}" style="${style}" ${opts.id ? `id="${esc(opts.id)}"` : ""}>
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
    const tpl = s.template === "custom"
      ? { id: "custom", ats: false, name: (s.customDesign && s.customDesign.name) || "Custom Made" }
      : templateById(s.template);
    if (tpl && !tpl.ats)
      add("warn", "Template is design-led, not ATS-first",
        "Two columns and photos can be scrambled by job portals. For Rozee/Indeed/LinkedIn, switch to International Standard or Swiss Minimal.", "design");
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
    if (task === "templateDesign") {
      /* Design only: dropdown choices. No free-text prompt, no CV text,
         no personal data is sent. */
      return { payload: cleanTplChoices(extra.choices || extra), placeholderMap: {} };
    }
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
  function docxParagraph(text, style, bold, size, color, shade) {
    const pStyle = (style ? `<w:pStyle w:val="${style}"/>` : "") + (shade ? `<w:shd w:val="clear" w:fill="${shade}"/>` : "");
    const rPr = (bold || size || color)
      ? `<w:rPr>${bold ? "<w:b/>" : ""}${color ? `<w:color w:val="${color}"/>` : ""}${size ? `<w:sz w:val="${size}"/>` : ""}</w:rPr>` : "";
    return `<w:p><w:pPr>${pStyle}</w:pPr><w:r>${rPr}<w:t xml:space="preserve">${xmlEsc(text)}</w:t></w:r></w:p>`;
  }
  function buildDocx(s, coverText) {
    const body = [];
    if (coverText) {
      coverText.split(/\n/).forEach(l => body.push(docxParagraph(l, null, false, 22)));
    } else {
      const p = s.personal;
      const cd = (s.template === "custom" && s.customDesign)
        ? validateCustomDesign(s.customDesign, s.customDesign.source) : null;
      const tplD = templateById(s.template) || TEMPLATES[0];
      const headCol = cd ? cd.headingColor.slice(1).toUpperCase() : (s.accentDark || tplD.dark).slice(1).toUpperCase();
      const accentCol = cd ? cd.accent.slice(1).toUpperCase() : (s.accent || tplD.accent).slice(1).toUpperCase();
      body.push(docxParagraph(p.name || "Your Name", "Title", true, 40, headCol));
      if (p.title) body.push(docxParagraph(p.title, null, true, 26, accentCol));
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
        if (heading) body.push(docxParagraph(heading.textContent.toUpperCase(), "Heading1", true, 26, headCol, "EEF2F7"));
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
    const cdStyles = (s && s.template === "custom" && s.customDesign)
      ? validateCustomDesign(s.customDesign, s.customDesign.source) : null;
    const tplS = s ? templateById(s.template) : null;
    const docxFont = ({ sans: "Calibri", serif: "Georgia", humanist: "Trebuchet MS", mono: "Consolas" }
      [(cdStyles && cdStyles.font) || (s && s.font) || (tplS && tplS.id === "mono" ? "mono" : "sans")] || "Calibri");
    const docxHeading = cdStyles ? cdStyles.headingColor.slice(1).toUpperCase()
      : ((s && (s.accentDark || (tplS && tplS.dark))) || "#0B2A4A").slice(1).toUpperCase();
    const docxText = cdStyles ? cdStyles.textColor.slice(1).toUpperCase() : null;
    const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/>
<w:rPr><w:rFonts w:ascii="${docxFont}" w:hAnsi="${docxFont}"/><w:sz w:val="22"/>${docxText ? `<w:color w:val="${docxText}"/>` : ""}</w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/>
<w:rPr><w:b/><w:sz w:val="40"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/>
<w:pPr><w:spacing w:before="280" w:after="100"/><w:keepNext/></w:pPr>
<w:rPr><w:b/><w:sz w:val="26"/><w:color w:val="${docxHeading}"/></w:rPr></w:style>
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
    esc, uid, lines, hasUrdu, TEMPLATES, templateById, FONTS, SECTION_DEFS, LIST_FIELDS, EDU_LEVELS,
    ASIDE_SECTIONS, blankItem, blankCV, sampleCV, loadStore, saveStore, activeCV,
    normalizeCV, renderCV, sectionHtml, sectionTitle, cvPlainText, fileBaseName,
    checkCV, parseDateLoose, scrubText, personalIdentifiers, buildPlaceholders, restorePlaceholders,
    buildAiPayload, buildDocx, validateCustomDesign, presetDesignFromDescription, presetDesignFromChoices, presetDesignsFromChoices, cleanTplChoices, AI_TPL_CHOICES, applyCustomDesign, CUSTOM_LAYOUTS, CUSTOM_HEADINGS, CUSTOM_PHOTO_SHAPES, extractDocxText, extractPdfText, parseCvText, zipStore
  };
})();
