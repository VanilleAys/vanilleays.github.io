---
# PLACEHOLDER PROJECT: replace with one of your own.
title: Prism
description: A real-time path tracer on the GPU, with a BVH for fast ray queries and temporal denoising for clean images.
image: /assets/images/projects/prism.svg
image_alt: A sphere and a box inside a room with one red and one green wall
background: /assets/images/projects/prism-bg.svg  # image behind the whole page (16:9)
order: 3
featured: true
type: School project
year: 2025
role: Solo developer
team: Solo
duration: 10 weeks
tools: [C++, DirectX 12, HLSL, PIX]
links:
  - label: Source code
    url: "#"
math: true  # loads MathJax, so the LaTeX formulas below show as math
---

## Overview

Prism renders physically based images in real time by tracing light paths on
the GPU. The goal was a stable 60 frames per second at 1080p on a mid-range
graphics card, with images clean enough to move the camera around freely.

## Highlights

- **BVH on the GPU:** built on the CPU with the surface area heuristic, then
  flattened into a compact layout the shaders traverse without recursion.
- **Importance sampling:** materials and lights are sampled where they matter
  most, so each frame needs far fewer rays for the same quality.
- **Temporal denoising:** reuses samples from earlier frames, rejecting them
  where the scene has changed, to remove noise without blurring detail.

## Before and after denoising

{% include image-compare.html
   before="/assets/images/projects/prism-noisy.svg"
   after="/assets/images/projects/prism.svg"
   before_label="1 sample per pixel"
   after_label="Denoised"
   alt="The test scene, raw and noisy on one side and denoised on the other"
   caption="Drag the line to compare a raw frame with the denoised result." %}

## Interactive example: the dot product

A path tracer uses the dot product everywhere. How much light a surface gets
depends on the angle between its normal and the direction to the light, and
the dot product measures exactly that. Drag the arrows to see how it changes:
it is positive when they point the same way, zero at a right angle and
negative when they point apart. The orange band is b's shadow along a.

{% include dot-product.html %}

## Cook-Torrance shading

Prism's materials use the Cook-Torrance microfacet model. It treats a surface
as countless tiny mirrors, called microfacets. Each point reflects a diffuse
part and a specular part:

$$
f_r = (1 - F)(1 - m)\,\frac{c}{\pi}
  + \frac{D \, G \, F}{4 \, (\mathbf{n} \cdot \mathbf{l}) \, (\mathbf{n} \cdot \mathbf{v})}
$$

Here $$\mathbf{n}$$ is the surface normal, $$\mathbf{l}$$ points to the light,
$$\mathbf{v}$$ points to the viewer and
$$\mathbf{h} = (\mathbf{l} + \mathbf{v}) / \lVert \mathbf{l} + \mathbf{v} \rVert$$
is the halfway vector between them. The material has a base colour $$c$$, a
metallic value $$m$$ and a roughness $$r$$. The specular part is made of
three terms.

**D, the normal distribution** (GGX, also called Trowbridge-Reitz): how many
microfacets face along $$\mathbf{h}$$, the one direction that reflects the
light toward the viewer.

$$
D = \frac{\alpha^2}{\pi \left( (\mathbf{n} \cdot \mathbf{h})^2 (\alpha^2 - 1) + 1 \right)^2},
\qquad \alpha = r^2
$$

