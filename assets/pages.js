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

  /* ---- Home: TRUE 360-degree 3D ring carousel + filterable strip ---- */
  const hero = document.getElementById("heroPreviews");
  let carouselTimer = null;
  if (hero) {
    const picks = ["modern", "classic", "fresh"].map(id => C.TEMPLATES.find(t => t.id === id))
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
    const render = () => {
      /* Billboard orbit: cards travel round the circle (front -> side ->
         back -> front) but each face always points at the viewer — no
         rotateY on the card, so text is never edge-on or mirrored.
         Position/depth come from sin/cos of the orbit angle. */
      const cs = getComputedStyle(stage);
      const cardW = parseFloat(cs.getPropertyValue("--card-w")) || 280;
      const cardH = parseFloat(cs.getPropertyValue("--card-h")) || 374;
      /* Sketch layout: wide elliptical orbit so side cards sit mostly
         clear of the single front card (only a small edge overlap),
         back card peeks top-centre. Clamp only enough to keep side
         cards inside the viewport on narrow screens. */
      const sideScale = 0.40 + 0.66 * Math.pow(0.5, 2.6);
      const sideHalf = cardW * sideScale / 2;
      const rect = stage.getBoundingClientRect();
      const centreX = rect.left + rect.width / 2;
      const maxOrbit = Math.min(stage.clientWidth / 2 - sideHalf + 54,
        Math.min(centreX, window.innerWidth - centreX) - sideHalf - 6);
      /* Horizontal egg reaches 1.20*orbitX on the wide left end,
         so clamp against that extent to stay inside the viewport. */
      const orbitX = Math.max(56, Math.min(
        parseFloat(cs.getPropertyValue("--orbit-x")) || 212, maxOrbit / 1.16));
      const orbitY = parseFloat(cs.getPropertyValue("--orbit-y")) || 38;
      slides.forEach((el, j) => {
        const rad = (display + j * STEP) * Math.PI / 180;
        const depth = Math.cos(rad);            /* 1 front/bottom, -1 back/top */
        /* HORIZONTAL EGG orbit (user sketch): egg lying on its side —
           wide round LEFT end, tapered narrower RIGHT end, flat-ish
           top, deeper curved bottom. Horizontal factor 1-0.20*sin:
           left extreme (sin=-1) reaches 1.16*orbitX (wide round end),
           right extreme (sin=+1) only 0.84*orbitX (tapered end).
           Vertical depth+0.22*depth^2: front/bottom dips deeper
           (1.22*orbitY) while back/top rises less (0.78*orbitY),
           so the top stays flatter and the bottom curves deeper.
           Smooth polynomials in sin/cos — continuous, no jump.
           Sketch arrangement preserved: front centre big, back peeks
           top-centre, sides separated, cards fully opaque. */
        const x = Math.sin(rad) * orbitX * (1 - 0.16 * Math.sin(rad)) + orbitX * 0.12; /* egg centre shifted right so wide left end fits; front stays centre-prominent, sides separated no overlap */
        const t = (depth + 1) / 2;              /* 1 front, 0 back */
        const scale = 0.40 + 0.66 * Math.pow(t, 2.6); /* front 1.06 ONLY card at front, prominent centre; sides ~0.51 smaller and separated (no overlap); back 0.40 peeks top-centre; sequence 1-2-3-4 one by one */
        const eggY = (depth + 0.22 * depth * depth) * orbitY;
        const y = (scale - 1) * cardH / 2 * 0.55 + eggY;
        el.style.transform = "translate(-50%,-50%) translate(" + x.toFixed(1) + "px," +
          y.toFixed(1) + "px) scale(" + scale.toFixed(3) + ")";
        el.style.zIndex = String(10 + Math.round(depth * 10));
        /* Cards are solid paper: NEVER transparent (behind text showed
           through the front card). Depth cue is a clean soft dim only:
           back card brightness 0.97 (was 0.8 — looked dark grey behind),
           slight desaturate, fully opaque in both themes. */
        el.style.opacity = "1";
        el.style.filter = "brightness(" + (0.97 + 0.03 * t).toFixed(3) +
          ") saturate(" + (0.93 + 0.07 * t).toFixed(3) + ")";
      });
      setActive(mod(Math.round(-display / STEP), N));
      hero.dataset.angle = display.toFixed(3);
      hero.dataset.position = (-display / STEP).toFixed(4);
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
    const frame = now => {
      rafId = null;
      const dtReal = Math.max(0, now - (lastFrame || now));
      const dt = Math.min(100, dtReal);
      lastFrame = now;
      /* Auto-spin uses real elapsed time (capped 2s) so throttled
         timers/rAF cannot make it crawl or look stopped. */
      if (autoRunning()) target -= AUTO_DEG_PER_SEC * Math.min(2000, dtReal) / 1000;
      display += (target - display) * (1 - Math.exp(-dt / 60));
      if (Math.abs(target - display) < 0.01) display = target;
      render();
      rafId = requestAnimationFrame(frame);
    };
    const kick = () => { if (!rafId) { lastFrame = 0; rafId = requestAnimationFrame(frame); } };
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
    window.addEventListener("resize", render);
    window.__absloCarousel = { show,
      refresh() { scaleThumbs(hero); render(); },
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
    /* Robust ticker: rAF can stall (headless/occluded/Windows power
       saving) and then auto-spin looks dead. A 50ms interval drives
       the same frame logic as fallback; frame() is idempotent via
       lastFrame dt, so double-driving cannot double-spin. */
    setInterval(() => { if (!document.hidden) frame(performance.now()); }, 50);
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
