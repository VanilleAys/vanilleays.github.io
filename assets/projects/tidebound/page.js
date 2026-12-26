// PLACEHOLDER: temporary custom behavior for this project's page, to
// test that page.js works (its own page). Replace it with your own, or
// delete it. See _templates/README.md.

// The sea gets deeper as you scroll down: page.css darkens the background.
(function () {
  function tide() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var depth = max > 0 ? window.scrollY / max : 0; // 0 at the top, 1 at the bottom
    document.body.style.setProperty("--depth", depth.toFixed(3));
  }
  window.addEventListener("scroll", tide, { passive: true });
  tide();
})();
