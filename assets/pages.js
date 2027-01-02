/* AbsloCV home previews, template gallery + checker page logic. */
(function () {
  "use strict";
  const C = window.AbsloCV;
  const esc = C.esc;
  const sample = C.sampleCV();

  function sampleFor(t) {
    const s = JSON.parse(JSON.stringify(sample));
    s.template = t.id; s.accent = t.accent; s.accentDark = t.dark;
    const CAREERS = {
      "ats-essential":["James Wilson","Operations Manager"],"classic-chron":["Margaret Chen","Finance Manager"],
      "ats-modern":["Liam O'Connor","Business Analyst"],"hybrid":["Priya Nair","Project Coordinator"],
      "skills-focus":["Tom Becker","Customer Success Lead"],"compact":["Emma Davis","Office Administrator"],
      minimal:["Noah Kim","Architect"],editorial:["Sofia Rossi","Editor"],mono:["Alex Novak","Technical Writer"],
      modern:["Daniel Carter","Senior Product Designer"],"modern-split":["Mia Thompson","Brand Strategist"],
      "elegant-sidebar":["Isabella Moreau","Interior Designer"],executive:["Sarah Mitchell","Chief Operating Officer"],
      leader:["David Osei","Managing Director"],board:["Helen Grant","Non-Executive Director"],
      consulting:["Raj Patel","Management Consultant"],finance:["Anna Kowalski","Senior Accountant"],
      classic:["Michael Brown","Operations Supervisor"],it:["Yuki Tanaka","Software Engineer"],
      data:["Fatima Al-Sayed","Data Scientist"],cyber:["Marcus Reid","Cybersecurity Analyst"],
      product:["Lena Fischer","Product Manager"],itsystems:["Carlos Mendez","Systems Administrator"],
      devops:["Aisha Bello","DevOps Engineer"],sales:["Zara Ahmed","Digital Marketing Manager"],
      "sales-pro":["Jack Murphy","Regional Sales Manager"],operations:["Nina Petrova","Operations Manager"],
      hr:["Grace Adeyemi","HR Business Partner"],designer:["Oliver Smith","UX/UI Designer"],
      graphic:["Chloe Dubois","Graphic Designer"],medical:["Dr. Hana Kim","Registered Nurse"],
      engineering:["Ahmed Hassan","Mechanical Engineer"],education:["Lucy Evans","Primary School Teacher"],
      legal:["Victoria Lane","Compliance Officer"],teacher:["Prof. Ivan Sokolov","Associate Professor"],
      fresh:["Ben Carter","Graduate Trainee"],us:["Jennifer Lee","Marketing Manager"],
      uk:["Charlotte Hughes","Project Manager"],europass:["Mateo Garcia","Civil Engineer"],
      gulf:["Omar Farouk","Site Engineer"]};
    const car = CAREERS[t.id];
    if (car) { s.personal.name = car[0]; s.personal.title = car[1];
      s.personal.email = car[0].toLowerCase().replace(/[^a-z ]/g,"").replace(/\s+/g,".") + "@example.com"; }
    if (!t.ats && typeof portrait === "function") { s.showPhoto = true;
      const skins=["#F2C9A4","#E8B48C","#C98A5E","#8A5A3B"], hairs=["#2A2118","#4A2F22","#1F2328","#6B6B6B"];
      const h=[...t.id].reduce((a,c)=>a+c.charCodeAt(0),0);
      s.personal.photo = portrait({bg:"#DCE6F2",ring:"#B9CBE4",skin:skins[h%4],hair:hairs[h%4],
        suit:t.dark,long:h%2===0,tie:h%3===0?t.accent:""}); }
    if (t.id === "gulf") {
      s.showExtra = true;
      s.extra = { fatherName: "Muhammad Raza", cnic: "35202-1234567-1",
        dob: "12 March 1998", gender: "Male", marital: "Single",
        nationality: "Pakistani", religion: "", passport: "", licence: "Car", visa: "" };
      s.hiddenSections = [];
    }
    return s;
  }

  /* Illustrated professional portrait (no real person) as an inline SVG
     data URI, so hero templates show a proper photo in the header. */
  function portrait(o) {
    const hair = o.long
      ? `<path d="M62 108c-6-44 8-76 38-76s44 32 38 76l-4 34H66z" fill="${o.hair}"/>`
      : `<path d="M66 78c0-26 15-42 34-42s34 16 34 42c0 4-2 6-5 4-4-14-13-20-29-20s-25 6-29 20c-3 2-5 0-5-4z" fill="${o.hair}"/>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">` +
      `<rect width="200" height="200" fill="${o.bg}"/>` +
      `<circle cx="100" cy="86" r="62" fill="${o.ring}"/>` + hair +
      `<ellipse cx="100" cy="86" rx="30" ry="34" fill="${o.skin}"/>` +
      (o.long ? `<path d="M70 84c-2-30 12-46 30-46s32 16 30 46c-6-18-16-26-30-26s-24 8-30 26z" fill="${o.hair}"/>` : "") +
      `<circle cx="89" cy="86" r="3" fill="#26303a"/><circle cx="111" cy="86" r="3" fill="#26303a"/>` +
      `<path d="M90 102q10 7 20 0" stroke="#8a5a44" stroke-width="3" fill="none" stroke-linecap="round"/>` +
      `<path d="M100 116c-34 0-58 16-64 44l-3 40h134l-3-40c-6-28-30-44-64-44z" fill="${o.suit}"/>` +
      `<path d="M84 122l16 30 16-30-16-6z" fill="#ffffff"/>` +
      (o.tie ? `<path d="M100 128l-5 8 5 26 5-26z" fill="${o.tie}"/>` : "") +
      `</svg>`;
    return "data:image/svg+xml," + encodeURIComponent(svg);
  }

  /* Hero cards: standard-format CVs (header with photo, summary,
     experience, education, skills) with deliberately different fictional
     people so the three templates never read as "the same template". */
  function heroSample(t) {
    const s = sampleFor(t);
    const people = {
      executive: { name: "Sarah Mitchell", title: "Chief Operating Officer", city: "London", country: "United Kingdom",
        email: "sarah.mitchell@example.com", phone: "+44 20 7946 0958", whatsapp: "", linkedin: "linkedin.com/in/sarahmitchell",
        photo: portrait({bg:"#DCE6F2",ring:"#B9CBE4",skin:"#F2C9A4",hair:"#4A2F22",suit:"#16283F",long:true}),
        summary: "Operations leader with 14 years scaling multi-site teams, budgets and service delivery across three countries.",
        exp: [["Chief Operating Officer","Northgate Group"],["Operations Director","Helix Services"]],
        skills: ["Strategy","P&L Management","Leadership","Governance","Change","Board Reporting"],
        degree: "MBA", institute: "London Business School", board: "", major: "Strategy & Operations", grade: "Distinction",
        duties: ["Lead 240 staff across six sites with a £38m operating budget\nCut service costs 18% while lifting client retention to 94%","Ran regional operations for 12 enterprise accounts\nIntroduced monthly performance reviews across all teams"],
        langs: [["English","Native"],["French","Professional"]], cert: ["Chartered Manager (CMI)","CMI","2023"] },
      modern: { name: "Daniel Carter", title: "Senior Product Designer", city: "Toronto", country: "Canada",
        email: "daniel.carter@example.com", phone: "+1 416 555 0142", whatsapp: "", linkedin: "linkedin.com/in/danielcarter",
        photo: portrait({bg:"#D9EFEA",ring:"#A9D8CE",skin:"#E8B48C",hair:"#1F2328",suit:"#0A5C5B",tie:"#0E7C7B"}),
        summary: "Product designer crafting clear web and mobile experiences, design systems and research-led interfaces.",
        exp: [["Senior Product Designer","Brightlab Studio"],["UX Designer","AppWorks"]],
        skills: ["UX Design","UI Systems","Figma","Prototyping","Research","Accessibility"],
        degree: "B.Des Interaction Design", institute: "OCAD University", board: "", major: "Interaction Design", grade: "First Class Honours",
        duties: ["Own design system used by 40+ product engineers\nRaised onboarding completion from 41% to 68%","Designed mobile apps for retail and fintech clients\nRan weekly usability tests with real customers"],
        langs: [["English","Native"],["Spanish","Conversational"]], cert: ["NN/g UX Certification","Nielsen Norman Group","2024"] },
      sales: { name: "Zara Ahmed", title: "Digital Marketing Manager", city: "Dubai", country: "UAE",
        email: "zara.ahmed@example.com", phone: "+971 50 555 0134", whatsapp: "", linkedin: "linkedin.com/in/zaraahmed",
        photo: portrait({bg:"#FDE8D3",ring:"#F7C894",skin:"#C98A5E",hair:"#201612",suit:"#9A3408",long:true}),
        summary: "Growth marketer running paid, social and content campaigns that turn clicks into qualified pipeline.",
        exp: [["Digital Marketing Manager","MediaHub"],["Growth Specialist","ShopSphere"]],
        skills: ["Paid Ads","SEO","Social Media","Analytics","Content","Email Marketing"],
        degree: "BS Marketing", institute: "University of Dubai", board: "", major: "Digital Marketing", grade: "3.7 CGPA",
        duties: ["Manage paid campaigns across Google, Meta and TikTok\nGrew qualified leads 2.4x in twelve months","Built email journeys for 90,000 subscribers\nLifted landing-page conversion by 31%"],
        langs: [["English","Professional"],["Arabic","Native"],["Urdu","Native"]], cert: ["Google Ads Certification","Google","2025"] }
    }[t.id];
    if (!people) return s;
    Object.assign(s.personal, people);
    s.summary = people.summary;
    s.lists.experience.forEach((e, i) => { if (people.exp[i]) { e.title = people.exp[i][0]; e.company = people.exp[i][1]; e.city = people.city; e.duties = people.duties[i] || ""; e.achievements = ""; } });
    s.lists.skills.forEach((sk, i) => { sk.name = people.skills[i] || sk.name; });
    if (s.lists.education[0]) { const ed = s.lists.education[0]; ed.degree = people.degree; ed.institute = people.institute; ed.city = people.city; ed.board = people.board; ed.major = people.major; ed.grade = people.grade; }
    s.lists.languages = people.langs.map(([name, level]) => ({ name, level }));
    s.lists.certifications = [{ name: people.cert[0], issuer: people.cert[1], year: people.cert[2] }];
    s.showPhoto = true;
    /* Standard CV format: summary, experience, education, skills first. */
    s.sectionsOrder = ["summary", "experience", "education", "skills", "certifications", "languages"];
    s.hiddenSections = ["personalExtra", "projects", "internships", "volunteer"];
    s.lists.projects = [];
    return s;
  }
  function scaleThumbs(scope) {
    scope.querySelectorAll("[data-thumb]").forEach(el => {
      const wrap = el.parentElement;
      if (wrap.clientWidth) el.style.transform = "scale(" + (wrap.clientWidth / 794) + ")";
    });
  }
  function tplCard(t) {
    return `<article class="tpl-card" data-tpl-card="${t.id}">
      <div class="thumb-wrap"><div class="thumb-scale" data-thumb="${t.id}">${C.renderCV(sampleFor(t))}</div></div>
      <div class="tpl-meta">
        <p class="tpl-name">${esc(t.name)}</p>
        <p class="tpl-desc">${esc(t.desc)}</p>
        <span class="tpl-tags"><span class="badge ${t.ats ? "ats" : "design"}">${t.ats ? "ATS-friendly" : "Design-led"}</span>${t.cat ? `<span class="badge cat">${esc(t.cat)}</span>` : ""}${t.market && t.market!=="Global" ? `<span class="badge cat">${esc(t.market)}</span>` : ""}${(t.tags||[]).filter(x=>x!=="ats").map(x=>`<span class="badge cat">${esc(x[0].toUpperCase()+x.slice(1))}</span>`).join("")}</span>
        <a class="btn small primary" href="/builder/?template=${t.id}">Use This Template</a>
      </div></article>`;
  }
  function matches(t, filter) {
    if (filter === "all") return true;
    if (filter === "ats") return t.ats;
    if (filter === "design") return !t.ats;
    if (t.cat === filter) return true;
    return (t.tags || []).includes(filter);
  }

  /* ---- Home: cone-spin template showcase + strip ---- */
  const hero = document.getElementById("heroPreviews");
  if (hero) {
    const picks = ["executive", "modern", "sales"] /* distinctly different professional styles: navy/gold executive, teal two-column, orange sales */.map(id => C.TEMPLATES.find(t => t.id === id))
      .concat([{ id: "custom", name: "Custom Made", custom: true }]);
    const face = t => t.custom
      ? `<span class="thumb-wrap custom-blank"><span class="custom-blank-inner">
           <span class="custom-eyebrow">AI Template Studio</span>
           <span class="custom-plus" aria-hidden="true">+</span>
           <strong>Custom Made</strong><span class="custom-rule" aria-hidden="true"></span>
           <small>Start from blank</small></span></span>`
      : `<span class="thumb-wrap"><span class="thumb-scale" data-thumb="${t.id}">${C.renderCV(heroSample(t))}</span></span>`;
    hero.innerHTML = `<div class="hero-showcase cone-showcase" role="region" aria-roledescription="carousel"
        aria-label="Featured CV templates">
      <div class="cone-stage" id="coneStage">` +
      picks.map((t, i) =>
        `<a class="cone-card" data-template="${t.id}" href="${t.custom ? "/builder/?blank=custom" : "/builder/?template=" + t.id}" data-slide="${i}"
           aria-label="${t.custom ? "Start from a blank custom CV" : "Use the " + esc(t.name) + " template"}">${face(t)}
           <span class="cone-card-name">${esc(t.name)}</span></a>`).join("") +
      `</div>
      <div class="carousel-controls">
         <button type="button" class="carousel-btn" id="carouselPrev" aria-label="Previous template">&#8592;</button>
         <div class="carousel-dots" role="tablist" aria-label="Choose template">` +
      picks.map((t, i) =>
        `<button type="button" class="carousel-dot${i === 0 ? " active" : ""}" data-dot="${i}"
           aria-label="Show ${esc(t.name)}" aria-current="${i === 0}"><span><i></i></span></button>`).join("") +
      `</div>
         <button type="button" class="carousel-btn" id="carouselNext" aria-label="Next template">&#8594;</button>
       </div></div>`;
    scaleThumbs(hero);
    const cards = [...hero.querySelectorAll(".cone-card")];
    const dots = [...hero.querySelectorAll(".carousel-dot")];
    const stage = hero.querySelector(".cone-stage");
    const showcase = hero.querySelector(".hero-showcase");
    const N = cards.length;
    /* Cone spin: cards travel a cone/frustum path. The front card is
       lower, larger and perfectly straight (flat, no tilt); side cards
       rise slightly and tilt a little (rotateY + a touch of rotateZ);
       the back card sits higher and smaller, peeking over the top.
       Continuous auto-spin 24deg/s = full 360 in 15s. Hover stops the
       auto-spin and mouse movement then spins it by hand; drag and
       horizontal wheel also rotate. Cards are fully opaque. */
    const AUTO_DEG_PER_SEC = 24; /* 360 / 15s */
    let angle = 0, targetAngle = null, hovering = false, focusWithin = false;
    let lastX = null, drag = null, touch = null, suppressClick = false;
    let lastMoveAt = 0, active = 0;
    const mod = (a, n) => ((a % n) + n) % n;
    const paused = () => hovering || focusWithin || document.hidden;
    function layout() {
      const w = stage.clientWidth || 600;
      const cardW = cards[0].offsetWidth || 280;
      const rx = Math.max(64, Math.min(228, w / 2 - cardW * 0.30));
      const lift = w < 520 ? 26 : 38; /* cone height: front low, back high */
      cards.forEach((el, i) => {
        const th = (angle + i * 90) * Math.PI / 180;
        const s = Math.sin(th), d = Math.cos(th); /* d: 1 front, -1 back */
        const t = (d + 1) / 2;                   /* 1 front, 0 back */
        const cone = 0.80 + 0.20 * t;            /* cone: wider at front */
        const x = s * rx * cone;
        const y = t * lift * 0.62 - Math.pow(1 - t, 2) * lift * 3.4;
        const scale = 0.60 + 0.42 * Math.pow(t, 1.15);
        const rotY = -s * 26;                    /* sides tilt a little */
        const rotZ = s * 3.5;
        el.style.transform =
          `translate(-50%,-50%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)` +
          ` perspective(1100px) rotateY(${rotY.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg)` +
          ` scale(${scale.toFixed(3)})`;
        el.style.zIndex = String(Math.round(10 + d * 9));
        el.style.filter = `brightness(${(0.945 + 0.055 * t).toFixed(3)}) saturate(${(0.94 + 0.06 * t).toFixed(3)})`;
        el.classList.toggle("is-front", d > 0.92);
      });
      const front = mod(Math.round(-angle / 90), N);
      if (front !== active) {
        active = front;
        dots.forEach((dt, j) => {
          dt.classList.toggle("active", j === active);
          dt.setAttribute("aria-current", j === active ? "true" : "false");
        });
        hero.dataset.activeSlide = active;
      }
    }
    let lastT = performance.now(), rafId = null, stallTimer = null;
    function frame(now) {
      rafId = requestAnimationFrame(frame);
      const dt = Math.min(0.25, (now - lastT) / 1000);
      lastT = now;
      if (targetAngle !== null) {
        const diff = targetAngle - angle;
        if (Math.abs(diff) < 0.05) { angle = targetAngle; targetAngle = null; }
        else angle += diff * Math.min(1, dt * 7);
      } else if (!paused()) {
        angle -= AUTO_DEG_PER_SEC * dt;
      }
      layout();
    }
    function startLoop() {
      if (rafId === null) { lastT = performance.now(); rafId = requestAnimationFrame(frame); }
    }
    startLoop();
    /* Revive a stalled rAF loop (background tab / throttling). */
    stallTimer = setInterval(() => {
      if (performance.now() - lastT > 1200 && !document.hidden) {
        if (rafId !== null) cancelAnimationFrame(rafId);
        rafId = null; startLoop();
      }
    }, 1000);
    const goTo = i => {
      const want = -mod(i, N) * 90;
      let delta = mod(want - angle + 180, 360) - 180;
      targetAngle = angle + delta;
    };
    const stepBy = d => { targetAngle = (targetAngle === null ? angle : targetAngle) - d * 90; };
    hero.querySelector("#carouselNext").addEventListener("click", () => stepBy(1));
    hero.querySelector("#carouselPrev").addEventListener("click", () => stepBy(-1));
    dots.forEach(dt => dt.addEventListener("click", () => goTo(+dt.dataset.dot)));
    cards.forEach(el => el.addEventListener("click", e => {
      if (suppressClick) { e.preventDefault(); suppressClick = false; }
    }));
    /* Hover stops auto-spin; moving the mouse then spins by hand. */
    showcase.addEventListener("mouseenter", e => { hovering = true; lastX = e.clientX; });
    showcase.addEventListener("mouseleave", () => { hovering = false; lastX = null; });
    showcase.addEventListener("mousemove", e => {
      if (!hovering || drag) { lastX = e.clientX; return; }
      if (lastX !== null) {
        const dx = e.clientX - lastX;
        if (dx) { targetAngle = null; angle -= dx * 0.5; lastMoveAt = performance.now(); }
      }
      lastX = e.clientX;
    });
    hero.addEventListener("focusin", () => { focusWithin = true; });
    hero.addEventListener("focusout", () => { focusWithin = false; });
    /* Drag / swipe rotates the cone. */
    showcase.addEventListener("pointerdown", e => {
      if (e.button !== 0 || e.target.closest(".carousel-controls")) return;
      drag = { x: e.clientX, moved: false };
      showcase.classList.add("dragging");
    });
    window.addEventListener("pointermove", e => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 6) drag.moved = true;
      if (drag.moved) { targetAngle = null; angle -= (e.movementX || 0) * 0.5; }
    });
    const endDrag = () => {
      if (!drag) return;
      if (drag.moved) suppressClick = true;
      drag = null;
      showcase.classList.remove("dragging");
    };
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    showcase.addEventListener("dragstart", e => e.preventDefault());
    showcase.addEventListener("touchstart", e => {
      touch = { x: e.changedTouches[0].clientX };
    }, { passive: true });
    showcase.addEventListener("touchmove", e => {
      if (!touch) return;
      const x = e.changedTouches[0].clientX;
      targetAngle = null; angle -= (x - touch.x) * 0.5;
      touch.x = x;
    }, { passive: true });
    showcase.addEventListener("touchend", () => { touch = null; }, { passive: true });
    /* Horizontal wheel / trackpad (or Shift+wheel) rotates; vertical
       page scrolling is left alone. */
    showcase.addEventListener("wheel", e => {
      const raw = e.shiftKey ? e.deltaY : e.deltaX;
      if (!e.shiftKey && Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      if (!raw) return;
      e.preventDefault();
      targetAngle = null;
      angle -= raw * 0.35;
    }, { passive: false });
    window.__absloCarousel = {
      show: i => goTo(i),
      setAngle: a => { targetAngle = null; angle = a; layout(); },
      refresh() { scaleThumbs(hero); layout(); },
      get active() { return active; },
      get angle() { return angle; },
      get running() { return !paused() && targetAngle === null; },
      get hovering() { return hovering; }, count: N, speed: AUTO_DEG_PER_SEC };
    hero.dataset.activeSlide = 0;
    layout();
  }
  const strip = document.getElementById("homeTplStrip");
  if (strip) {
    const renderStrip = filter => {
      strip.innerHTML = C.TEMPLATES.filter(t => matches(t, filter)).map(tplCard).join("");
      scaleThumbs(strip);
    };
    renderStrip("all");
    document.querySelectorAll("[data-home-filter]").forEach(b =>
      b.addEventListener("click", () => {
        document.querySelectorAll("[data-home-filter]").forEach(x => x.classList.remove("active"));
        b.classList.add("active");
        renderStrip(b.dataset.homeFilter);
      }));
  }

  /* ---- Template gallery ---- */
  const gallery = document.getElementById("tplGallery");
  if (gallery) {
    let gFilter = "all", gQuery = "";
    const renderGallery = () => {
      const list = C.TEMPLATES.filter(t => matches(t, gFilter) &&
        (t.name + " " + t.desc).toLowerCase().includes(gQuery));
      gallery.innerHTML = list.length ? list.map(tplCard).join("") :
        '<p class="empty-note">No templates match. Try another filter or search.</p>';
      const c = document.getElementById("tplCount");
      if (c) c.textContent = list.length + " of " + C.TEMPLATES.length + " templates";
      scaleThumbs(gallery);
    };
    renderGallery();
    document.querySelectorAll("[data-filter]").forEach(b =>
      b.addEventListener("click", () => {
        document.querySelectorAll("[data-filter]").forEach(x => x.classList.remove("active"));
        b.classList.add("active");
        gFilter = b.dataset.filter;
        renderGallery();
      }));
    const search = document.getElementById("tplSearch");
    if (search) search.addEventListener("input", () => {
      gQuery = search.value.trim().toLowerCase(); renderGallery(); });
  }
  window.addEventListener("resize", () => {
    if (hero && window.__absloCarousel) window.__absloCarousel.refresh();
    else if (hero) scaleThumbs(hero);
    if (strip) scaleThumbs(strip);
    if (gallery) scaleThumbs(gallery);
  });

  /* ---- CV Checker page ---- */
  const checkerRoot = document.getElementById("checkerRoot");
  if (checkerRoot) {
    let store = C.loadStore();
    store.cvs = store.cvs.map(C.normalizeCV);
    let s = C.activeCV(store);
    const select = document.getElementById("checkerCvSelect");
    const results = document.getElementById("checkerResults");
    const preview = document.getElementById("checkerPreview");
    function render() {
      select.innerHTML = store.cvs.map(c =>
        `<option value="${esc(c.id)}" ${c.id === s.id ? "selected" : ""}>${esc(c.label)}</option>`).join("");
      preview.innerHTML = C.renderCV(s);
      fit();
      run();
    }
    function fit() {
      const wrap = preview.parentElement;
      const avail = wrap.clientWidth;
      if (!avail) return;
      const w = s.pageSize === "Letter" ? 816 : 794;
      const scale = Math.min(1, avail / w);
      preview.style.width = w + "px";
      preview.style.transform = "scale(" + scale + ")";
      preview.style.transformOrigin = "top left";
      wrap.style.height = (preview.firstElementChild.offsetHeight * scale) + "px";
    }
    function run() {
      const cvEl = preview.querySelector(".cv");
      const pageH = s.pageSize === "Letter" ? 1056 : 1123;
      const pages = cvEl ? Math.max(1, Math.ceil(cvEl.offsetHeight / pageH)) : 1;
      const items = C.checkCV(s, { pages });
      const groups = [
        ["bad", "Must fix", "×"], ["warn", "Improvement opportunities", "!"],
        ["ok", "Strengths", "✓"]];
      const counts = {};
      groups.forEach(([lvl]) => counts[lvl] = items.filter(i => i.level === lvl).length);
      const summary = document.getElementById("checkerSummary");
      if (summary) summary.innerHTML = `<div class="checker-summary">
        <div class="sum-card bad"><div class="sum-num">${counts.bad}</div><div class="sum-label">Must fix</div></div>
        <div class="sum-card warn"><div class="sum-num">${counts.warn}</div><div class="sum-label">Suggestions</div></div>
        <div class="sum-card ok"><div class="sum-num">${counts.ok}</div><div class="sum-label">Strengths</div></div>
      </div>
      <p class="note">No score and no ATS percentage — just an honest checklist of
      missing sections, bullet quality, dates and formatting.</p>`;
      results.innerHTML = groups.map(([lvl, title, mark]) => {
        const list = items.filter(i => i.level === lvl);
        if (!list.length) return "";
        return `<div class="check-group"><h3>${title} (${list.length})</h3>
        <ul class="check-list">${list.map(i => `
          <li class="${i.level}"><span class="mark" aria-hidden="true">${mark}</span>
            <p>${esc(i.text)}${i.detail ? `<small>${esc(i.detail)}</small>` : ""}</p>
            ${i.level !== "ok" ? `<a class="mini-btn" href="/builder/">Fix in builder</a>` : ""}
          </li>`).join("")}</ul></div>`;
      }).join("");
    }
    select.addEventListener("change", e => {
      store.activeId = e.target.value;
      s = C.activeCV(store);
      C.saveStore(store);
      render();
    });
    document.getElementById("btnRecheck").addEventListener("click", () => {
      store = C.loadStore();
      store.cvs = store.cvs.map(C.normalizeCV);
      s = C.activeCV(store);
      render();
    });
    const note = document.getElementById("checkerImportNote");
    const analyseText = text => {
      const parsed = C.parseCvText(text || "");
      if (!parsed) { if (note) note.textContent = "That text could not be read as a CV. Paste the full CV text and try again."; return; }
      s = C.normalizeCV(parsed);
      preview.innerHTML = C.renderCV(s); fit(); run();
      if (note) note.textContent = "Analysed locally in your browser. Imported details are best-effort — check them in the builder.";
    };
    const pasteBtn = document.getElementById("btnCheckPaste");
    if (pasteBtn) pasteBtn.addEventListener("click", () =>
      analyseText(document.getElementById("checkerPaste").value));
    const fileIn = document.getElementById("checkerFile");
    if (fileIn) fileIn.addEventListener("change", async () => {
      const f = fileIn.files[0]; if (!f) return;
      if (note) note.textContent = "Reading " + f.name + " in your browser…";
      try {
        const buf = await f.arrayBuffer();
        const text = /\.pdf$/i.test(f.name) ? await C.extractPdfText(buf)
          : await C.extractDocxText(buf);
        analyseText(text);
      } catch (e) {
        if (note) note.textContent = "That file could not be read (scanned PDFs have no text). Paste the CV text instead.";
      }
    });
    render();
    window.addEventListener("resize", fit);
  }

  const jdBtn = document.getElementById("btnCheckerJd");
  if (jdBtn && window.AbsloGlobal) jdBtn.addEventListener("click", () => {
    const jd = document.getElementById("checkerJd").value;
    const out = document.getElementById("checkerJdResults");
    if (!jd.trim()) { out.innerHTML = '<p class="hint">Paste a job description first.</p>'; return; }
    const store2 = C.loadStore(); const cv = C.normalizeCV(C.activeCV(store2));
    const r = window.AbsloGlobal.matchJobDescription(C.cvPlainText(cv), jd);
    out.innerHTML = `<p><strong>Recognised skill-term coverage: ${r.coverage === null ? "no recognised terms" : r.coverage + "%"}</strong></p>
      <p class="hint">${esc(r.note)}</p>
      <p><strong>Present:</strong> ${esc(r.present.join(", ") || "none")}</p>
      <p><strong>Missing:</strong> ${esc(r.missing.join(", ") || "none")}</p>`;
  });
})();
