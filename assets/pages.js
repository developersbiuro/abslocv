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

  /* ---- Home: rotating 3-template carousel + filterable strip ---- */
  const hero = document.getElementById("heroPreviews");
  let carouselTimer = null;
  if (hero) {
    const picks = ["modern", "classic", "fresh"].map(id => C.TEMPLATES.find(t => t.id === id));
    hero.innerHTML = `<div class="hero-carousel" role="region" aria-roledescription="carousel"
        aria-label="Featured CV templates">` +
      picks.map((t, i) =>
        `<a class="hero-preview pos-${i}" href="/builder/?template=${t.id}" data-slide="${i}"
           aria-label="Use the ${esc(t.name)} template">
           <span class="thumb-wrap"><span class="thumb-scale" data-thumb="${t.id}">${C.renderCV(sampleFor(t))}</span></span>
           <span class="hero-preview-name">${esc(t.name)}</span></a>`).join("") +
      `<div class="carousel-controls">
         <button type="button" class="carousel-btn" id="carouselPrev" aria-label="Previous template">&#8592;</button>
         <div class="carousel-dots" role="tablist" aria-label="Choose template">` +
      picks.map((t, i) =>
        `<button type="button" class="carousel-dot${i === 0 ? " active" : ""}" data-dot="${i}"
           aria-label="Show ${esc(t.name)} template" aria-current="${i === 0}"><span></span></button>`).join("") +
      `</div>
         <button type="button" class="carousel-btn" id="carouselNext" aria-label="Next template">&#8594;</button>
       </div></div>`;
    scaleThumbs(hero);
    const slides = [...hero.querySelectorAll(".hero-preview")];
    const dots = [...hero.querySelectorAll(".carousel-dot")];
    const stage = hero.querySelector(".hero-carousel");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const N = slides.length;
    /* Continuous proportional spin: position is a float; 120px of mouse
       travel = one full template step. Slides interpolate circularly
       between the three layered slots, so it spins like a round wheel. */
    const PX_PER_STEP = 120;
    let target = 0;          /* where the spin is heading (float) */
    let display = 0;         /* eased position actually rendered */
    let active = 0;
    let hovering = false, focusWithin = false, drag = null;
    let lastMouseX = null, lastMoveAt = 0, autoResumeAt = performance.now() + 4500;
    let snapTimer = null, rafId = null, lastFrame = 0, suppressClick = false;

    const mod = (a, n) => ((a % n) + n) % n;
    /* Circular orbit geometry. One fixed-size card is moved only with
       transform, so the three previews visibly pass front -> right -> back
       -> front without layout work or CSS transitions fighting rAF. */
    const orbit = () => {
      const w = window.innerWidth;
      if (w <= 520) return { baseWidth: 62, baseHeight: 360, slots: [
        { x: .02, y: .03, scale: 1, rotate: 0, opacity: 1, z: 30 },
        { x: .47, y: .10, scale: .82, rotate: 3, opacity: .96, z: 20 },
        { x: .23, y: .35, scale: .66, rotate: -3, opacity: .88, z: 10 }] };
      if (w <= 1020) return { baseWidth: 56, baseHeight: 420, slots: [
        { x: .02, y: .03, scale: 1, rotate: 0, opacity: 1, z: 30 },
        { x: .50, y: .09, scale: .84, rotate: 3, opacity: .96, z: 20 },
        { x: .26, y: .33, scale: .68, rotate: -3, opacity: .88, z: 10 }] };
      return { baseWidth: 56, baseHeight: 460, slots: [
        { x: .02, y: .03, scale: 1, rotate: 0, opacity: 1, z: 30 },
        { x: .50, y: .09, scale: .84, rotate: 3, opacity: .96, z: 20 },
        { x: .26, y: .33, scale: .68, rotate: -3, opacity: .88, z: 10 }] };
    };
    const scaleHeroBase = () => {
      const o = orbit();
      const px = stage.clientWidth * o.baseWidth / 100;
      slides.forEach(el => {
        const thumb = el.querySelector("[data-thumb]");
        if (thumb && px) thumb.style.transform = "scale(" + (px / 794) + ")";
      });
    };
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
      const o = orbit(), S = o.slots;
      const stageW = stage.clientWidth, stageH = stage.clientHeight;
      if (!stage.classList.contains("spinning")) scaleHeroBase();
      stage.classList.add("spinning");
      slides.forEach((el, j) => {
        const rel = mod(j - display, N);          /* 0=front, 1=right, 2=back */
        const i = Math.floor(rel) % N;
        const a = S[i], b = S[(i + 1) % N];
        let f = rel - Math.floor(rel);
        /* Cosine interpolation keeps velocity continuous around the loop. */
        f = .5 - .5 * Math.cos(Math.PI * f);
        const mix = (x, y) => x + (y - x) * f;
        el.style.left = "0";
        el.style.top = "0";
        el.style.width = o.baseWidth + "%";
        el.style.opacity = mix(a.opacity, b.opacity).toFixed(3);
        el.style.zIndex = Math.round(mix(a.z, b.z));
        el.style.transform =
          "translate3d(" + (mix(a.x, b.x) * stageW).toFixed(2) + "px," +
          (mix(a.y, b.y) * stageH).toFixed(2) + "px,0) rotate(" +
          mix(a.rotate, b.rotate).toFixed(3) + "deg) scale(" +
          mix(a.scale, b.scale).toFixed(4) + ")";
        el.querySelector(".thumb-wrap").style.height = o.baseHeight + "px";
      });
      setActive(mod(Math.round(display), N));
      hero.dataset.position = display.toFixed(4);
    };
    const settle = () => {
      /* Back to plain CSS slot classes once resting on a whole template. */
      target = display = mod(Math.round(display), N);
      slides.forEach((el, j) => {
        el.removeAttribute("style");
        el.querySelector(".thumb-wrap").removeAttribute("style");
        el.className = "hero-preview pos-" + mod(j - target, N);
      });
      stage.classList.remove("spinning");
      setActive(target);
      hero.dataset.position = display.toFixed(4);
      scaleThumbs(hero);
    };
    const frame = now => {
      rafId = null;
      const dt = Math.min(100, now - (lastFrame || now));
      lastFrame = now;
      if (reduced.matches) {
        /* no continuous spin: wait for snap, then jump straight there */
        if (Math.abs(target - Math.round(target)) > 0.0006) return;
        display = target;
      }
      else display += (target - display) * (1 - Math.exp(-dt / 55));
      if (Math.abs(target - display) < 0.0006) {
        display = target;
        if (Number.isInteger(mod(target, N)) || Math.abs(target - Math.round(target)) < 0.0006) {
          settle(); return;
        }
        render(); return;
      }
      render();
      rafId = requestAnimationFrame(frame);
    };
    const kick = () => { if (!rafId) { lastFrame = 0; rafId = requestAnimationFrame(frame); } };
    const scheduleSnap = (delay = 900) => {
      clearTimeout(snapTimer);
      snapTimer = setTimeout(() => {
        target = Math.round(target);
        autoResumeAt = performance.now() + 3000;
        kick();
      }, delay);
    };
    const interact = () => { lastMoveAt = performance.now(); };
    const goTo = i => {
      const base = Math.round(target);
      let delta = mod(i - base, N);
      if (delta > N / 2) delta -= N;
      target = base + delta;
      autoResumeAt = performance.now() + 4500;
      kick();
    };
    const show = i => goTo(mod(i, N));
    const stepBy = d => {
      target = Math.round(target) + d;
      autoResumeAt = performance.now() + 4500;
      kick();
    };
    hero.querySelector("#carouselNext").addEventListener("click", () => stepBy(1));
    hero.querySelector("#carouselPrev").addEventListener("click", () => stepBy(-1));
    dots.forEach(d => d.addEventListener("click", () => goTo(+d.dataset.dot)));
    slides.forEach((el, j) => el.addEventListener("click", e => {
      if (suppressClick) { e.preventDefault(); suppressClick = false; return; }
      if (j !== active) { e.preventDefault(); goTo(j); }
    }));
    /* Hover spin: horizontal mouse movement turns the wheel in proportion.
       Moving left brings the next template forward (same as dragging left);
       moving right spins it back. No button press needed. */
    hero.addEventListener("pointermove", e => {
      if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      if (reduced.matches || drag || e.buttons !== 0) { lastMouseX = e.clientX; return; }
      if (e.target.closest(".carousel-controls")) { lastMouseX = e.clientX; return; }
      if (lastMouseX === null) { lastMouseX = e.clientX; return; }
      const dx = e.clientX - lastMouseX;
      lastMouseX = e.clientX;
      if (!dx) return;
      target -= dx / PX_PER_STEP;
      interact();
      scheduleSnap();
      kick();
    });
    /* Mouse drag: continuous too, same sensitivity. Plain click still works. */
    stage.addEventListener("pointerdown", e => {
      if (e.pointerType === "touch" || e.button !== 0) return;
      if (e.target.closest(".carousel-controls")) return;
      drag = { x: e.clientX, startTarget: target, moved: false };
      clearTimeout(snapTimer);
    });
    window.addEventListener("pointermove", e => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 6) { drag.moved = true; stage.classList.add("dragging"); }
      if (drag.moved) {
        target = drag.startTarget - dx / PX_PER_STEP;
        interact();
        kick();
      }
    });
    const endDrag = () => {
      if (!drag) return;
      if (drag.moved) { suppressClick = true; scheduleSnap(450); }
      drag = null;
      stage.classList.remove("dragging");
    };
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    stage.addEventListener("dragstart", e => e.preventDefault());
    /* Horizontal wheel / trackpad swipe (or Shift+wheel) spins proportionally.
       Normal vertical scrolling is left alone. */
    stage.addEventListener("wheel", e => {
      const raw = e.shiftKey ? e.deltaY : e.deltaX;
      if (!e.shiftKey && Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      if (!raw) return;
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
      target += (raw * unit) / PX_PER_STEP;
      interact();
      scheduleSnap(900);
      kick();
    }, { passive: false });
    hero.addEventListener("mouseenter", e => {
      hovering = true; lastMouseX = e.clientX; interact();
    });
    hero.addEventListener("mouseleave", () => {
      hovering = false; lastMouseX = null;
      scheduleSnap(350);
    });
    hero.addEventListener("focusin", () => { focusWithin = true; });
    hero.addEventListener("focusout", () => {
      focusWithin = false;
      autoResumeAt = performance.now() + 3000;
    });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) autoResumeAt = performance.now() + 3000;
    });
    let touchX = null;
    hero.addEventListener("touchstart", e => { touchX = e.changedTouches[0].clientX; }, { passive: true });
    hero.addEventListener("touchend", e => {
      if (touchX === null) return;
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 40) stepBy(dx < 0 ? 1 : -1);
      touchX = null;
    }, { passive: true });
    /* Auto-rotate: pauses while hovering/interacting, resumes after idle. */
    const autoRunning = () => !reduced.matches && !document.hidden && !focusWithin &&
      !drag && (!hovering || performance.now() - lastMoveAt > 3500);
    setInterval(() => {
      if (!autoRunning() || performance.now() < autoResumeAt) return;
      target = Math.round(target) + 1;
      autoResumeAt = performance.now() + 4500;
      kick();
    }, 400);
    window.__absloCarousel = { show,
      refresh() { if (stage.classList.contains("spinning")) render(); else scaleThumbs(hero); },
      get active() { return active; },
      get position() { return display; }, get target() { return target; },
      get running() { return autoRunning(); }, sensitivity: PX_PER_STEP };
    settle();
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
