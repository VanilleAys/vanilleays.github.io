// Snow on the home page: a small falling-sand simulation on the GPU (WebGPU).
//
// The snow fills the area above the line under your intro. Flakes fall in at
// the top, land on everything in the intro (the letters of the text, your
// photo, the logo and the social links), pile up on the line and slide off
// slopes. Lying flakes slowly melt and fade away, so the snow never piles up
// too much. Move the mouse through the snow to push it around, and click (or
// tap) to throw the flakes near it in all directions.
//
// How it works:
// - The area is a grid of cells, each SETTINGS.cellSize pixels. Every cell
//   holds 0 (empty) or a flake. A flake's lowest 8 bits are its tone (1 to
//   255); the next 8 bits are how far it has melted (0 to 255).
// - Obstacles: the page's text, images and icons are drawn into a small 2D
//   canvas at grid size (the "mask"), using the same fonts and positions as the
//   page. Cells covered by the mask are solid. The mask is redrawn whenever the
//   intro changes size or content.
// - Each step, a compute shader splits the grid into 2x2 blocks. One GPU thread
//   moves the flakes inside one block, so no two threads ever write the same
//   cell. The blocks shift by one cell every other step, so flakes can cross
//   block borders (this is called the Margolus neighbourhood).
// - A click lifts the flakes near the mouse out of the grid into a list of
//   flying flakes, each with a position and a speed. Every frame they move
//   (with gravity and air drag) until they hit something, then land back in
//   the grid.
// - A render pass then draws one triangle over the canvas and colours each
//   pixel from its cell (empty cells stay see-through), plus a small square
//   for every flying flake.
//
// Browsers without WebGPU, and visitors who turned on "reduce motion", get no
// snow. Loaded by _layouts/home.html; the canvas is styled by .snow-sim in
// _sass/portfolio.scss.
(async function () {
  "use strict";

  var SETTINGS = {
    cellSize: 3,        // size of one snow grain, in pixels
    snowfall: 0.014,   // chance per step that a flake starts in each top cell
    fall: 0.35,         // chance per step that a flake in the air falls a cell
    drift: 0.15,        // chance per step that it drifts sideways while falling
    slide: 0.5,         // chance per step that a flake slides down a slope
    meltSeconds: 30,    // how long a lying flake lasts, on average
    fadeFrom: 10.0,      // it starts fading after this part of that time
    stepsPerSecond: 120, // simulation speed, the same on 60 Hz and 120 Hz screens
    pushRadius: 5,      // the mouse is a round, solid blob this many cells wide (radius)
    pushReach: 10,       // flakes this many cells around it are pushed along
    pushSteps: 6,       // push moves per frame: higher pushes snow further
    blastRadius: 30,    // a left click throws the flakes this many cells around the mouse...
    blastStrength: 310, // ...this fast, in cells per second
    airGravity: 90,     // thrown flakes fall back with this pull (cells per second, per second)
    airDrag: 0.25,      // part of their speed they keep after a second in the air
    colorLight: "#c9daf3",
    colorDark: "#93abd3"
  };

  if (!navigator.gpu) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var hero = document.querySelector(".hero");
  if (!hero) return;

  var adapter = await navigator.gpu.requestAdapter();
  if (!adapter) return;
  var device = await adapter.requestDevice();
  var CELL = SETTINGS.cellSize;

  // ---- Shaders -----------------------------------------------------------

  function f(x) { return x.toFixed(6); }
  function vec3(hex) {
    var n = parseInt(hex.slice(1), 16);
    return "vec3<f32>(" + [n >> 16, (n >> 8) & 255, n & 255].map(function (c) { return f(c / 255); }).join(", ") + ")";
  }

  var SIMULATE = /* wgsl */ `
    struct Step {
      size: vec2<i32>,      // grid width and height, in cells
      offset: vec2<i32>,    // block offset this step: 0 or 1 on each axis
      cursor: vec2<f32>,    // mouse position, in cells
      velocity: vec2<f32>,  // mouse movement, in cells per frame
      radius: f32,          // mouse radius in cells; 0 when the mouse is away
      seed: u32,            // different every step
      mode: u32,            // 0: gravity, 1: push
      spawn: f32,           // chance per top cell that a new flake starts
    };

    @group(0) @binding(0) var<uniform> P: Step;
    @group(0) @binding(1) var<storage, read_write> cells: array<u32>;
    @group(0) @binding(2) var<storage, read> solid: array<u32>;

    const FALL: f32 = ${f(SETTINGS.fall)};
    const DRIFT: f32 = ${f(SETTINGS.drift)};
    const SLIDE: f32 = ${f(SETTINGS.slide)};
    // A lying flake is checked every other step and melts one of 255 levels
    // at a time, so this chance makes it last meltSeconds on average.
    const MELT: f32 = ${f(Math.min(1, 255 / (SETTINGS.meltSeconds * SETTINGS.stepsPerSecond / 2)))};
    const REACH: f32 = ${f(SETTINGS.pushReach)};

    // The 2x2 block this thread owns: 0 top left, 1 top right,
    // 2 bottom left, 3 bottom right. y grows downwards.
    var<private> pos: array<vec2<i32>, 4>;
    var<private> v: array<u32, 4>;
    var<private> rng: u32;

    fn hash(x: u32) -> u32 {
      let s = x * 747796405u + 2891336453u;
      let w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
      return (w >> 22u) ^ w;
    }

    fn rand() -> f32 {
      rng = hash(rng);
      return f32(rng >> 8u) / 16777216.0;
    }

    fn inGrid(p: vec2<i32>) -> bool {
      return p.x >= 0 && p.y >= 0 && p.x < P.size.x && p.y < P.size.y;
    }

    fn cellAt(p: vec2<i32>) -> u32 {
      return u32(p.y * P.size.x + p.x);
    }

    fn inCursor(p: vec2<i32>) -> bool {
      return P.radius > 0.0 && distance(vec2<f32>(p) + 0.5, P.cursor) < P.radius;
    }

    // Can a flake move into block cell k?
    fn isFree(k: u32, avoidCursor: bool) -> bool {
      let p = pos[k];
      if (p.y < 0 || p.y >= P.size.y) { return false; }  // above the top, or the floor line
      if (v[k] != 0u) { return false; }
      if (p.x < 0 || p.x >= P.size.x) { return true; }   // off the sides: it falls out
      if (solid[cellAt(p)] != 0u) { return false; }
      return !(avoidCursor && inCursor(p));
    }

    fn moveFlake(a: u32, b: u32) {
      v[b] = v[a];
      v[a] = 0u;
    }

    fn gravity() {
      // New flakes start in the top row.
      if (pos[0].y == 0) {
        for (var k = 0u; k < 2u; k++) {
          if (inGrid(pos[k]) && v[k] == 0u && solid[cellAt(pos[k])] == 0u && rand() < P.spawn) {
            rng = hash(rng);
            v[k] = 1u + rng % 255u;
          }
        }
      }

      // The two top cells, in random order so nothing leans one way.
      let first = select(0u, 1u, rand() < 0.5);
      for (var n = 0u; n < 2u; n++) {
        let t = (first + n) % 2u;
        if (v[t] == 0u) { continue; }
        let below = t + 2u;
        let diag = 3u - t;
        if (isFree(below, true)) {
          // In the air: fall slowly, sometimes drifting sideways.
          if (isFree(diag, true) && rand() < DRIFT) { moveFlake(t, diag); }
          else if (rand() < FALL) { moveFlake(t, below); }
        } else if (isFree(diag, true) && rand() < SLIDE) {
          moveFlake(t, diag);   // slide down a slope
        } else if (rand() < MELT) {
          // Lying still: melt a little. Fully melted flakes disappear.
          let melted = ((v[t] >> 8u) & 255u) + 1u;
          v[t] = select((v[t] & 255u) | (melted << 8u), 0u, melted >= 255u);
        }
      }
    }

    fn push() {
      let reach = P.radius + REACH;
      for (var k = 0u; k < 4u; k++) {
        if (v[k] == 0u) { continue; }
        let d = vec2<f32>(pos[k]) + 0.5 - P.cursor;
        let dist = length(d);
        if (dist > reach) { continue; }
        // Along with the mouse, and straight out of it when inside it.
        var dir = P.velocity;
        if (dist < P.radius) { dir += d / max(dist, 0.01) * 2.0; }
        if (length(dir) < 0.3) { continue; }
        dir = normalize(dir);

        // Moves inside the block: sideways, up or down, or diagonally.
        let sx = select(-1.0, 1.0, (k & 1u) == 0u);
        let sy = select(-1.0, 1.0, (k & 2u) == 0u);
        let h = sx * dir.x;
        let vv = sy * dir.y;
        let dg = (h + vv) * 0.7071;
        var best = 0.3;
        var dest = 4u;
        if (h > best && isFree(k ^ 1u, false)) { best = h; dest = k ^ 1u; }
        if (vv > best && isFree(k ^ 2u, false)) { best = vv; dest = k ^ 2u; }
        if (dg > best && isFree(k ^ 3u, false)) { best = dg; dest = k ^ 3u; }
        if (dest < 4u) { moveFlake(k, dest); }
      }
    }

    @compute @workgroup_size(8, 8)
    fn simulate(@builtin(global_invocation_id) id: vec3<u32>) {
      let base = vec2<i32>(id.xy) * 2 - P.offset;
      if (base.x >= P.size.x || base.y >= P.size.y) { return; }
      rng = hash(P.seed ^ hash(id.x * 7919u + hash(id.y)));

      for (var k = 0u; k < 4u; k++) {
        pos[k] = base + vec2<i32>(i32(k & 1u), i32(k >> 1u));
        v[k] = 0u;
        if (inGrid(pos[k])) { v[k] = cells[cellAt(pos[k])]; }
      }

      if (P.mode == 0u) { gravity(); } else { push(); }

      for (var k = 0u; k < 4u; k++) {
        if (inGrid(pos[k])) { cells[cellAt(pos[k])] = v[k]; }
      }
    }
  `;

  var MAX_FLYING = 8192;   // most flakes in the air at once

  var AIR = /* wgsl */ `
    struct Air {
      size: vec2<i32>,      // grid width and height, in cells
      center: vec2<f32>,    // where the click was, in cells
      radius: f32,          // blast radius, in cells
      strength: f32,        // blast speed, in cells per second
      dt: f32,              // seconds since the last frame
      seed: u32,
    };

    struct Flyer {
      pos: vec2<f32>,       // position, in cells
      vel: vec2<f32>,       // speed, in cells per second
      flake: u32,           // the flake (tone and melt), 0 for an unused slot
      tries: u32,           // failed landings so far
    };

    @group(0) @binding(0) var<uniform> A: Air;
    @group(0) @binding(1) var<storage, read_write> cells: array<atomic<u32>>;
    @group(0) @binding(2) var<storage, read> solid: array<u32>;
    @group(0) @binding(3) var<storage, read_write> flying: array<Flyer>;
    @group(0) @binding(4) var<storage, read_write> head: atomic<u32>;

    const MAX_FLYING: u32 = ${MAX_FLYING}u;
    const GRAVITY: f32 = ${f(SETTINGS.airGravity)};
    const DRAG: f32 = ${f(SETTINGS.airDrag)};

    var<private> rng: u32;

    fn hash(x: u32) -> u32 {
      let s = x * 747796405u + 2891336453u;
      let w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
      return (w >> 22u) ^ w;
    }

    fn rand() -> f32 {
      rng = hash(rng);
      return f32(rng >> 8u) / 16777216.0;
    }

    fn cellAt(p: vec2<i32>) -> u32 {
      return u32(p.y * A.size.x + p.x);
    }

    // One thread per cell: flakes near the click leave the grid and fly off.
    @compute @workgroup_size(8, 8)
    fn blast(@builtin(global_invocation_id) id: vec3<u32>) {
      let p = vec2<i32>(id.xy);
      if (p.x >= A.size.x || p.y >= A.size.y) { return; }
      let d = vec2<f32>(p) + 0.5 - A.center;
      let dist = length(d);
      if (dist > A.radius) { return; }
      let flake = atomicExchange(&cells[cellAt(p)], 0u);
      if (flake == 0u) { return; }

      // Away from the click, spread out a little, fastest near the middle,
      // and a bit upwards (y grows downwards).
      rng = hash(A.seed ^ hash(cellAt(p)));
      var dir = vec2<f32>(0.0, -1.0);
      if (dist > 0.01) { dir = d / dist; }
      let turn = (rand() - 0.5) * 0.9;
      dir = vec2<f32>(dir.x * cos(turn) - dir.y * sin(turn), dir.x * sin(turn) + dir.y * cos(turn));
      let speed = A.strength * (1.0 - 0.5 * dist / A.radius) * (0.6 + 0.8 * rand());
      let vel = dir * speed - vec2<f32>(0.0, A.strength * 0.3);

      // Take the next slot in the list (the oldest flyer is replaced if full).
      let slot = atomicAdd(&head, 1u) % MAX_FLYING;
      flying[slot] = Flyer(vec2<f32>(p) + 0.5, vel, flake, 0u);
    }

    fn blocked(c: vec2<i32>) -> bool {
      let i = cellAt(c);
      return solid[i] != 0u || atomicLoad(&cells[i]) != 0u;
    }

    // Puts a landing flake in the free cell at pos, or one just above it.
    fn land(pos: vec2<f32>, flake: u32) -> bool {
      var c = vec2<i32>(floor(pos));
      for (var up = 0; up < 3; up++) {
        if (c.y < 0) { return false; }
        if (c.y < A.size.y && solid[cellAt(c)] == 0u) {
          if (atomicCompareExchangeWeak(&cells[cellAt(c)], 0u, flake).exchanged) { return true; }
        }
        c.y -= 1;
      }
      return false;
    }

    // One thread per slot: move every flying flake.
    @compute @workgroup_size(64)
    fn fly(@builtin(global_invocation_id) id: vec3<u32>) {
      let i = id.x;
      if (i >= MAX_FLYING) { return; }
      var f = flying[i];
      if (f.flake == 0u) { return; }

      f.vel.y += GRAVITY * A.dt;
      f.vel *= pow(DRAG, A.dt);

      // Move at most one cell at a time, so flakes can't pass through letters.
      let travel = f.vel * A.dt;
      let n = i32(clamp(ceil(max(abs(travel.x), abs(travel.y))), 1.0, 32.0));
      let stepv = travel / f32(n);
      for (var s = 0; s < n; s++) {
        let next = f.pos + stepv;
        let c = vec2<i32>(floor(next));
        if (c.x < 0 || c.x >= A.size.x) { f.flake = 0u; break; }   // gone off the side
        if (c.y >= A.size.y || (c.y >= 0 && blocked(c))) {
          // Hit something: land in the last free spot.
          if (land(f.pos, f.flake)) {
            f.flake = 0u;
          } else {
            f.vel = vec2<f32>(0.0);
            f.tries += 1u;
            if (f.tries > 60u) { f.flake = 0u; }   // no room anywhere: let it go
          }
          break;
        }
        f.pos = next;   // (above the top it just flies on, out of sight)
      }
      flying[i] = f;
    }
  `;

  var DRAW = /* wgsl */ `
    struct View {
      size: vec2<i32>,  // grid width and height, in cells
      cell: f32,        // size of a cell, in canvas pixels
      pad: f32,
    };

    struct Flyer {
      pos: vec2<f32>,
      vel: vec2<f32>,
      flake: u32,
      tries: u32,
    };

    @group(0) @binding(0) var<uniform> V: View;
    @group(0) @binding(1) var<storage, read> cells: array<u32>;
    @group(0) @binding(2) var<storage, read> flying: array<Flyer>;

    const LIGHT = ${vec3(SETTINGS.colorLight)};
    const DARK = ${vec3(SETTINGS.colorDark)};
    const FADE_FROM: f32 = ${f(Math.min(SETTINGS.fadeFrom, 0.99))};

    // One triangle that covers the whole canvas.
    @vertex
    fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4<f32> {
      let p = vec2<f32>(f32((i << 1u) & 2u), f32(i & 2u));
      return vec4<f32>(p * 2.0 - 1.0, 0.0, 1.0);
    }

    // A flake's colour, multiplied by its opacity (the canvas expects that).
    // Every flake has its own tone between the two colours, flakes deeper in
    // a pile (depth 0 to 3) are a little darker, and melting ones fade out.
    fn shade(f: u32, depth: f32) -> vec4<f32> {
      let color = mix(DARK, LIGHT, f32(f & 255u) / 255.0) * (1.0 - depth * 0.04);
      let melted = f32((f >> 8u) & 255u) / 255.0;
      let opacity = clamp((1.0 - melted) / (1.0 - FADE_FROM), 0.0, 1.0);
      return vec4<f32>(color * opacity, opacity);
    }

    fn flake(c: vec2<i32>) -> u32 {
      if (c.x < 0 || c.y < 0 || c.x >= V.size.x || c.y >= V.size.y) { return 0u; }
      return cells[u32(c.y * V.size.x + c.x)];
    }

    @fragment
    fn fs(@builtin(position) frag: vec4<f32>) -> @location(0) vec4<f32> {
      let c = vec2<i32>(floor(frag.xy / V.cell));
      let f = flake(c);
      if (f == 0u) { return vec4<f32>(0.0); }

      var depth = 0.0;
      for (var i = 1; i <= 3; i++) {
        if (flake(c - vec2<i32>(0, i)) != 0u) { depth += 1.0; }
      }
      return shade(f, depth);
    }

    // Flying flakes: one small square per slot, snapped to the grid.
    struct FlyerOut {
      @builtin(position) pos: vec4<f32>,
      @location(0) @interpolate(flat) flake: u32,
    };

    @vertex
    fn flyerVs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> FlyerOut {
      var o: FlyerOut;
      let f = flying[ii];
      o.flake = f.flake;
      o.pos = vec4<f32>(2.0, 2.0, 0.0, 1.0);   // unused slots: off screen
      if (f.flake == 0u) { return o; }
      var corners = array<vec2<f32>, 6>(
        vec2<f32>(0.0, 0.0), vec2<f32>(1.0, 0.0), vec2<f32>(0.0, 1.0),
        vec2<f32>(0.0, 1.0), vec2<f32>(1.0, 0.0), vec2<f32>(1.0, 1.0));
      let cell = floor(f.pos) + corners[vi];
      let size = vec2<f32>(V.size);
      o.pos = vec4<f32>(cell.x / size.x * 2.0 - 1.0, 1.0 - cell.y / size.y * 2.0, 0.0, 1.0);
      return o;
    }

    @fragment
    fn flyerFs(v: FlyerOut) -> @location(0) vec4<f32> {
      return shade(v.flake, 0.0);
    }
  `;

  // ---- GPU objects -------------------------------------------------------

  var canvas = document.createElement("canvas");
  canvas.className = "snow-sim";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  var context = canvas.getContext("webgpu");
  var format = navigator.gpu.getPreferredCanvasFormat();
  context.configure({ device: device, format: format, alphaMode: "premultiplied" });

  // The step settings go in one buffer with a slot per step; each dispatch
  // picks its slot with a dynamic offset.
  var SLOTS = 64;
  var STRIDE = Math.max(256, device.limits.minUniformBufferOffsetAlignment);
  var stepBytes = new ArrayBuffer(SLOTS * STRIDE);
  var stepI32 = new Int32Array(stepBytes);
  var stepF32 = new Float32Array(stepBytes);
  var stepU32 = new Uint32Array(stepBytes);
  var stepBuffer = device.createBuffer({ size: SLOTS * STRIDE, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  var viewBuffer = device.createBuffer({ size: 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });

  var simLayout = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: "uniform", hasDynamicOffset: true, minBindingSize: 48 } },
      { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: "storage" } },
      { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: "read-only-storage" } }
    ]
  });
  var simPipeline = device.createComputePipeline({
    layout: device.createPipelineLayout({ bindGroupLayouts: [simLayout] }),
    compute: { module: device.createShaderModule({ code: SIMULATE }), entryPoint: "simulate" }
  });
  var drawModule = device.createShaderModule({ code: DRAW });
  var drawPipeline = device.createRenderPipeline({
    layout: "auto",
    vertex: { module: drawModule, entryPoint: "vs" },
    fragment: { module: drawModule, entryPoint: "fs", targets: [{ format: format }] },
    primitive: { topology: "triangle-list" }
  });
  var flyerPipeline = device.createRenderPipeline({
    layout: "auto",
    vertex: { module: drawModule, entryPoint: "flyerVs" },
    fragment: { module: drawModule, entryPoint: "flyerFs", targets: [{ format: format }] },
    primitive: { topology: "triangle-list" }
  });

  // Flying flakes (after a click): their settings, the list, and the next
  // free slot in it.
  var airBytes = new ArrayBuffer(32);
  var airI32 = new Int32Array(airBytes);
  var airF32 = new Float32Array(airBytes);
  var airU32 = new Uint32Array(airBytes);
  var airBuffer = device.createBuffer({ size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  var flyingBuffer = device.createBuffer({ size: MAX_FLYING * 24, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  var headBuffer = device.createBuffer({ size: 4, usage: GPUBufferUsage.STORAGE });
  var airLayout = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: "uniform" } },
      { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: "storage" } },
      { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: "read-only-storage" } },
      { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: "storage" } },
      { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: "storage" } }
    ]
  });
  var airModule = device.createShaderModule({ code: AIR });
  var airPipelineLayout = device.createPipelineLayout({ bindGroupLayouts: [airLayout] });
  var blastPipeline = device.createComputePipeline({ layout: airPipelineLayout, compute: { module: airModule, entryPoint: "blast" } });
  var flyPipeline = device.createComputePipeline({ layout: airPipelineLayout, compute: { module: airModule, entryPoint: "fly" } });
  var flyerGroup = device.createBindGroup({
    layout: flyerPipeline.getBindGroupLayout(0),
    entries: [
      { binding: 0, resource: { buffer: viewBuffer } },
      { binding: 2, resource: { buffer: flyingBuffer } }
    ]
  });

  // ---- The grid ----------------------------------------------------------

  var W = 0;
  var H = 0;
  var cellBuffer = null;
  var solidBuffer = null;
  var solidData = null;
  var simGroup = null;
  var drawGroup = null;
  var airGroup = null;

  function createGrid(w, h) {
    if (cellBuffer) { cellBuffer.destroy(); solidBuffer.destroy(); }
    W = w;
    H = h;
    // New buffers start out filled with zeros: no snow, no obstacles.
    cellBuffer = device.createBuffer({ size: W * H * 4, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
    solidBuffer = device.createBuffer({ size: W * H * 4, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
    solidData = new Uint32Array(W * H);
    simGroup = device.createBindGroup({
      layout: simLayout,
      entries: [
        { binding: 0, resource: { buffer: stepBuffer, size: 48 } },
        { binding: 1, resource: { buffer: cellBuffer } },
        { binding: 2, resource: { buffer: solidBuffer } }
      ]
    });
    drawGroup = device.createBindGroup({
      layout: drawPipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: viewBuffer } },
        { binding: 1, resource: { buffer: cellBuffer } }
      ]
    });
    airGroup = device.createBindGroup({
      layout: airLayout,
      entries: [
        { binding: 0, resource: { buffer: airBuffer } },
        { binding: 1, resource: { buffer: cellBuffer } },
        { binding: 2, resource: { buffer: solidBuffer } },
        { binding: 3, resource: { buffer: flyingBuffer } },
        { binding: 4, resource: { buffer: headBuffer } }
      ]
    });
    device.queue.writeBuffer(flyingBuffer, 0, new Uint8Array(MAX_FLYING * 24));  // nothing in the air
  }

  // The floor is the line under the intro: the top border of the search and
  // filter bar (or the bottom of the intro, if that's missing).
  function floorTop() {
    var line = document.querySelector("#projects .filter");
    var top = line ? line.getBoundingClientRect().top : hero.getBoundingClientRect().bottom;
    return top + window.scrollY;
  }

  // Sizes the canvas from the page and redraws the obstacles. Returns false
  // when there is no room for snow.
  function layout() {
    var bottom = floorTop();
    var w = Math.floor(document.documentElement.clientWidth / CELL);
    var h = Math.floor(bottom / CELL);
    if (w < 2 || h < 2) return false;

    canvas.style.top = (bottom - h * CELL) + "px";
    canvas.style.width = w * CELL + "px";
    canvas.style.height = h * CELL + "px";
    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    var pixelsX = Math.round(w * CELL * ratio);
    var pixelsY = Math.round(h * CELL * ratio);
    if (canvas.width !== pixelsX) canvas.width = pixelsX;
    if (canvas.height !== pixelsY) canvas.height = pixelsY;

    var fresh = w !== W || h !== H;
    if (fresh) createGrid(w, h);
    var view = new ArrayBuffer(16);
    new Int32Array(view, 0, 2).set([W, H]);
    new Float32Array(view, 8, 1)[0] = canvas.width / W;
    device.queue.writeBuffer(viewBuffer, 0, view);

    drawObstacles();
    if (fresh) warmUp();
    return true;
  }

  // ---- Obstacles ---------------------------------------------------------

  var mask = document.createElement("canvas");
  var maskContext = mask.getContext("2d", { willReadFrequently: true });
  var range = document.createRange();

  function drawObstacles() {
    var g = maskContext;
    mask.width = W;
    mask.height = H;
    var origin = canvas.getBoundingClientRect();
    // Page pixels (relative to the window) to cells.
    g.setTransform(1 / CELL, 0, 0, 1 / CELL, -origin.left / CELL, -origin.top / CELL);
    g.fillStyle = g.strokeStyle = "#000";
    g.lineWidth = 1.5;   // thickens thin letters a little
    g.lineJoin = "round";

    // Text: every word, drawn where the page shows it, in the same font.
    var walker = document.createTreeWalker(hero, NodeFilter.SHOW_TEXT);
    var node;
    while ((node = walker.nextNode())) {
      var parent = node.parentElement;
      if (!parent || parent.closest("script, style")) continue;
      var s = getComputedStyle(parent);
      g.font = s.fontStyle + " " + s.fontWeight + " " + s.fontSize + " " + s.fontFamily;
      var words = /\S+/g;
      var m;
      while ((m = words.exec(node.data))) {
        range.setStart(node, m.index);
        range.setEnd(node, m.index + m[0].length);
        var rects = range.getClientRects();
        if (!rects.length) continue;
        var metrics = g.measureText(m[0]);
        var descent = metrics.fontBoundingBoxDescent || parseFloat(s.fontSize) * 0.22;
        var baseline = rects[0].bottom - descent;
        g.fillText(m[0], rects[0].left, baseline);
        g.strokeText(m[0], rects[0].left, baseline);
      }
    }

    // Images (round ones stay round), icons and the switches in the menu.
    hero.querySelectorAll("img, svg, .switch-track").forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      g.beginPath();
      if (getComputedStyle(el).borderRadius.indexOf("50%") !== -1) {
        g.ellipse(r.left + r.width / 2, r.top + r.height / 2, r.width / 2, r.height / 2, 0, 0, Math.PI * 2);
      } else {
        g.rect(r.left, r.top, r.width, r.height);
      }
      g.fill();
    });

    var pixels = g.getImageData(0, 0, W, H).data;
    for (var i = 0; i < solidData.length; i++) {
      solidData[i] = pixels[i * 4 + 3] > 64 ? 1 : 0;
    }
    device.queue.writeBuffer(solidBuffer, 0, solidData);
  }

  // ---- The mouse ---------------------------------------------------------

  var pointer = { x: 0, y: 0, on: false };
  var cursor = { x: 0, y: 0, vx: 0, vy: 0, active: false };

  function pointerAt(e) {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.on = true;
  }
  function pointerGone() { pointer.on = false; }
  var blastAt = null;  // a click still to be handled, in window pixels
  window.addEventListener("pointermove", pointerAt, { passive: true });
  window.addEventListener("pointerdown", function (e) {
    pointerAt(e);
    if (e.button === 0) blastAt = { x: e.clientX, y: e.clientY };
  }, { passive: true });
  window.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") pointerGone(); });
  window.addEventListener("pointercancel", pointerGone);
  window.addEventListener("blur", pointerGone);
  document.documentElement.addEventListener("pointerleave", pointerGone);

  function clamp(x, limit) { return Math.max(-limit, Math.min(limit, x)); }

  function updateCursor() {
    var r = canvas.getBoundingClientRect();
    var x = (pointer.x - r.left) / CELL;
    var y = (pointer.y - r.top) / CELL;
    var reach = SETTINGS.pushRadius + SETTINGS.pushReach;
    var active = pointer.on && x > -reach && y > -reach && x < W + reach && y < H + reach;
    if (active && cursor.active) {
      cursor.vx = clamp(x - cursor.x, 6) * 0.6 + cursor.vx * 0.4;
      cursor.vy = clamp(y - cursor.y, 6) * 0.6 + cursor.vy * 0.4;
    } else {
      cursor.vx = cursor.vy = 0;
    }
    cursor.x = x;
    cursor.y = y;
    cursor.active = active;
  }

  // ---- Running steps -----------------------------------------------------

  var seed = 1;
  var gravityCount = 0;
  var PUSH_OFFSETS = [[0, 0], [1, 1], [1, 0], [0, 1]];

  function setStep(slot, ox, oy, mode, spawn) {
    var i = slot * STRIDE / 4;
    stepI32[i] = W;
    stepI32[i + 1] = H;
    stepI32[i + 2] = ox;
    stepI32[i + 3] = oy;
    stepF32[i + 4] = cursor.x;
    stepF32[i + 5] = cursor.y;
    stepF32[i + 6] = cursor.vx;
    stepF32[i + 7] = cursor.vy;
    stepF32[i + 8] = cursor.active ? SETTINGS.pushRadius : 0;
    stepU32[i + 9] = seed++;
    stepU32[i + 10] = mode;
    stepF32[i + 11] = spawn;
  }

  function gravityStep(slot, spawn) {
    var o = gravityCount++ & 1;
    setStep(slot, o, o, 0, spawn);
  }

  // Adds the steps set up in slots 0..count-1 to a compute pass.
  function encodeSteps(pass, count) {
    if (count === 0) return;
    device.queue.writeBuffer(stepBuffer, 0, stepBytes, 0, count * STRIDE);
    pass.setPipeline(simPipeline);
    var groupsX = Math.ceil(Math.ceil((W + 1) / 2) / 8);
    var groupsY = Math.ceil(Math.ceil((H + 1) / 2) / 8);
    for (var s = 0; s < count; s++) {
      pass.setBindGroup(0, simGroup, [s * STRIDE]);
      pass.dispatchWorkgroups(groupsX, groupsY);
    }
  }

  // Simulates one flake lifetime (plus time to fall) before the first frame,
  // so the page opens with as much snow lying as there will normally be.
  function warmUp() {
    var wasActive = cursor.active;
    cursor.active = false;
    var total = Math.round((SETTINGS.meltSeconds + 5) * SETTINGS.stepsPerSecond);
    for (var done = 0; done < total; done += SLOTS) {
      var count = Math.min(SLOTS, total - done);
      for (var s = 0; s < count; s++) gravityStep(s, SETTINGS.snowfall);
      var encoder = device.createCommandEncoder();
      var pass = encoder.beginComputePass();
      encodeSteps(pass, count);
      pass.end();
      device.queue.submit([encoder.finish()]);
    }
    cursor.active = wasActive;
  }

  var running = false;
  var lastTime = 0;
  var pending = 0;  // steps owed since the last frame

  function frame(now) {
    if (!running) return;
    updateCursor();

    // At most a tenth of a second at once, e.g. after switching back to the tab.
    var elapsed = lastTime ? Math.min(now - lastTime, 100) : 1000 / 60;
    lastTime = now;
    pending += elapsed / 1000 * SETTINGS.stepsPerSecond;
    var steps = Math.min(Math.floor(pending), 8);
    pending -= Math.floor(pending);

    var slot = 0;
    if (cursor.active) {
      for (var i = 0; i < SETTINGS.pushSteps; i++) {
        var o = PUSH_OFFSETS[i % 4];
        setStep(slot++, o[0], o[1], 1, 0);
      }
    }
    for (var j = 0; j < steps; j++) gravityStep(slot++, SETTINGS.snowfall);

    // A click: where it was, in cells.
    var blast = null;
    if (blastAt) {
      var r = canvas.getBoundingClientRect();
      blast = { x: (blastAt.x - r.left) / CELL, y: (blastAt.y - r.top) / CELL };
      blastAt = null;
    }
    airI32[0] = W;
    airI32[1] = H;
    airF32[2] = blast ? blast.x : 0;
    airF32[3] = blast ? blast.y : 0;
    airF32[4] = SETTINGS.blastRadius;
    airF32[5] = SETTINGS.blastStrength;
    airF32[6] = elapsed / 1000;
    airU32[7] = seed++;
    device.queue.writeBuffer(airBuffer, 0, airBytes);

    var encoder = device.createCommandEncoder();
    var compute = encoder.beginComputePass();
    compute.setBindGroup(0, airGroup);
    if (blast) {
      compute.setPipeline(blastPipeline);
      compute.dispatchWorkgroups(Math.ceil(W / 8), Math.ceil(H / 8));
    }
    compute.setPipeline(flyPipeline);
    compute.dispatchWorkgroups(MAX_FLYING / 64);
    encodeSteps(compute, slot);
    compute.end();

    var pass = encoder.beginRenderPass({
      colorAttachments: [{
        view: context.getCurrentTexture().createView(),
        loadOp: "clear",
        storeOp: "store",
        clearValue: { r: 0, g: 0, b: 0, a: 0 }
      }]
    });
    pass.setPipeline(drawPipeline);
    pass.setBindGroup(0, drawGroup);
    pass.draw(3);
    pass.setPipeline(flyerPipeline);
    pass.setBindGroup(0, flyerGroup);
    pass.draw(6, MAX_FLYING);
    pass.end();
    device.queue.submit([encoder.finish()]);

    requestAnimationFrame(frame);
  }

  // ---- Start -------------------------------------------------------------

  await document.fonts.ready;   // the obstacles need the real fonts
  if (!layout()) return;

  // Redraw the obstacles (and resize if needed) when the intro changes, for
  // example when the logo switches tags or the window is resized.
  var scheduled = false;
  function relayout() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(function () {
      scheduled = false;
      layout();
    });
  }
  window.addEventListener("resize", relayout);
  new ResizeObserver(relayout).observe(hero);
  new MutationObserver(relayout).observe(hero, { subtree: true, childList: true, characterData: true, attributes: true });
  document.fonts.addEventListener("loadingdone", relayout);

  // Only run while the snow is on screen.
  new IntersectionObserver(function (entries) {
    var visible = entries[entries.length - 1].isIntersecting;
    if (visible && !running) {
      running = true;
      lastTime = 0;
      requestAnimationFrame(frame);
    } else if (!visible) {
      running = false;
    }
  }).observe(canvas);
})();
