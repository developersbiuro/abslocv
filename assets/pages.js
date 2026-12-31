/* AbsloCV gallery + checker page logic. */
(function () {
  "use strict";
  const C = window.AbsloCV;
  const esc = C.esc;

  /* ---- Template gallery with real previews ---- */
  const gallery = document.getElementById("tplGallery");
  if (gallery) {
    const sample = C.sampleCV();
    function renderGallery(filter) {
      const list = C.TEMPLATES.filter(t =>
        filter === "all" || (filter === "ats" ? t.ats : !t.ats));
      gallery.innerHTML = list.map(t => {
        const s = JSON.parse(JSON.stringify(sample));
        s.template = t.id; s.accent = t.accent; s.accentDark = t.dark;
        if (t.id === "biodata" || t.id === "gulf") {
          s.showExtra = true;
          s.extra = { fatherName: "Muhammad Raza", cnic: "35202-1234567-1",
            dob: "12 March 1998", gender: "Male", marital: "Single",
            nationality: "Pakistani", religion: "", passport: "", licence: "Car", visa: "" };
          s.hiddenSections = [];
        }
        return `<article class="tpl-card" data-tpl-card="${t.id}">
          <div class="thumb-wrap"><div class="thumb-scale" data-thumb="${t.id}">${C.renderCV(s)}</div></div>
          <div class="tpl-meta">
            <p class="tpl-name">${esc(t.name)}</p>
            <p class="tpl-desc">${esc(t.desc)}</p>
            <span class="badge ${t.ats ? "ats" : "design"}">${t.ats ? "ATS-friendly" : "Design-led"}</span>
            <p style="margin-top:12px"><a class="btn small primary" href="/builder/?template=${t.id}">Use this template</a></p>
          </div></article>`;
      }).join("");
      gallery.querySelectorAll("[data-thumb]").forEach(el => {
        const wrap = el.parentElement;
        const scale = wrap.clientWidth / 794;
        el.style.transform = "scale(" + scale + ")";
      });
    }
    renderGallery("all");
    window.addEventListener("resize", () => {
      gallery.querySelectorAll("[data-thumb]").forEach(el => {
        el.style.transform = "scale(" + (el.parentElement.clientWidth / 794) + ")";
      });
    });
    document.querySelectorAll("[data-filter]").forEach(b =>
      b.addEventListener("click", () => {
        document.querySelectorAll("[data-filter]").forEach(x => x.classList.remove("active"));
        b.classList.add("active");
        renderGallery(b.dataset.filter);
      }));
  }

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
      const scale = Math.min(1, preview.parentElement.clientWidth / 794);
      preview.style.transform = "scale(" + scale + ")";
      preview.style.transformOrigin = "top left";
      preview.parentElement.style.height =
        (preview.firstElementChild.offsetHeight * scale) + "px";
      preview.parentElement.style.overflow = "hidden";
      run();
    }
    function run() {
      const cvEl = preview.querySelector(".cv");
      const pageH = s.pageSize === "Letter" ? 1056 : 1123;
      const pages = cvEl ? Math.max(1, Math.ceil(cvEl.offsetHeight / pageH)) : 1;
      const items = C.checkCV(s, { pages });
      const order = { bad: 0, warn: 1, ok: 2 };
      items.sort((a, b) => order[a.level] - order[b.level]);
      const bad = items.filter(i => i.level === "bad").length;
      const warn = items.filter(i => i.level === "warn").length;
      results.innerHTML =
        `<p style="margin-bottom:12px"><strong>${bad ? bad + " must-fix, " : ""}${warn} suggestion(s).</strong>
         No score — just an honest list, most important first.</p>
         <ul class="check-list">${items.map(i => `
          <li class="${i.level}"><span class="mark">${i.level === "ok" ? "✓" : i.level === "warn" ? "!" : "×"}</span>
            <p>${esc(i.text)}${i.detail ? `<small>${esc(i.detail)}</small>` : ""}</p>
            ${i.level !== "ok" ? `<a class="mini-btn" style="text-decoration:none" href="/builder/">Fix in builder</a>` : ""}
          </li>`).join("")}</ul>`;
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
    render();
    window.addEventListener("resize", render);
  }
})();
