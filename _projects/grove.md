---
# PLACEHOLDER PROJECT: replace with one of your own. Every field is explained
# in _templates/project.md.
title: Grove
description: A procedural terrain tool that generates landscapes with erosion and fills them with GPU-instanced vegetation.
tags: [C++, OpenGL, Compute shaders, Dear ImGui]
thumbnail: /assets/projects/grove/thumbnail.svg
thumbnail_alt: Layered green hills with pine trees
archived: true
date: 2026-12-20
last_modified_at: 2026-12-29
download: "#"
download_size: 38 MB  # placeholder
source: "#"
---

## Overview

Grove lets you shape a landscape with a few sliders: noise layers set the
overall shape, erosion carves rivers and valleys, and rules place trees,
rocks and grass based on height and slope.

## My contributions

- **Erosion on the GPU:** a hydraulic erosion simulation in compute shaders,
  fast enough to update while you drag a slider.
- **Vegetation:** hundreds of thousands of instanced trees and grass blades,
  culled on the GPU so only visible ones are drawn.
- **Level of detail:** terrain tiles switch between detail levels based on
  distance, without visible seams.

## What I learned

Moving the erosion from the CPU to compute shaders made it about 40 times
faster, which turned it from a "generate and wait" step into something you
could play with. Fast feedback made the tool far more fun to use.
