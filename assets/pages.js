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

  /* ---- Home: professional document-frame showcase + strip ---- */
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
    hero.innerHTML = `<div class="hero-showcase" role="region" aria-roledescription="carousel"
        aria-label="Featured CV templates">
      <div class="doc-frame">
        <div class="doc-frame-bar" aria-hidden="true">
          <span class="doc-dots"><i></i><i></i><i></i></span>
          <span class="doc-frame-title" id="docFrameTitle">${esc(picks[0].name)} template</span>
          <span class="doc-frame-badge">Free</span>
        </div>
        <div class="doc-frame-body" id="docFrameBody">` +
      picks.map((t, i) =>
        `<a class="hero-slide${i === 0 ? " active" : ""}" href="${t.custom ? "/builder/?blank=custom" : "/builder/?template=" + t.id}" data-slide="${i}"
           aria-label="${t.custom ? "Start from a blank custom CV" : "Use the " + esc(t.name) + " template"}"
           aria-hidden="${i !== 0}" tabindex="${i === 0 ? 0 : -1}">${face(t)}</a>`).join("") +
      `</div>
      </div>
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
    const slides = [...hero.querySelectorAll(".hero-slide")];
    const dots = [...hero.querySelectorAll(".carousel-dot")];
    const stage = hero.querySelector(".hero-showcase");
    const title = hero.querySelector("#docFrameTitle");
    const N = slides.length;
    /* Premium professional showcase: one large template in an elegant
       document frame, soft crossfade + slight slide between slides.
       Auto-advance every 3.75s (4 slides = 15s cycle), hover/focus
       pauses, dots/arrows/drag/horizontal-wheel change manually.
       No tilt, no overlap, no see-through. */
    const INTERVAL = 3750;
    let active = 0, hovering = false, focusWithin = false;
    let drag = null, touch = null, suppressClick = false, wheelLock = 0;
    const mod = (a, n) => ((a % n) + n) % n;
    const paused = () => hovering || focusWithin || document.hidden;
    const restartProgress = () => {
      dots.forEach((d, j) => {
        const fill = d.querySelector("i");
        fill.style.animation = "none";
        void fill.offsetWidth;
        fill.style.animation = "";
        fill.style.animationPlayState = (j === active && !paused()) ? "running" : "paused";
      });
    };
    const show = (i, dir) => {
      const next = mod(i, N);
      if (next === active && hero.dataset.activeSlide !== undefined) { restartProgress(); return; }
      const prev = active;
      active = next;
      slides.forEach((el, j) => {
        el.classList.toggle("active", j === active);
        el.classList.toggle("leaving", j === prev && j !== active);
        el.style.setProperty("--slide-dir", (dir === undefined ? 1 : dir) + "");
        el.setAttribute("aria-hidden", j !== active ? "true" : "false");
        el.tabIndex = j === active ? 0 : -1;
      });
      dots.forEach((d, j) => {
        d.classList.toggle("active", j === active);
        d.setAttribute("aria-current", j === active ? "true" : "false");
      });
      title.textContent = picks[active].name + (picks[active].custom ? "" : " template");
      hero.dataset.activeSlide = active;
      restartProgress();
    };
    const stepBy = d => { show(active + d, d); restartTimer(); };
    const restartTimer = () => {
      clearInterval(carouselTimer);
      carouselTimer = setInterval(() => { if (!paused()) show(active + 1, 1); }, INTERVAL);
      restartProgress();
    };
    hero.querySelector("#carouselNext").addEventListener("click", () => stepBy(1));
    hero.querySelector("#carouselPrev").addEventListener("click", () => stepBy(-1));
    dots.forEach(d => d.addEventListener("click", () => {
      const i = +d.dataset.dot;
      show(i, i >= active ? 1 : -1); restartTimer();
    }));
    slides.forEach(el => el.addEventListener("click", e => {
      if (suppressClick) { e.preventDefault(); suppressClick = false; }
    }));
    hero.addEventListener("mouseenter", () => { hovering = true; restartProgress(); });
    hero.addEventListener("mouseleave", () => { hovering = false; restartProgress(); });
    hero.addEventListener("focusin", () => { focusWithin = true; restartProgress(); });
    hero.addEventListener("focusout", () => { focusWithin = false; restartProgress(); });
    document.addEventListener("visibilitychange", restartProgress);
    /* Drag / swipe: horizontal movement past a threshold changes slide. */
    stage.addEventListener("pointerdown", e => {
      if (e.button !== 0 || e.target.closest(".carousel-controls")) return;
      drag = { x: e.clientX, moved: false };
    });
    window.addEventListener("pointermove", e => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 8) { drag.moved = true; stage.classList.add("dragging"); }
    });
    const endDrag = e => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (drag.moved && Math.abs(dx) > 48) {
        suppressClick = true;
        stepBy(dx < 0 ? 1 : -1);
      } else if (drag.moved) suppressClick = true;
      drag = null;
      stage.classList.remove("dragging");
    };
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", () => { drag = null; stage.classList.remove("dragging"); });
    stage.addEventListener("dragstart", e => e.preventDefault());
    stage.addEventListener("touchstart", e => {
      touch = { x: e.changedTouches[0].clientX };
    }, { passive: true });
    stage.addEventListener("touchend", e => {
      if (!touch) return;
      const dx = e.changedTouches[0].clientX - touch.x;
      if (Math.abs(dx) > 48) stepBy(dx < 0 ? 1 : -1);
      touch = null;
    }, { passive: true });
    /* Horizontal wheel / trackpad swipe (or Shift+wheel) changes slide;
       normal vertical scrolling is left alone. */
    stage.addEventListener("wheel", e => {
      const raw = e.shiftKey ? e.deltaY : e.deltaX;
      if (!e.shiftKey && Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      if (!raw) return;
      e.preventDefault();
      const now = performance.now();
      if (now < wheelLock) return;
      wheelLock = now + 700;
      stepBy(raw > 0 ? 1 : -1);
    }, { passive: false });
    window.__absloCarousel = { show: i => { show(i, 1); restartTimer(); },
      refresh() { scaleThumbs(hero); },
      get active() { return active; },
      get running() { return !paused(); },
      get hovering() { return hovering; }, count: N, interval: INTERVAL };
    hero.dataset.activeSlide = 0;
    restartTimer();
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
