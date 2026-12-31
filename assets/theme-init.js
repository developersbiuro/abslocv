/* AbsloCV theme init — runs before CSS paint to avoid a theme flash.
   Device setting first; saved choice wins. External file (CSP-safe). */
(function () {
  "use strict";
  var theme = "light";
  try {
    var saved = localStorage.getItem("abslocv-theme");
    if (saved === "dark" || saved === "light") theme = saved;
    else if (window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches)
      theme = "dark";
  } catch (e) { /* private mode: fall back to device/light */ }
  document.documentElement.dataset.theme = theme;
})();
