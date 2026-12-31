/* AbsloCV theme init — runs before CSS paint to avoid a theme flash.
   Light is the default on first visit; saved manual choice wins. */
(function () {
  "use strict";
  var theme = "light";
  try {
    var saved = localStorage.getItem("abslocv-theme");
    if (saved === "dark" || saved === "light") theme = saved;
  } catch (e) { /* private mode: light default */ }
  document.documentElement.dataset.theme = theme;
})();
