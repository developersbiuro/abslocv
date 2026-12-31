/* AbsloCV cover letter page. Uses the active CV's real details only.
   The letter is editable; AI (when on) only improves wording. */
(function () {
  "use strict";
  const C = window.AbsloCV, CFG = window.ABSLOCV_CONFIG || {};
  const esc = C.esc;
  const $ = id => document.getElementById(id);
  let store = C.loadStore();
  store.cvs = store.cvs.map(C.normalizeCV);
  let s = C.activeCV(store);
  if (!store.coverLetters) store.coverLetters = {};
  let letter = store.coverLetters[s.id] || { company: "", role: "", manager: "", text: "", pageSize: "A4" };

  function save() {
    store.coverLetters[s.id] = letter;
    C.saveStore(store);
  }
  function draftFromCv() {
    const p = s.personal;
    const today = new Date().toLocaleDateString("en-GB",
      { day: "numeric", month: "long", year: "numeric" });
    const skills = s.lists.skills.filter(x => x.name).slice(0, 4).map(x => x.name).join(", ");
    const lastJob = s.lists.experience.find(x => x.title || x.company);
    const lines = [];
    lines.push(p.name || "Your Name");
    const contact = [p.phone, p.email, [p.city, p.country].filter(Boolean).join(", ")]
      .filter(Boolean).join(" | ");
    if (contact) lines.push(contact);
    lines.push("");
    lines.push(today);
    lines.push("");
    if (letter.company) lines.push(letter.company);
    lines.push("");
    lines.push("Dear " + (letter.manager || "Hiring Manager") + ",");
    lines.push("");
    lines.push("I am writing to apply for the " + (letter.role || p.title || "advertised") +
      " position" + (letter.company ? " at " + letter.company : "") + "." +
      (lastJob ? " I currently work as " + (lastJob.title || "a professional") +
        (lastJob.company ? " at " + lastJob.company : "") + "." : ""));
    if (s.summary && s.summary.trim()) { lines.push(""); lines.push(s.summary.trim()); }
    if (skills) {
      lines.push("");
      lines.push("My strongest skills include " + skills +
        ". I would welcome the chance to show how they fit your team.");
    }
    lines.push("");
    lines.push("Thank you for your time and consideration. I look forward to the opportunity to discuss my application.");
    lines.push("");
    lines.push("Yours sincerely,");
    lines.push(p.name || "Your Name");
    return lines.join("\n");
  }
  function render() {
    $("coverCvSelect").innerHTML = store.cvs.map(c =>
      `<option value="${esc(c.id)}" ${c.id === s.id ? "selected" : ""}>${esc(c.label)}</option>`).join("");
    $("coverCompany").value = letter.company || "";
    $("coverRole").value = letter.role || s.personal.title || "";
    $("coverManager").value = letter.manager || "";
    $("coverText").value = letter.text || "";
    $("coverPageSize").value = letter.pageSize || "A4";
    renderPreview();
    renderAi();
  }
  function renderPreview() {
    const wrap = $("coverScaleWrap"), scaler = $("coverScaler");
    scaler.innerHTML = `<div class="letter-paper${letter.pageSize === "Letter" ? " letter" : ""}">${
      esc(letter.text || "Your cover letter will appear here. Click “Draft from my CV” to start.")}</div>`;
    const avail = wrap.parentElement.clientWidth;
    const w = letter.pageSize === "Letter" ? 816 : 794;
    const scale = Math.min(1, avail / w);
    scaler.style.transform = "scale(" + scale + ")";
    scaler.style.transformOrigin = "top left";
    wrap.style.width = (w * scale) + "px";
    wrap.style.height = (scaler.firstElementChild.offsetHeight * scale) + "px";
  }
  window.addEventListener("resize", renderPreview);
  function renderAi() {
    const el = $("coverAi");
    if (!window.AbsloAI || !window.AbsloAI.configured()) {
      el.innerHTML = `<div class="ai-off"><strong>AI help is not switched on yet.</strong>
        <p>The draft above is built from your real CV details and is fully editable.
        When AI is switched on it will only improve wording — never invent experience.</p></div>`;
      return;
    }
    el.innerHTML = `<p class="hint">AI improves wording only. Personal details are stripped
      before sending; limit ${CFG.aiDailyPerVisitor || 8} requests per visitor per day.</p>
      <div id="turnstileBox" style="margin:10px 0"></div>
      <button type="button" class="btn soft" id="btnAiCover">AI: improve this letter</button>
      <div id="aiResult"></div>`;
    window.AbsloAI.loadTurnstile($("turnstileBox"));
    $("btnAiCover").addEventListener("click", async () => {
      const resultEl = $("aiResult");
      resultEl.innerHTML = `<div class="ai-result"><p>Working…</p></div>`;
      try {
        if (!letter.text.trim()) throw new Error("Draft or write the letter first.");
        const { result, placeholderMap } = await window.AbsloAI.request("coverLetter", s, {
          text: letter.text, targetJobTitle: letter.role,
          jobTitle: s.personal.title
        });
        const after = C.restorePlaceholders(result.text || "", placeholderMap);
        if (!after) throw new Error("The AI returned an empty letter. Nothing was changed.");
        resultEl.innerHTML = `<div class="ai-result"><h3>Suggested letter</h3>
          <p class="ai-before">${esc(letter.text)}</p>
          <p class="ai-after">${esc(after)}</p>
          <div class="ai-actions">
            <button type="button" class="btn small primary" id="aiAccept">Accept</button>
            <button type="button" class="btn small" id="aiReject">Reject</button>
          </div></div>`;
        $("aiAccept").addEventListener("click", () => {
          const before = letter.text;
          letter.text = after; save(); render();
          $("aiResult").innerHTML = `<div class="ai-result"><p>Letter updated.</p>
            <div class="ai-actions"><button type="button" class="btn small" id="aiUndo">Undo</button></div></div>`;
          $("aiUndo").addEventListener("click", () => {
            letter.text = before; save(); render();
          });
        });
        $("aiReject").addEventListener("click", () => { resultEl.innerHTML = ""; });
      } catch (err) {
        resultEl.innerHTML = `<div class="ai-result" role="alert"><p>${esc(err.message)}</p></div>`;
      }
    });
  }
  function downloadBlob(blob, filename) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  document.addEventListener("DOMContentLoaded", () => {
    render();
    $("coverCvSelect").addEventListener("change", e => {
      store.activeId = e.target.value;
      s = C.activeCV(store);
      letter = store.coverLetters[s.id] || { company: "", role: "", manager: "", text: "", pageSize: "A4" };
      save(); render();
    });
    ["coverCompany", "coverRole", "coverManager"].forEach(id => {
      $(id).addEventListener("input", e => {
        letter[id.replace("cover", "").toLowerCase()] = e.target.value;
        save();
      });
    });
    $("coverText").addEventListener("input", e => {
      letter.text = e.target.value; save(); renderPreview();
    });
    $("coverPageSize").addEventListener("change", e => {
      letter.pageSize = e.target.value; save(); renderPreview();
    });
    $("btnDraft").addEventListener("click", () => {
      if (letter.text.trim() && !confirm("Replace the current letter with a fresh draft from your CV?")) return;
      letter.text = draftFromCv();
      save(); render();
      window.absloToast("Draft ready — edit it to sound like you.");
    });
    $("btnCoverPdf").addEventListener("click", () => {
      if (!letter.text.trim()) { window.absloToast("Draft or write the letter first."); return; }
      let style = document.getElementById("printPageSize");
      if (!style) {
        style = document.createElement("style"); style.id = "printPageSize";
        document.head.appendChild(style);
      }
      style.textContent = "@media print { @page { size: " +
        (letter.pageSize === "Letter" ? "Letter" : "A4") + "; margin: 0; } }";
      const old = document.title;
      document.title = C.fileBaseName(s).replace("-CV", "-Cover-Letter");
      window.absloToast("Choose Save as PDF · margins None · Background graphics ON");
      setTimeout(() => { window.print(); document.title = old; }, 450);
    });
    $("btnCoverDocx").addEventListener("click", () => {
      if (!letter.text.trim()) { window.absloToast("Draft or write the letter first."); return; }
      downloadBlob(C.buildDocx(s, letter.text),
        C.fileBaseName(s).replace("-CV", "-Cover-Letter") + ".docx");
    });
    $("btnCoverTxt").addEventListener("click", () => {
      downloadBlob(new Blob([letter.text], { type: "text/plain;charset=utf-8" }),
        C.fileBaseName(s).replace("-CV", "-Cover-Letter") + ".txt");
    });
  });
})();
