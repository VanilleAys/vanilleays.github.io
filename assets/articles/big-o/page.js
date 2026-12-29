// TEST: the graphs of Big-O, drawn with Chart.js (loaded in _articles/big-o.md).
// One at the top of the article with all seven types, and one below the heading
// of each of the four types that the article explains. The card on the home page
// shows the graph with all seven types too: thumbnail.js loads this file there.
(function () {
  if (!window.Chart) return; // no graphs if Chart.js couldn't load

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

  // Draws a graph in the canvas with this id. `lines` are the types to show, and
  // `maxSteps` is where the y-axis ends. `small` leaves out the numbers and titles
  // of the axes, for the card on the home page.
  function drawGraph(id, lines, maxSteps, small) {
    var canvas = document.getElementById(id);
    if (!canvas) return;
    var alone = lines.length === 1; // a single line needs no dashes or legend to tell it apart

    var chart = new Chart(canvas, {
      type: "line",
      data: {
        datasets: lines.map(function (type) {
          return { label: type.name, data: points(type.f), borderDash: alone ? [] : type.dash, borderWidth: alone ? 3 : 2, pointRadius: 0 };
        })
      },
      options: {
        maintainAspectRatio: false, // fill the box from page.css
        interaction: { mode: "index", intersect: false }, // hovering shows the value of every line
        scales: {
          x: { type: "linear", min: 1, max: 10, ticks: { display: !small }, title: { display: !small, text: "Size of the input (n)" } },
          y: { min: 0, max: maxSteps, ticks: { display: !small }, title: { display: !small, text: "Number of steps" } }
        },
        plugins: {
          legend: {
            display: !alone,
            labels: { usePointStyle: true, pointStyle: "line", pointStyleWidth: small ? 24 : 40, padding: small ? 8 : 10 }
          },
          tooltip: { position: "nearest" } // stay by the pointer, as O(n!) is far above the graph
        }
      }
    });

    // Clicking a name above the graph hides or shows its line. The card is a link,
    // so keep those clicks from opening the article. (Chart.js has an onClick for
    // this, but it runs a moment later, when the article is already opening.)
    if (small) {
      canvas.addEventListener("click", function (event) {
        if (event.offsetY < chart.chartArea.top) event.preventDefault();
      });
    }

    // A canvas can't use var(--linear) itself, so look the colors up, and do it
    // again whenever the "Dark" switch changes the theme.
    function applyTheme() {
      var css = getComputedStyle(document.documentElement);
      function color(name) { return css.getPropertyValue(name).trim(); }

      chart.data.datasets.forEach(function (line, i) {
        line.borderColor = line.backgroundColor = color(lines[i].color);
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
  }

  // A graph whose canvas isn't on the page is skipped.
  drawGraph("big-o-graph", types, 50);
  drawGraph("big-o-card-graph", types, 50, true);

  // The numbers are the places in the list of types above, counting from 0.
  drawGraph("constant-graph",    [types[0]], 10);
  drawGraph("linear-graph",      [types[1]], 10);
  drawGraph("quadratic-graph",   [types[2]], 100); // n² reaches 100 steps at n = 10
  drawGraph("logarithmic-graph", [types[3]], 10);
})();
