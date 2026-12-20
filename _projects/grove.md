---
# PLACEHOLDER PROJECT: replace with one of your own.
title: Grove
description: A procedural terrain tool that generates landscapes with erosion and fills them with GPU-instanced vegetation.
image: /assets/images/projects/grove.svg
image_alt: Layered green hills with pine trees
background: /assets/images/projects/grove-bg.svg  # image behind the whole page (16:9)
order: 4
featured: true
type: Student team project
year: 2024
role: Terrain & rendering programmer
team: 3 programmers
duration: 6 weeks
tools: [C++, OpenGL, Compute shaders, Dear ImGui]
links:
  - label: Download for Windows
    url: "#"  # a file on itch.io or GitHub Releases, for example
  - label: Source code
    url: "#"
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
