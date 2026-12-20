// Cook-Torrance microfacet BRDF on a sphere, drawn with WebGL 2.
// Used by _includes/brdf-demo.html. The fragment shader lights the sphere per
// pixel; the page redraws only when a control changes or the light is dragged.
var BRDF_VERTEX = `#version 300 es
void main() {
  // One triangle that covers the whole canvas: no vertex buffer needed.
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

var BRDF_FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uResolution;
uniform vec3 uLightDir;
uniform float uRoughness;
uniform float uMetallic;
uniform int uView; // 0 full BRDF, 1 D, 2 G, 3 F
out vec4 outColor;

const float PI = 3.14159265;
const vec3 ALBEDO = vec3(1.0, 0.71, 0.29); // gold's reflectance, so metallic 1 looks like gold

// Normal distribution: GGX / Trowbridge-Reitz
float distributionGGX(float NdotH, float a) {
  float a2 = a * a;
  float d = NdotH * NdotH * (a2 - 1.0) + 1.0;
  return a2 / (PI * d * d);
}

// Geometry term for one direction: Schlick-GGX
float geometrySchlickGGX(float NdotX, float k) {
  return NdotX / (NdotX * (1.0 - k) + k);
}

// Fresnel: Schlick's approximation
vec3 fresnelSchlick(float VdotH, vec3 F0) {
  return F0 + (1.0 - F0) * pow(clamp(1.0 - VdotH, 0.0, 1.0), 5.0);
}

void main() {
  // A unit sphere seen straight on, with a small margin around it.
  vec2 uv = (2.0 * gl_FragCoord.xy - uResolution) / min(uResolution.x, uResolution.y) * 1.1;
  float dist = length(uv);
  float coverage = clamp((1.0 - dist) / fwidth(dist), 0.0, 1.0); // smooth edge
  if (coverage <= 0.0) { outColor = vec4(0.0); return; }

  vec3 N = vec3(uv, sqrt(max(1.0 - dist * dist, 0.0)));
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 L = normalize(uLightDir);
  vec3 H = normalize(V + L);
  float NdotL = max(dot(N, L), 0.0);
  float NdotV = max(dot(N, V), 1e-4);
  float NdotH = max(dot(N, H), 0.0);
  float VdotH = max(dot(V, H), 0.0);

  float a = uRoughness * uRoughness;
  float k = (uRoughness + 1.0) * (uRoughness + 1.0) / 8.0;
  vec3 F0 = mix(vec3(0.04), ALBEDO, uMetallic);

  float D = distributionGGX(NdotH, a);
  float G = geometrySchlickGGX(NdotV, k) * geometrySchlickGGX(NdotL, k);
  vec3 F = fresnelSchlick(VdotH, F0);

  vec3 color;
  if (uView == 1) {
    color = vec3(D / (1.0 + D)); // squashed so the peak stays visible
  } else if (uView == 2) {
    color = vec3(G);
  } else if (uView == 3) {
    color = F;
  } else {
    vec3 specular = D * G * F / (4.0 * NdotV * max(NdotL, 1e-4));
    vec3 diffuse = (1.0 - F) * (1.0 - uMetallic) * ALBEDO / PI;
    color = (diffuse + specular) * NdotL * 3.0 + 0.03 * ALBEDO; // light strength 3, a little ambient
    color = color / (1.0 + color); // Reinhard tone mapping
  }
  color = pow(color, vec3(1.0 / 2.2)); // linear to display gamma
  outColor = vec4(color * coverage, coverage); // premultiplied alpha
}`;

document.querySelectorAll(".brdf-demo:not([data-ready])").forEach(function (demo) {
  demo.setAttribute("data-ready", "");
  var canvas = demo.querySelector("canvas");
  var gl = canvas.getContext("webgl2");
  if (!gl) {
    demo.querySelector(".brdf-demo-fallback").hidden = false;
    return;
  }

  function compile(type, source) {
    var shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
    return shader;
  }
  var program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, BRDF_VERTEX));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, BRDF_FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(program));
  gl.useProgram(program);

  function uniform(name) { return gl.getUniformLocation(program, name); }
  var loc = {
    resolution: uniform("uResolution"), light: uniform("uLightDir"),
    roughness: uniform("uRoughness"), metallic: uniform("uMetallic"), view: uniform("uView")
  };
  var input = {
    roughness: demo.querySelector("[name=roughness]"),
    metallic: demo.querySelector("[name=metallic]"),
    view: demo.querySelector("[name=view]")
  };
  var caption = demo.querySelector("figcaption");
  var hints = [
    "Drag on the sphere to move the light. Drag past its edge to move the light behind it.",
    "D: how many microfacets face halfway between the light and you. Lower roughness makes the peak smaller and brighter.",
    "G: microfacets hiding each other where the light or your view skims the surface. Rougher surfaces lose more light there.",
    "F: with one distant light, every pixel sees the same angle between light and view, so F is flat. Drag the light behind the sphere to watch it rise."
  ];
  var light = [0.5, 0.6, 0.62];

  function draw() {
    // Size the canvas to its place on the page, sharp on high-DPI screens.
    var dpr = window.devicePixelRatio || 1;
    var w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.uniform2f(loc.resolution, w, h);
    gl.uniform3fv(loc.light, light);
    gl.uniform1f(loc.roughness, +input.roughness.value);
    gl.uniform1f(loc.metallic, +input.metallic.value);
    gl.uniform1i(loc.view, +input.view.value);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // Show the slider values next to the sliders, and what the current view shows.
    [input.roughness, input.metallic].forEach(function (slider) {
      slider.nextElementSibling.textContent = (+slider.value).toFixed(2);
    });
    caption.textContent = hints[+input.view.value];
  }

  // Dragging moves the light. The distance from the sphere's center sets the
  // light's angle from the view direction: 90 degrees at the sphere's edge,
  // and beyond the edge the light moves around behind the sphere.
  var dragging = false;
  function moveLight(e) {
    var r = canvas.getBoundingClientRect();
    var x = ((e.clientX - r.left) / r.width * 2 - 1) * 1.1; // same units as the shader:
    var y = (1 - (e.clientY - r.top) / r.height * 2) * 1.1; // the sphere has radius 1
    var dist = Math.hypot(x, y) || 1;
    var angle = Math.min(Math.hypot(x, y), 1.7) * Math.PI / 2;
    light = [x / dist * Math.sin(angle), y / dist * Math.sin(angle), Math.cos(angle)];
    draw();
  }
  canvas.addEventListener("pointerdown", function (e) { dragging = true; canvas.setPointerCapture(e.pointerId); moveLight(e); });
  canvas.addEventListener("pointermove", function (e) { if (dragging) moveLight(e); });
  canvas.addEventListener("pointerup", function () { dragging = false; });
  canvas.addEventListener("pointercancel", function () { dragging = false; });
  demo.addEventListener("input", draw);     // the sliders and the menu
  new ResizeObserver(draw).observe(canvas); // also draws the first frame
});
