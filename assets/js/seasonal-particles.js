// Seasonal particles: shapes that drift down behind the page.
//
//   winter (Dec-Feb)  snowflakes      spring (Mar-May)  grass blades
//   summer (Jun-Aug)  little suns     autumn (Sep-Nov)  leaves
//
// The season comes from the visitor's date (northern hemisphere). To preview
// another season, add ?season=spring (or winter, summer, autumn) to any address,
// or use the temporary season button in the bottom-right corner.
//
// The particles are drawn on one <canvas> that sits behind the page content
// (.season-particles in _sass/portfolio.scss), so they never cover text or
// catch clicks. Visitors who turned on "reduce motion" in their system
// settings get no particles. Loaded on every page by _includes/head.html.
(function () {
  "use strict";

  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // ---- How each season looks. Ranges are [min, max]; a particle picks a
  // ---- random value in between. Sizes in pixels, speeds in pixels a second.
  var SEASONS = {
    winter: {
      draw: drawSnowflake,
      colors: ["#60a5fa", "#818cf8", "#93c5fd"],
      size: [8, 15],
      fall: [22, 42],
      sway: [10, 30],   // how far it drifts left and right
      spin: 0.5,       // most turns a second, either way
      flip: false      // tumble (squash left-right) while falling
    },
    spring: {
      draw: drawGrass,
      colors: ["#65a30d", "#4d7c0f", "#22c55e", "#84cc16"],
      size: [11, 18],
      fall: [26, 46],
      sway: [14, 30],
      spin: 0.8,
      flip: true
    },
    summer: {
      draw: drawSun,
      colors: ["#f59e0b", "#fbbf24", "#eab308"],
      size: [9, 15],
      fall: [18, 34],
      sway: [8, 22],
      spin: 0.3,
      flip: false
    },
    autumn: {
      draw: drawLeaf,
      colors: ["#ea580c", "#c2410c", "#b45309", "#d97706", "#dc2626"],
      size: [11, 18],
      fall: [28, 50],
      sway: [24, 50],
      spin: 1.2,
      flip: true
    }
  };
  var OPACITY = [0.65, 0.95];  // 1 is fully solid
  var PIXELS_PER_PARTICLE = 35; // one particle per this much screen width...
  var MIN_PARTICLES = 14;       // ...but at least this many (phones)
  var MAX_PARTICLES = 45;       // ...and at most this many (wide screens)

  // TEMPORARY: a button in the bottom-right corner that switches between the
  // seasons, for trying them out. Set to false to remove it (its styles are
  // under .season-switcher in _sass/portfolio.scss). The chosen season is
  // remembered while the browser tab stays open.
  var SHOW_SEASON_BUTTON = true;

  var BY_MONTH = ["winter", "winter", "spring", "spring", "spring", "summer",
                  "summer", "summer", "autumn", "autumn", "autumn", "winter"];
  var ORDER = ["winter", "spring", "summer", "autumn"];
  var LABELS = {
    winter: "\u2744\uFE0F Winter",       // snowflake emoji
    spring: "\uD83C\uDF31 Spring",       // seedling emoji
    summer: "\u2600\uFE0F Summer",       // sun emoji
    autumn: "\uD83C\uDF42 Autumn"        // fallen leaf emoji
  };

  // The address (?season=...) wins, then the button's last choice, then the date.
  var seasonName = new URLSearchParams(location.search).get("season");
  if (!SEASONS[seasonName] && SHOW_SEASON_BUTTON) {
    try { seasonName = sessionStorage.getItem("season"); } catch (e) {}
  }
  if (!SEASONS[seasonName]) seasonName = BY_MONTH[new Date().getMonth()];
  var season = SEASONS[seasonName];

  var canvas = document.createElement("canvas");
  canvas.className = "season-particles";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  var ctx = canvas.getContext("2d");
  if (!ctx) return;

  var width = 0;
  var height = 0;
  var particles = [];

  function random(range) {
    return range[0] + Math.random() * (range[1] - range[0]);
  }

  function makeParticle(anywhere) {
    var size = random(season.size);
    return {
      x: Math.random() * width,
      // At the start they are spread over the screen; after that, each one
      // comes in just above the top edge.
      y: anywhere ? Math.random() * height : -size * 2 - Math.random() * 40,
      size: size,
      fall: random(season.fall),
      sway: random(season.sway),
      swaySpeed: 0.4 + Math.random() * 0.6,
      drift: (Math.random() - 0.5) * 8,
      phase: Math.random() * Math.PI * 2,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() * 2 - 1) * season.spin,
      flipSpeed: 1 + Math.random() * 2,
      color: season.colors[Math.floor(Math.random() * season.colors.length)],
      opacity: random(OPACITY)
    };
  }

  function resize() {
    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    // The visible area without scrollbars, so the drawing isn't stretched.
    width = document.documentElement.clientWidth;
    height = document.documentElement.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    var count = Math.round(width / PIXELS_PER_PARTICLE);
    count = Math.max(MIN_PARTICLES, Math.min(MAX_PARTICLES, count));
    while (particles.length < count) particles.push(makeParticle(true));
    particles.length = count;
  }

  var last = 0;
  var time = 0;

  function frame(now) {
    // Never step more than 1/20 s at once, e.g. after switching back to the tab.
    var dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    time += dt;

    ctx.clearRect(0, 0, width, height);
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      p.y += p.fall * dt;
      p.x += p.drift * dt;
      p.angle += p.spin * dt;

      if (p.y > height + p.size * 2) {
        particles[i] = p = makeParticle(false);
      }

      var x = p.x + Math.sin(time * p.swaySpeed + p.phase) * p.sway;
      ctx.save();
      ctx.globalAlpha = p.opacity;
      ctx.translate(x, p.y);
      ctx.rotate(p.angle);
      if (season.flip) {
        // Squash left-right to look like it is turning over; never fully flat.
        var flip = Math.cos(time * p.flipSpeed + p.phase);
        ctx.scale(Math.abs(flip) < 0.15 ? (flip < 0 ? -0.15 : 0.15) : flip, 1);
      }
      ctx.fillStyle = ctx.strokeStyle = p.color;
      season.draw(ctx, p.size);
      ctx.restore();
    }

    requestAnimationFrame(frame);
  }

  // ---- The shapes. Each is drawn around (0, 0) and about `r` pixels in radius.

  function drawSnowflake(ctx, r) {
    ctx.lineWidth = Math.max(1, r * 0.16);
    ctx.lineCap = "round";
    ctx.beginPath();
    for (var i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r);
      ctx.moveTo(0, -r * 0.55);
      ctx.lineTo(-r * 0.28, -r * 0.8);
      ctx.moveTo(0, -r * 0.55);
      ctx.lineTo(r * 0.28, -r * 0.8);
    }
    ctx.stroke();
  }

  function drawGrass(ctx, r) {
    // One curved blade, wide at the bottom and pointed at the top.
    ctx.beginPath();
    ctx.moveTo(-r * 0.16, r);
    ctx.quadraticCurveTo(-r * 0.2, 0, r * 0.35, -r);
    ctx.quadraticCurveTo(r * 0.02, -r * 0.05, r * 0.16, r);
    ctx.closePath();
    ctx.fill();
  }

  function drawSun(ctx, r) {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = Math.max(1, r * 0.14);
    ctx.lineCap = "round";
    ctx.beginPath();
    for (var i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.moveTo(0, -r * 0.68);
      ctx.lineTo(0, -r);
    }
    ctx.stroke();
  }

  function drawLeaf(ctx, r) {
    // A pointed oval with a short stem and a faint middle vein.
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.85, -r * 0.15, 0, r * 0.8);
    ctx.quadraticCurveTo(-r * 0.85, -r * 0.15, 0, -r);
    ctx.fill();
    ctx.lineWidth = Math.max(1, r * 0.1);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.7);
    ctx.lineTo(0, r * 1.15);
    ctx.globalAlpha *= 0.6;
    ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
    ctx.stroke();
  }

  // TEMPORARY: the season button (see SHOW_SEASON_BUTTON above).
  function addSeasonButton() {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "season-switcher";

    function label() {
      button.textContent = LABELS[seasonName];
      button.setAttribute("aria-label", "Season: " + seasonName + ". Switch to the next season");
      button.title = "Switch season";
    }
    label();

    button.addEventListener("click", function () {
      seasonName = ORDER[(ORDER.indexOf(seasonName) + 1) % ORDER.length];
      season = SEASONS[seasonName];
      try { sessionStorage.setItem("season", seasonName); } catch (e) {}
      for (var i = 0; i < particles.length; i++) particles[i] = makeParticle(true);
      label();
    });
    document.body.appendChild(button);
  }

  resize();
  window.addEventListener("resize", resize);
  if (SHOW_SEASON_BUTTON) addSeasonButton();
  requestAnimationFrame(frame);
})();
