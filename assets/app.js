/* AbsloCV site chrome: theme, menu, toast, service worker. */
(function () {
  "use strict";
  const root = document.documentElement;
  try {
    const saved = localStorage.getItem("abslocv-theme");
    if (saved) root.dataset.theme = saved;
    else if (window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches)
      root.dataset.theme = "dark";
  } catch (e) { /* private mode */ }

  document.addEventListener("DOMContentLoaded", () => {
    const themeBtn = document.getElementById("themeToggle");
    const ICON_SUN = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
    const ICON_MOON = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M20 13.5A8.5 8.5 0 1 1 10.5 4a7 7 0 0 0 9.5 9.5z"/></svg>';
    const syncThemeBtn = () => {
      if (themeBtn) themeBtn.innerHTML = root.dataset.theme === "dark" ? ICON_SUN : ICON_MOON;
      if (themeBtn) themeBtn.setAttribute("aria-label",
        root.dataset.theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
    };
    syncThemeBtn();
    if (themeBtn) themeBtn.addEventListener("click", () => {
      root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem("abslocv-theme", root.dataset.theme); } catch (e) {}
      syncThemeBtn();
    });
    const menuBtn = document.getElementById("menuToggle");
    const nav = document.getElementById("mainNav");
    if (menuBtn && nav) {
      menuBtn.addEventListener("click", () => {
        const open = nav.classList.toggle("open");
        menuBtn.setAttribute("aria-expanded", String(open));
      });
      nav.addEventListener("click", e => {
        if (e.target.tagName === "A") nav.classList.remove("open");
      });
    }
    const year = document.getElementById("yearNow");
    if (year) year.textContent = String(new Date().getFullYear());
  });

  let toastTimer;
  window.absloToast = function (msg) {
    let t = document.getElementById("toast");
    if (!t) {
      t = document.createElement("div");
      t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status");
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 3600);
  };

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch(() => { /* offline is a bonus */ });
    });
  }
})();
