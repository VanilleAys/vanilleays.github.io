---
# PLACEHOLDER PROJECT: replace with one of your own.
title: Driftwood Engine
description: A C++20 game engine with a Vulkan renderer, an entity-component system and an in-engine editor.
image: /assets/images/projects/driftwood-engine.svg
image_alt: Wireframe cube above a glowing grid
background: /assets/images/projects/driftwood-engine-bg.svg  # image behind the whole page (16:9)
order: 1            # position on the site (1 = first)
featured: true      # show on the home page
type: Personal project
year: 2026
role: Solo developer
team: Solo
duration: 8 months, ongoing
tools: [C++20, Vulkan, Dear ImGui, CMake]
links:
  - label: Source code
    url: "#"
  - label: Watch the demo
    url: "#"
---

## Overview

Driftwood started as a way to understand what happens between "load a mesh"
and "pixels on screen". It is now a small but complete engine: a
deferred Vulkan renderer, a data-oriented entity-component system, hot
reloading for shaders and assets, and an editor built with Dear ImGui.

## What I built

- **Render graph:** passes declare the resources they read and write, and the
  graph orders them, inserts barriers and reuses memory between passes.
- **Entity-component system:** components are stored in tightly packed arrays,
  so systems iterate over exactly the data they need.
- **Editor:** scene hierarchy, inspector, gizmos and an asset browser that
  picks up file changes while the engine runs.

```cpp
// Each pass names what it reads and writes; the graph does the rest.
graph.AddPass("Lighting", [&](PassBuilder& pass) {
    pass.Read(gbuffer.albedo);
    pass.Read(gbuffer.normals);
    pass.Write(hdrTarget);
}, [&](CommandList& cmd) {
    cmd.Draw(fullscreenTriangle);
});
```

## What I learned

Designing the render graph taught me to think about the GPU as a separate
machine with its own timeline. Moving barrier placement out of individual
passes removed a whole class of synchronization bugs.

Metal Gear 1
Metal Gear Solid