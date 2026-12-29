// TEST: this article's image on the home page is the graph of the seven types of
// Big-O, the same one as in the article. page.js draws both.
(function () {
  var area = document.getElementById("big-o-thumbnail");
  if (!area) return;

  area.innerHTML = '<div class="card-graph"><canvas id="big-o-card-graph" role="img" aria-label="Graph of the seven types of Big-O"></canvas></div>';

  // page.js is in the same folder as this file, and needs Chart.js.
  var pageScript = new URL("page.js", document.currentScript.src).href;
  ["https://cdn.jsdelivr.net/npm/chart.js@4", pageScript].forEach(function (address) {
    var script = document.createElement("script");
    script.src = address;
    script.async = false; // run them in this order
    document.head.appendChild(script);
  });
})();
