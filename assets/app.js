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
    const syncThemeBtn = () => {
      if (themeBtn) themeBtn.textContent = root.dataset.theme === "dark" ? "☀" : "☾";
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
