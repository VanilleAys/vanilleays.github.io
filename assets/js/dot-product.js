// Interactive dot product demo, used by _includes/dot-product.html.
// Click or drag anywhere in the grid: the nearest arrow's tip follows the pointer.
document.querySelectorAll(".dot-demo:not([data-ready])").forEach(function (demo) {
  demo.setAttribute("data-ready", "");
  var svg = demo.querySelector("svg");
  var readout = demo.querySelector(".dot-demo-readout");
  var v = { a: [3, 1], b: [1, 3] };
  var dragging = null;

  function add(tag, cls, text) {
    var node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    node.setAttribute("class", cls);
    if (text) node.textContent = text;
    svg.appendChild(node);
    return node;
  }
  // Positions use y pointing up; SVG's y points down, hence the minus signs.
  function setLine(node, from, to) {
    node.setAttribute("x1", from[0]); node.setAttribute("y1", -from[1]);
    node.setAttribute("x2", to[0]);   node.setAttribute("y2", -to[1]);
  }
  function setPos(node, p, x, y) {
    node.setAttribute(x, p[0]); node.setAttribute(y, -p[1]);
  }

  for (var i = -5; i <= 5; i++) {
    var cls = i === 0 ? "axis" : "grid";
    setLine(add("line", cls), [i, -5], [i, 5]);
    setLine(add("line", cls), [-5, i], [5, i]);
  }
  var shadow = add("line", "shadow"); // b projected onto a
  var drop = add("line", "drop");     // from b's tip down to that projection
  var parts = {
    a: { line: add("line", "vec vec-a"), tip: add("circle", "tip vec-a"), label: add("text", "label vec-a", "a") },
    b: { line: add("line", "vec vec-b"), tip: add("circle", "tip vec-b"), label: add("text", "label vec-b", "b") }
  };

  function draw() {
    var a = v.a, b = v.b;
    var dot = a[0] * b[0] + a[1] * b[1];
    var lenA = Math.hypot(a[0], a[1]), lenB = Math.hypot(b[0], b[1]);
    var k = lenA ? dot / (lenA * lenA) : 0;
    var p = [a[0] * k, a[1] * k];
    setLine(shadow, [0, 0], p);
    setLine(drop, b, p);
    ["a", "b"].forEach(function (name) {
      var tip = v[name], part = parts[name];
      setLine(part.line, [0, 0], tip);
      setPos(part.tip, tip, "cx", "cy");
      part.tip.setAttribute("r", 0.25);
      setPos(part.label, [tip[0] + 0.35, tip[1] + 0.35], "x", "y");
    });
    var text = "a · b = " + a[0] + " × " + b[0] + " + " + a[1] + " × " + b[1] + " = " + dot;
    if (lenA && lenB) {
      var cos = Math.max(-1, Math.min(1, dot / (lenA * lenB)));
      text += "   (angle " + Math.round(Math.acos(cos) * 180 / Math.PI) + "°)";
    }
    readout.textContent = text;
  }

  function pointer(e) {
    var p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    return [p.x, -p.y];
  }
  function moveTo(e) {
    v[dragging] = pointer(e).map(function (n) {
      return Math.max(-4.5, Math.min(4.5, Math.round(n * 2) / 2)); // snap to steps of 0.5
    });
    draw();
  }
  svg.addEventListener("pointerdown", function (e) {
    var p = pointer(e);
    var dA = Math.hypot(p[0] - v.a[0], p[1] - v.a[1]);
    var dB = Math.hypot(p[0] - v.b[0], p[1] - v.b[1]);
    dragging = dA <= dB ? "a" : "b";
    svg.setPointerCapture(e.pointerId);
    moveTo(e);
  });
  svg.addEventListener("pointermove", function (e) { if (dragging) moveTo(e); });
  svg.addEventListener("pointerup", function () { dragging = null; });
  svg.addEventListener("pointercancel", function () { dragging = null; });
  draw();
});
