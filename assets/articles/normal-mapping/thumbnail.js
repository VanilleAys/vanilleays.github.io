// PLACEHOLDER: temporary custom behavior for this article's image on the home
// page, to test that thumbnail.js works. Replace it with your own, or delete
// it. See _templates/README.md.

// Moves the light in thumbnail.css to the pointer.
(function () {
  var area = document.getElementById("normal-mapping-thumbnail");
  if (!area) return;
  area.addEventListener("pointermove", function (event) {
    var box = area.getBoundingClientRect();
    area.style.setProperty("--light-x", (event.clientX - box.left) + "px");
    area.style.setProperty("--light-y", (event.clientY - box.top) + "px");
  });
})();
