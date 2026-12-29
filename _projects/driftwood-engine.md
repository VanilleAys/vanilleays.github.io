---
# PLACEHOLDER PROJECT: replace with one of your own. Every field is explained
# in _templates/project.md.
title: Driftwood Engine
description: A C++20 game engine with a Vulkan renderer, an entity-component system and an in-engine editor.
tags: [C++20, Vulkan, Dear ImGui, CMake]
thumbnail: /assets/projects/driftwood-engine/thumbnail.svg
thumbnail_alt: Wireframe cube above a glowing grid
archived: true
date: 2026-12-20
last_modified_at: 2026-12-29
download: "#"
download_size: 64 MB  # placeholder
source: "#"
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