**G, the geometry term** (Smith's method with Schlick-GGX): how many of those
microfacets are hidden by their neighbours, either from the light or from the
viewer.

$$
\begin{gathered}
G = G_1(\mathbf{l}) \, G_1(\mathbf{v}) \\
G_1(\mathbf{x}) = \frac{\mathbf{n} \cdot \mathbf{x}}{(\mathbf{n} \cdot \mathbf{x})(1 - k) + k} \\
k = \frac{(r + 1)^2}{8}
\end{gathered}
$$

**F, the Fresnel term** (Schlick's approximation): how much light reflects
instead of entering the surface. $$F_0$$ is the reflectance when you look
straight at the surface: about 4% for most non-metals, and the base colour
for metals.

$$
\begin{gathered}
F = F_0 + (1 - F_0)(1 - \mathbf{v} \cdot \mathbf{h})^5 \\
F_0 = (1 - m) \cdot 0.04 + m \, c
\end{gathered}
$$

The light that reaches the viewer is the BRDF times the incoming light
$$L_i$$, weighted by the angle at which it hits the surface:

$$
L_o = f_r \, L_i \, (\mathbf{n} \cdot \mathbf{l})
$$

The sphere below evaluates these formulas for every pixel, in a WebGL 2
shader on your GPU. Change the roughness and metallic sliders, or pick
one term to see it on its own.

{% include brdf-demo.html %}

## Embedded example: a Shadertoy shader

A shader published on [Shadertoy](https://www.shadertoy.com) can go on the
page with an embedded frame. This one is a small path tracer; it starts
paused, so press play to watch the image clean up as samples add up.

{% include shadertoy.html
   id="tsBBWW"
   title="A small path tracer rendering a Cornell box, on Shadertoy"
   caption='Path tracer by demofox, from the <a href="https://blog.demofox.org/2020/05/25/casual-shadertoy-path-tracing-1-basic-camera-diffuse-emissive/">Casual Shadertoy Path Tracing</a> tutorial.' %}

## Code samples

Short pieces of code from around the project, one in each language.

### HLSL: averaging samples over frames

{% highlight hlsl %}
RWTexture2D<float4> gAccumulation : register(u0);
Texture2D<float4>   gNewSample    : register(t0);

cbuffer FrameConstants : register(b0)
{
    uint gFrameCount; // frames accumulated since the camera last moved
};

[numthreads(8, 8, 1)]
void AccumulateCS(uint3 id : SV_DispatchThreadID)
{
    float4 history = gAccumulation[id.xy];
    float4 current = gNewSample[id.xy];

    // Running average: each new frame counts for 1 / (n + 1) of the result.
    gAccumulation[id.xy] = lerp(history, current, 1.0 / (gFrameCount + 1));
}
 {% endhighlight %}

### GLSL: the GGX distribution

```glsl
#version 300 es
precision highp float;

uniform float uRoughness;
in vec3 vNormal;
in vec3 vHalfway;
out vec4 outColor;

const float PI = 3.14159265;

// How many microfacets face along the halfway vector.
float distributionGGX(float NdotH, float alpha)
{
    float a2 = alpha * alpha;
    float d  = NdotH * NdotH * (a2 - 1.0) + 1.0;
    return a2 / (PI * d * d);
}

void main()
{
    float NdotH = max(dot(normalize(vNormal), normalize(vHalfway)), 0.0);
    float D = distributionGGX(NdotH, uRoughness * uRoughness);
    outColor = vec4(vec3(D / (1.0 + D)), 1.0);
}
```

### Slang: one shading function for every material

{% comment %}
  Jekyll's highlighter (Rouge) has no Slang support yet. Slang's syntax is
  based on HLSL, so this block uses hlsl to get colours.
{% endcomment %}

```hlsl
static const float PI = 3.14159265;

// Every material type implements the same interface...
interface IMaterial
{
    float3 evaluate(float3 n, float3 l, float3 v);
}

struct Lambert : IMaterial
{
    float3 albedo;

    float3 evaluate(float3 n, float3 l, float3 v)
    {
        return albedo / PI;
    }
}

// ...so one generic function shades them all, specialised at compile time.
float3 shade<M : IMaterial>(M material, float3 n, float3 l, float3 v,
                            float3 radiance)
{
    return material.evaluate(n, l, v) * radiance * max(dot(n, l), 0.0);
}
```

### C++: walking the BVH without recursion

```cpp
// One node of the flattened BVH. Children are stored next to each other,
// so a node only needs the index of the first one.
struct alignas(16) BvhNode
{
    float3   boundsMin;
    uint32_t leftFirst; // inner node: left child; leaf: first triangle
    float3   boundsMax;
    uint32_t count;     // triangles in a leaf, 0 for an inner node
};

// Finds the closest hit. A small stack replaces recursion, the same way the
// GPU version works.
std::optional<Hit> Bvh::intersect(const Ray& ray) const
{
    std::optional<Hit> closest;
    uint32_t stack[64];
    uint32_t stackSize = 0;
    stack[stackSize++] = 0; // the root

    while (stackSize > 0)
    {
        const BvhNode& node = m_nodes[stack[--stackSize]];
        const float tMax = closest ? closest->t : ray.tMax;
        if (!intersectAabb(ray, node.boundsMin, node.boundsMax, tMax))
            continue;

        if (node.count > 0) // leaf: test its triangles
        {
            for (uint32_t i = 0; i < node.count; ++i)
            {
                const Triangle& tri = m_triangles[node.leftFirst + i];
                auto hit = intersectTriangle(ray, tri);
                if (hit && (!closest || hit->t < closest->t))
                    closest = hit;
            }
        }
        else // inner node: visit both children
        {
            stack[stackSize++] = node.leftFirst;
            stack[stackSize++] = node.leftFirst + 1;
        }
    }
    return closest;
}
```

### C: a small random number generator

```c
#include <stdint.h>

/* PCG32 (Melissa O'Neill, pcg-random.org): small, fast and random enough
   for Monte Carlo sampling. */
typedef struct
{
    uint64_t state;
    uint64_t inc; /* must be odd */
} pcg32;

uint32_t pcg32_next(pcg32* rng)
{
    uint64_t old = rng->state;
    rng->state = old * 6364136223846793005ULL + rng->inc;
    uint32_t xorshifted = (uint32_t)(((old >> 18u) ^ old) >> 27u);
    uint32_t rot = (uint32_t)(old >> 59u);
    return (xorshifted >> rot) | (xorshifted << ((-rot) & 31));
}

/* A float in [0, 1): 24 random bits fill a float's mantissa exactly. */
float pcg32_float(pcg32* rng)
{
    return (float)(pcg32_next(rng) >> 8) * (1.0f / 16777216.0f);
}
```

## Code block syntax

The ways kramdown can write code, each with a small made-up snippet. Open
`_projects/prism.md` to see the Markdown behind each one.

### Backtick fence

The usual way, the same as on GitHub: open with <code>&#96;&#96;&#96;hlsl</code>
and close with three backticks.

```hlsl
float3 ToneMapReinhard(float3 color)
{
    return color / (1.0 + color);
}
```

### Tilde fence

kramdown's own form: open with `~~~ glsl` and close with `~~~`. The result
looks the same.

~~~ glsl
vec3 toDisplayGamma(vec3 linearColor)
{
    return pow(linearColor, vec3(1.0 / 2.2));
}
~~~

### Language in an attribute list

A fence without a language, followed by `{: .language-cpp}` on the next line.

```
float luminance(const float3& c)
{
    return 0.2126f * c.x + 0.7152f * c.y + 0.0722f * c.z;
}
```
{: .language-cpp}

### No language

A fence without a language stays plain, which suits logs and program output.
An unknown language name, such as `slang`, looks the same.

```
frame 120   8.4 ms   BVH 3.1   shading 4.2   denoise 1.1
frame 121   8.6 ms   BVH 3.2   shading 4.3   denoise 1.1
```

### Indented by four spaces

kramdown's oldest form: every line starts with four spaces, after a blank
line. It can't name a language, so it stays plain too.

    cmake --build build --config Release
    build/Release/prism.exe --scene scenes/cornell.json

### Longer fence

To show code that contains a fence itself, such as the Markdown for a code
block, open and close with four backticks instead of three.

````markdown
```hlsl
float3 n = normalize(input.normal);
```
````

### Id and class on a block

`{: #cosine-sampling .full-height}` after the closing fence gives the block an
id and a class. The id is a target for links, like [this one](#cosine-sampling).
The class `full-height` turns off the 8-line limit, so all 12 lines show.

```hlsl
// Cosine-weighted direction around +Z: more samples near the normal,
// where they contribute the most light.
float3 SampleCosineHemisphere(float2 u)
{
    float r   = sqrt(u.x);
    float phi = 2.0 * PI * u.y;

    float x = r * cos(phi);
    float y = r * sin(phi);
    float z = sqrt(max(0.0, 1.0 - u.x));

    return float3(x, y, z);
}
```
{: #cosine-sampling .full-height}

### Inline code

Single backticks make inline code: the compute shader's entry point is
`AccumulateCS`. Add `{:.language-hlsl}` straight after the closing backtick to
colour it like a block: `float3 n = normalize(input.normal);`{:.language-hlsl}.

Site-wide options in `_config.yml`, such as line numbers on every block, aren't
shown here, because they would change every code block on the site.

## Results

The final build renders the test scene at 1080p and 72 frames per second on
an RTX 3060. Profiling in PIX showed most of the remaining time goes to
incoherent memory access during traversal, which is where I'd look next.
