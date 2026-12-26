// PLACEHOLDER: temporary custom behavior for this project's page, to
// test that page.js works (its own page). Replace it with your own, or
// delete it. See _templates/README.md.

// Click anywhere on the page (but not on a link or button) to plant a tree.
(function () {
  document.addEventListener("click", function (event) {
    if (event.target.closest("a, button, input, textarea, label")) return;
    var tree = document.createElement("span");
    tree.className = "grove-tree";
    tree.textContent = "\u{1F332}"; // evergreen tree emoji
    tree.style.left = event.pageX + "px";
    tree.style.top = event.pageY + "px";
    document.body.appendChild(tree);
    setTimeout(function () { tree.remove(); }, 2000);
  });
})();
