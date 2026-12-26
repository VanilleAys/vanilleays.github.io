// PLACEHOLDER: temporary custom behavior for this article's page, to
// test that page.js works (its own page). Replace it with your own, or
// delete it. See _templates/README.md.

// Splits the title into letters and gives each a random tilt (page.css).
(function () {
  var title = document.querySelector(".item-title");
  if (!title) return;
  var text = title.textContent;
  title.textContent = "";
  for (var i = 0; i < text.length; i++) {
    var letter = document.createElement("span");
    letter.className = "facet";
    letter.textContent = text[i];
    letter.style.setProperty("--tilt", (Math.random() * 30 - 15).toFixed(1) + "deg");
    title.appendChild(letter);
  }
})();
