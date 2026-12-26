// TEST: the graph of the seven types of Big-O at the top of the article, drawn
// with Chart.js (loaded in _articles/big-o.md).
(function () {
  var canvas = document.getElementById("big-o-graph");
  if (!canvas || !window.Chart) return; // no graph if Chart.js couldn't load

  // n! only exists for whole numbers, so this is the smooth curve through them
  // (Stirling's formula, which is most accurate for a large n).
  function factorial(n) {
    if (n < 30) return factorial(n + 1) / (n + 1);
    return Math.sqrt(2 * Math.PI * n) * Math.pow(n / Math.E, n) * Math.exp(1 / (12 * n) - 1 / (360 * n * n * n));
  }

  // Each line: its name, its color from page.css, its dash pattern and its function.
  var types = [
    { name: "O(1)",       color: "--constant",    dash: [],                  f: function (n) { return 1; } },
    { name: "O(n)",       color: "--linear",      dash: [10, 4],             f: function (n) { return n; } },
    { name: "O(n²)",      color: "--quadratic",   dash: [2, 3],              f: function (n) { return n * n; } },
    { name: "O(log n)",   color: "--logarithmic", dash: [10, 4, 2, 4],       f: function (n) { return Math.log2(n); } },
    { name: "O(n log n)", color: "--superlinear", dash: [5, 5],              f: function (n) { return n * Math.log2(n); } },
    { name: "O(2ⁿ)",      color: "--exponential", dash: [18, 5],             f: function (n) { return Math.pow(2, n); } },
    { name: "O(n!)",      color: "--factorial",   dash: [10, 4, 2, 4, 2, 4], f: factorial }
  ];

  // A graph is just a list of points: one for every 0.1 from n = 1 to n = 10.
  function points(f) {
    var list = [];
    for (var i = 10; i <= 100; i++) list.push({ x: i / 10, y: f(i / 10) });
    return list;
  }

  var chart = new Chart(canvas, {
    type: "line",
    data: {
      datasets: types.map(function (type) {
        return { label: type.name, data: points(type.f), borderDash: type.dash, borderWidth: 2, pointRadius: 0 };
      })
    },
    options: {
      maintainAspectRatio: false, // fill the box from page.css
      interaction: { mode: "index", intersect: false }, // hovering shows all seven values
      scales: {
        x: { type: "linear", min: 1, max: 10, title: { display: true, text: "Size of the input (n)" } },
        y: { min: 0, max: 50, title: { display: true, text: "Number of steps" } }
      },
      plugins: {
        legend: { labels: { usePointStyle: true, pointStyle: "line", pointStyleWidth: 40 } },
        tooltip: { position: "nearest" } // stay by the pointer, as O(n!) is far above the graph
      }
    }
  });

  // A canvas can't use var(--linear) itself, so look the colors up, and do it
  // again whenever the "Dark" switch changes the theme.
  function applyTheme() {
    var css = getComputedStyle(document.documentElement);
    function color(name) { return css.getPropertyValue(name).trim(); }

    chart.data.datasets.forEach(function (line, i) {
      line.borderColor = line.backgroundColor = color(types[i].color);
    });
    chart.options.color = color("--text");
    [chart.options.scales.x, chart.options.scales.y].forEach(function (axis) {
      axis.ticks.color = axis.title.color = color("--text-soft");
      axis.grid.color = color("--line");
    });
    chart.update("none");
  }
  applyTheme();
  new MutationObserver(applyTheme).observe(document.documentElement, { attributeFilter: ["data-theme"] });
})();
