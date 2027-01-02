/* AbsloCV home previews, template gallery + checker page logic. */
(function () {
  "use strict";
  const C = window.AbsloCV;
  const esc = C.esc;
  const sample = C.sampleCV();

  function sampleFor(t) {
    const s = JSON.parse(JSON.stringify(sample));
    s.template = t.id; s.accent = t.accent; s.accentDark = t.dark;
    if (t.id === "biodata" || t.id === "gulf") {
      s.showExtra = true;
      s.extra = { fatherName: "Muhammad Raza", cnic: "35202-1234567-1",
        dob: "12 March 1998", gender: "Male", marital: "Single",
        nationality: "Pakistani", religion: "", passport: "", licence: "Car", visa: "" };
      s.hiddenSections = [];
    }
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
        <span class="tpl-tags"><span class="badge ${t.ats ? "ats" : "design"}">${t.ats ? "ATS-friendly" : "Design-led"}</span>${t.cat ? `<span class="badge cat">${esc(t.cat)}</span>` : ""}${(t.tags||[]).filter(x=>x!=="ats").map(x=>`<span class="badge cat">${esc(x[0].toUpperCase()+x.slice(1))}</span>`).join("")}</span>
        <a class="btn small primary" href="/builder/?template=${t.id}">Use This Template</a>
      </div></article>`;
  }
  function matches(t, filter) {
    if (filter === "all") return true;
    if (filter === "ats") return t.ats;
    if (filter === "design") return !t.ats;
    if (["ATS-Friendly","Corporate","Industry","Regional"].includes(filter)) return t.cat === filter;
    return (t.tags || []).includes(filter);
  }

  /* ---- Home: merry-go-round spin carousel + filterable strip ---- */
  const hero = document.getElementById("heroPreviews");
  let carouselTimer = null;
  if (hero) {
    const picks = ["executive", "modern", "sales"] /* distinctly different professional styles: navy/gold executive, teal two-column, orange sales */.map(id => C.TEMPLATES.find(t => t.id === id))
      .concat([{ id: "custom", name: "Custom Made", custom: true }]);
    const face = t => t.custom
      ? `<span class="thumb-wrap custom-blank"><span class="custom-blank-inner">
           <span class="custom-eyebrow">AI Template Studio</span>
           <span class="custom-plus" aria-hidden="true">+</span>
           <strong>Custom Made</strong><span class="custom-rule" aria-hidden="true"></span>
           <small>Start from blank</small></span></span>`
      : `<span class="thumb-wrap"><span class="thumb-scale" data-thumb="${t.id}">${C.renderCV(sampleFor(t))}</span></span>`;
    hero.innerHTML = `<div class="hero-carousel" role="region" aria-roledescription="carousel"
        aria-label="Featured CV templates">
      <div class="hero-ring" id="heroRing">` +
      picks.map((t, i) =>
        `<a class="hero-preview" href="${t.custom ? "/builder/?blank=custom" : "/builder/?template=" + t.id}" data-slide="${i}"
           aria-label="${t.custom ? "Start from a blank custom CV" : "Use the " + esc(t.name) + " template"}">
           <span class="hero-face">${face(t)}</span>
           <span class="hero-preview-name">${esc(t.name)}</span></a>`).join("") +
      `</div>
      <div class="carousel-controls">
         <button type="button" class="carousel-btn" id="carouselPrev" aria-label="Previous template">&#8592;</button>
         <div class="carousel-dots" role="tablist" aria-label="Choose template">` +
      picks.map((t, i) =>
        `<button type="button" class="carousel-dot${i === 0 ? " active" : ""}" data-dot="${i}"
           aria-label="Show ${esc(t.name)}" aria-current="${i === 0}"><span></span></button>`).join("") +
      `</div>
         <button type="button" class="carousel-btn" id="carouselNext" aria-label="Next template">&#8594;</button>
       </div></div>`;
    scaleThumbs(hero);
    const slides = [...hero.querySelectorAll(".hero-preview")];
    const dots = [...hero.querySelectorAll(".carousel-dot")];
    const stage = hero.querySelector(".hero-carousel");
    const ring = hero.querySelector("#heroRing");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const N = slides.length;
    /* Football-style 360 spin: four pages orbit a circle at
       0deg / 90deg / 180deg / 270deg, billboard-style — faces always
       front. Continuous slow auto-spin (full 360 in ~24s) runs until
       the user hovers: hover stops it dead at the current angle and
       mouse move / drag / horizontal wheel then spin it manually.
       Mouse travel drives degrees: 2px = 1 degree. */
    const DEG_PER_PX = 0.5;
    const STEP = 90;
    const AUTO_DEG_PER_SEC = 24; /* full 360 in exactly 15s (360/15) — always, even if OS reduced-motion is on (Windows animation-off made it crawl at 7deg/s and user repeatedly asked for full speed); hover/drag/wheel manual control unchanged */
    let target = 0;          /* ring rotateY heading (degrees, float) */
    let display = 0;         /* eased angle actually rendered */
    let active = 0;
    let hovering = false, focusWithin = false, drag = null, touch = null;
    let lastMouseX = null, lastMoveAt = 0, autoResumeAt = 0;
    let snapTimer = null, rafId = null, lastFrame = 0, suppressClick = false;
    let velocity = 0, lastVelAt = 0;

    const mod = (a, n) => ((a % n) + n) % n;
    const setActive = i => {
      if (i === active && hero.dataset.activeSlide !== undefined) return;
      active = i;
      slides.forEach((el, j) => {
        el.setAttribute("aria-hidden", j !== active ? "true" : "false");
        el.tabIndex = j === active ? 0 : -1;
      });
      dots.forEach((d, j) => {
        d.classList.toggle("active", j === active);
        d.setAttribute("aria-current", j === active ? "true" : "false");
      });
      hero.dataset.activeSlide = active;
    };
    /* Geometry is measured once (and on resize), never per frame —
       getComputedStyle/clientWidth inside the animation loop forces
       layout work every frame and is a classic jitter source. */
    let geom = null;
    const measure = () => {
      const cs = getComputedStyle(stage);
      const cardW = parseFloat(cs.getPropertyValue("--card-w")) || 236;
      const stageW = stage.clientWidth || 640;
      const fit = Math.min(1, stageW * 0.42 / cardW); /* front card dominant */
      const k = Math.max(0.55, Math.min(1, stageW / 500)); /* slot offsets scale */
      geom = { fit, k };
    };
    /* Playful layered FAN, like the original hero (user: "koi maze
       dar sa bnao jesa pehla tha"): three templates fanned/tilted in
       layers, front big. The four cards smoothly cycle through the
       fan slots — front -> right tilt -> left-back tilt -> hidden
       behind -> front again. Layered overlap is intentional (fan
       look) but cards are opaque, so no aar-paar transparency.
       Soft/smooth/clean, not weird or over. Only transform +
       opacity animated (compositor props) — no jitter. */
    const SLOTS = [
      { x: -28, y: 0,  s: 1.00, r: -2, o: 1,    z: 30 }, /* front, big */
      { x: 138, y: 16, s: 0.80, r: 5,  o: 1,    z: 20 }, /* right, tilted */
      { x: -148, y: 28, s: 0.66, r: -7, o: 0.95, z: 10 }, /* left-back, tilted */
      { x: 0,   y: 36, s: 0.55, r: 0,  o: 0,    z: 5 }   /* hidden behind */
    ];
    const smoother = t => t * t * t * (t * (t * 6 - 15) + 10);
    const render = () => {
      if (!geom) measure();
      const pos = -display / STEP; /* front index, float */
      slides.forEach((el, j) => {
        const p = mod(j - pos, N);                   /* slot position 0..4 */
        const i0 = Math.floor(p) % N, i1 = (i0 + 1) % N;
        const f = smoother(p - Math.floor(p));       /* buttery segment ease */
        const A = SLOTS[i0], B = SLOTS[i1];
        const x = (A.x + (B.x - A.x) * f) * geom.k;
        const y = (A.y + (B.y - A.y) * f) * geom.k;
        const scale = geom.fit * (A.s + (B.s - A.s) * f);
        const rot = A.r + (B.r - A.r) * f;
        const opacity = A.o + (B.o - A.o) * f;
        el.style.transform = "translate3d(-50%,-50%,0) translate3d(" + x.toFixed(2) +
          "px," + y.toFixed(2) + "px,0) rotate(" + rot.toFixed(2) +
          "deg) scale(" + scale.toFixed(4) + ")";
        el.style.zIndex = String(Math.round(A.z + (B.z - A.z) * f));
        el.style.opacity = opacity.toFixed(3);
        const vis = opacity < 0.01 ? "hidden" : "visible";
        if (el.style.visibility !== vis) el.style.visibility = vis;
        const pe = opacity < 0.5 ? "none" : "auto";
        if (el.style.pointerEvents !== pe) el.style.pointerEvents = pe;
      });
      setActive(mod(Math.round(pos), N));
      hero.dataset.angle = display.toFixed(3);
      hero.dataset.position = pos.toFixed(4);
    };
    /* Hover/focus pause is temporary, never stuck: if the mouse sits
       still over the hero (or focus stays after a click) auto-spin
       resumes after a short idle, so it can never look dead. */
    const autoRunning = () => {
      const now = performance.now();
      return !document.hidden && !drag && !touch && now >= autoResumeAt &&
        (!hovering || now - lastMoveAt > 2500) &&
        (!focusWithin || now - lastMoveAt > 4000);
    };
    /* One animation loop only. The old code also drove frame() from a
       50ms interval, which spawned extra rAF loops that fought each
       other (irregular dt = visible jitter). Now rAF is the single
       driver; the interval below only revives a genuinely stalled
       loop. Easing is a frame-rate-independent exponential (tau
       85ms) so motion is buttery at 60Hz and 120Hz alike. */
    let rafPending = false;
    const frame = now => {
      rafPending = false;
      const dtReal = lastFrame ? Math.max(0, now - lastFrame) : 16.7;
      lastFrame = now;
      /* Auto-spin uses real elapsed time, capped at 250ms so a stall
         or tab switch can never make it jump. */
      if (autoRunning()) target -= AUTO_DEG_PER_SEC * Math.min(250, dtReal) / 1000;
      const dt = Math.min(50, dtReal);
      display += (target - display) * (1 - Math.exp(-dt / 85));
      if (Math.abs(target - display) < 0.005) display = target;
      render();
      rafPending = true;
      rafId = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (!rafPending) { rafPending = true; rafId = requestAnimationFrame(frame); }
    };
    const scheduleSnap = (delay = 900) => {
      clearTimeout(snapTimer);
      snapTimer = setTimeout(() => {
        target = Math.round(target / STEP) * STEP;   /* settle on 0/90/180/270 */
        kick();
      }, delay);
    };
    const interact = () => { lastMoveAt = performance.now(); };
    const trackVelocity = degDelta => {
      const now = performance.now();
      const dt = Math.max(1, now - (lastVelAt || now));
      velocity = velocity * 0.6 + (degDelta / dt) * 0.4;
      lastVelAt = now;
    };
    const goTo = i => {
      const want = mod(-i * STEP, 360);
      let delta = mod(want - target, 360);
      if (delta > 180) delta -= 360;
      target += delta;
      autoResumeAt = performance.now() + 1200;
      kick();
    };
    const show = i => goTo(mod(i, N));
    const stepBy = d => {
      target = Math.round(target / STEP) * STEP - d * STEP;
      autoResumeAt = performance.now() + 1200;
      kick();
    };
    hero.querySelector("#carouselNext").addEventListener("click", () => stepBy(1));
    hero.querySelector("#carouselPrev").addEventListener("click", () => stepBy(-1));
    dots.forEach(d => d.addEventListener("click", () => goTo(+d.dataset.dot)));
    slides.forEach((el, j) => el.addEventListener("click", e => {
      if (suppressClick) { e.preventDefault(); suppressClick = false; return; }
      if (j !== active) { e.preventDefault(); goTo(j); }
    }));
    /* Hover spin: horizontal mouse movement rotates the ring in degrees,
       in proportion. Move right = ring spins right, left = spins left. */
    hero.addEventListener("pointermove", e => {
      if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      if (drag || e.buttons !== 0) { lastMouseX = e.clientX; return; }
      if (e.target.closest(".carousel-controls")) { lastMouseX = e.clientX; return; }
      if (lastMouseX === null) { lastMouseX = e.clientX; return; }
      const dx = e.clientX - lastMouseX;
      lastMouseX = e.clientX;
      if (!dx) return;
      target += dx * DEG_PER_PX;
      trackVelocity(dx * DEG_PER_PX);
      interact();
      kick();
    });
    /* Drag: same degree drive, with a little inertia on release. */
    stage.addEventListener("pointerdown", e => {
      if (e.pointerType === "touch" || e.button !== 0) return;
      if (e.target.closest(".carousel-controls")) return;
      drag = { x: e.clientX, startTarget: target, moved: false };
      velocity = 0; lastVelAt = performance.now();
      clearTimeout(snapTimer);
    });
    window.addEventListener("pointermove", e => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 6) { drag.moved = true; stage.classList.add("dragging"); }
      if (drag.moved) {
        const next = drag.startTarget + dx * DEG_PER_PX;
        trackVelocity(next - target);
        target = next;
        interact();
        kick();
      }
    });
    const endDrag = () => {
      if (!drag) return;
      if (drag.moved) {
        suppressClick = true;
        target += Math.max(-160, Math.min(160, velocity * 160)); /* inertia */
        if (!hovering) scheduleSnap(250);
      }
      drag = null;
      stage.classList.remove("dragging");
    };
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    stage.addEventListener("dragstart", e => e.preventDefault());
    /* Horizontal wheel / trackpad swipe (or Shift+wheel) rotates degrees.
       Normal vertical scrolling is left alone. */
    stage.addEventListener("wheel", e => {
      const raw = e.shiftKey ? e.deltaY : e.deltaX;
      if (!e.shiftKey && Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      if (!raw) return;
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
      target -= raw * unit * DEG_PER_PX;
      interact();
      kick();
    }, { passive: false });
    hero.addEventListener("mouseenter", e => {
      hovering = true; lastMouseX = e.clientX; interact();
      clearTimeout(snapTimer);
      target = display; /* auto-spin stops immediately, hold this angle */
    });
    hero.addEventListener("mouseleave", () => {
      hovering = false; lastMouseX = null;
      autoResumeAt = performance.now() + 800; /* auto-spin resumes from here */
    });
    hero.addEventListener("focusin", () => { focusWithin = true; interact(); target = display; });
    hero.addEventListener("focusout", () => {
      focusWithin = false;
      autoResumeAt = performance.now() + 800;
    });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) autoResumeAt = performance.now() + 800;
    });
    /* Touch swipe rotates the ring live, then snaps to the nearest 90. */
    hero.addEventListener("touchstart", e => {
      touch = { x: e.changedTouches[0].clientX, startTarget: display, moved: false };
      target = display;
      clearTimeout(snapTimer);
    }, { passive: true });
    hero.addEventListener("touchmove", e => {
      if (!touch) return;
      const dx = e.changedTouches[0].clientX - touch.x;
      if (Math.abs(dx) > 8) touch.moved = true;
      if (touch.moved) { target = touch.startTarget + dx * DEG_PER_PX; interact(); kick(); }
    }, { passive: true });
    hero.addEventListener("touchend", () => {
      if (touch && touch.moved) scheduleSnap(250);
      touch = null;
      autoResumeAt = performance.now() + 1500;
    }, { passive: true });
    window.addEventListener("resize", () => { geom = null; render(); });
    window.__absloCarousel = { show,
      refresh() { scaleThumbs(hero); geom = null; render(); },
      setAngle(deg) { clearTimeout(snapTimer); autoResumeAt = performance.now() + 60000; target = display = deg; render(); },
      get active() { return active; },
      get angle() { return display; },
      get position() { return -display / STEP; },
      get target() { return -target / STEP; },
      get running() { return autoRunning(); }, sensitivity: DEG_PER_PX,
      get hovering() { return hovering; }, count: N };
    hero.dataset.reducedMotion = reduced.matches ? "1" : "0";
    render();
    kick(); /* continuous auto-spin loop */
    /* Stall guard only: if rAF has not fired for 200ms (occluded /
       power saving), cancel the stale request and restart the one
       loop. It never drives frames itself, so no double-driving. */
    setInterval(() => {
      if (document.hidden) return;
      if (performance.now() - lastFrame > 200) {
        if (rafId) cancelAnimationFrame(rafId);
        rafPending = false;
        lastFrame = 0;
        kick();
      }
    }, 250);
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
      if (c) c.textContent = list.length + " of 16 templates";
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
