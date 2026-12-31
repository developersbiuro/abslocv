/* AbsloCV theme init — runs before CSS paint to avoid a theme flash.
   Light is the default; key versioned for v2.7 redesign so first open is light, manual choice then persists. */
(function () {
  "use strict";
  var theme = "light";
  try {
    var saved = localStorage.getItem("abslocv-theme-v27");
    if (saved === "dark" || saved === "light") theme = saved;
  } catch (e) { /* private mode: light default */ }
  document.documentElement.dataset.theme = theme;
})();
