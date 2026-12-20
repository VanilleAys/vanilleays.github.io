---
# PLACEHOLDER ARTICLE: replace with one of your own.
title: Microfacets
description: Why rough surfaces blur their reflections. The microfacet model treats every surface as countless tiny mirrors.
image: /assets/images/articles/microfacets.svg
image_alt: Parallel light rays hitting a jagged surface of tiny mirrors and reflecting in different directions, one of them towards an eye
order: 3
year: 2026
topics: [Rendering, PBR, Shading]
math: true  # loads MathJax, so the LaTeX formulas below show as math
---

## Every surface is a field of tiny mirrors

Zoom in far enough on almost any material and it stops being smooth. The
microfacet model makes that its starting point: a surface is made of countless
tiny, perfectly flat mirrors, each facing a slightly different way. How rough
a surface looks depends only on how much those directions vary.

On polished metal nearly all facets face the same way, so light from one
direction leaves in one direction: a small, sharp highlight. On rough plastic
the facets point all over the place, so the same light spreads into a wide,
dim highlight.

## Only some facets reach your eye

A mirror sends light towards you only if it faces exactly halfway between the
light and your eye. That direction is the *halfway vector*,
$$\mathbf{h} = (\mathbf{l} + \mathbf{v}) / \lVert \mathbf{l} + \mathbf{v} \rVert$$,
where $$\mathbf{l}$$ points to the light and $$\mathbf{v}$$ to the viewer. In
the picture above, only the facet with the dark arrow faces along it.

So the brightness of a reflection comes down to three questions, one for each
term in the specular part of the model:

$$
f_s = \frac{D \, G \, F}{4 \, (\mathbf{n} \cdot \mathbf{l}) \, (\mathbf{n} \cdot \mathbf{v})}
$$

- **D, the distribution:** how many facets face along $$\mathbf{h}$$? Smooth
  surfaces have a tall, narrow peak; rough ones a low, wide one.
- **G, the geometry term:** how many of those facets are hidden behind their
  neighbours, from the light or from the eye? This matters most at grazing
  angles.
- **F, the Fresnel term:** how much light does a facet reflect at this angle,
  instead of letting it in? Every surface reflects more as you look across it.

The $$4 \, (\mathbf{n} \cdot \mathbf{l}) \, (\mathbf{n} \cdot \mathbf{v})$$
below the line converts from the facets' point of view back to the surface's.

## Try it

The sphere below evaluates this model for every pixel. Lower the roughness to
see D's peak sharpen, or pick a single term to see what it adds.

{% include brdf-demo.html %}

My path tracer, [Prism]({% link _projects/prism.md %}), uses this model for
all its materials. Its page has the full formula for each term.
