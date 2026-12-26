// PLACEHOLDER: temporary custom behavior for this article's image on the home
// page, to test that thumbnail.js works. Replace it with your own, or delete
// it. See _templates/README.md.

// The pointer's place on the image sets the two shear values of the matrix in
// thumbnail.css. Leaving the image puts it back.
(function () {
  var area = document.getElementById("linear-algebra-thumbnail");
  if (!area) return;
  area.addEventListener("pointermove", function (event) {
    var box = area.getBoundingClientRect();
    var x = (event.clientX - box.left) / box.width - 0.5; // -0.5 to 0.5
    var y = (event.clientY - box.top) / box.height - 0.5;
    area.style.setProperty("--shear-x", (x * 0.5).toFixed(3));
    area.style.setProperty("--shear-y", (y * 0.5).toFixed(3));
  });
  area.addEventListener("pointerleave", function () {
    area.style.removeProperty("--shear-x");
    area.style.removeProperty("--shear-y");
  });
})();
