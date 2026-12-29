---
# PLACEHOLDER ARTICLE: replace with one of your own. Every field is explained
# in _templates/article.md.
title: Normal mapping
description: How a flat triangle can look bumpy. Store a surface direction for every pixel in a texture, and light with those instead.
tags: [Rendering, Shaders, Textures]
thumbnail: /assets/articles/normal-mapping/thumbnail.svg
thumbnail_alt: A flat surface with straight normals and even shading, next to the same surface with normals tilted by a normal map and uneven shading
archived: true
date: 2026-12-20
last_modified_at: 2026-12-29
---

## Lighting only sees the normal

Lighting a surface mostly comes down to one question: which way does it face?
That direction is the *normal*. Shaders compare it with the direction to the
light, using the [dot product]({% link _articles/linear-algebra.md %}), to
decide how bright a pixel is.

A low-poly mesh only has a normal at each vertex, so the lighting between them
stays smooth, however much detail the model is meant to have. A normal map
stores a normal for every texel instead. The geometry stays flat, but the
lighting reacts to bumps, scratches and seams as if they were there. In the
picture above, both surfaces are the same flat line; only their normals differ.

## What's in a normal map

Each texel holds a direction. Its x, y and z run from -1 to 1, so they are
stored as colours with `n * 0.5 + 0.5`. A normal pointing straight out of the
surface, (0, 0, 1), becomes (0.5, 0.5, 1.0): the light blue that makes normal
maps look the way they do.

Those normals are in *tangent space*: relative to the surface itself, with z
pointing out of it. That is what lets one normal map work on any part of a
mesh, even while the mesh moves or bends.

## In the shader

To light with a tangent-space normal, turn it into a world-space normal with
the surface's tangent (T), bitangent (B) and normal (N). Together they form a
3 × 3 matrix, often called the TBN matrix:

```glsl
// Reads the normal map and returns a world-space normal.
vec3 perturbNormal(vec3 N, vec3 T, vec3 B, vec2 uv)
{
    vec3 n = texture(uNormalMap, uv).xyz * 2.0 - 1.0; // back to [-1, 1]
    mat3 TBN = mat3(normalize(T), normalize(B), normalize(N));
    return normalize(TBN * n);
}
```

## Common mistakes

- **Loading the map as sRGB.** A normal map holds directions, not colours, so
  it must be read as linear data. Otherwise every normal bends a little.
- **The wrong green channel.** In OpenGL-style maps y points up, in
  DirectX-style maps it points down. If bumps look like dents, flip green.
- **Forgetting to normalize.** Interpolated and filtered vectors come out
  shorter than 1, so normalize after every step that can change their length.
- **Expecting new silhouettes.** Normal mapping changes the lighting, not the
  shape, so edges stay flat. Parallax mapping or displacement can help there.

## Resources

- Blinn, J. F. (1978). Simulation of wrinkled surfaces. *ACM SIGGRAPH Computer Graphics*, *12*(3), 286–292. <https://doi.org/10.1145/965139.507101>
- Cohen, J., Olano, M., & Manocha, D. (1998). Appearance-preserving simplification. In *Proceedings of the 25th Annual Conference on Computer Graphics and Interactive Techniques* (pp. 115–122). Association for Computing Machinery. <https://doi.org/10.1145/280814.280832>
- de Vries, J. (n.d.). *Normal mapping*. LearnOpenGL. <https://learnopengl.com/Advanced-Lighting/Normal-Mapping>
- Khronos 3D Formats Working Group. (2021). *glTF 2.0 specification* (Version 2.0.1). The Khronos Group. <https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html>
- Normal map technical details. (2023, December 4). In *Polycount wiki*. <https://wiki.polycount.com/wiki/Normal_Map_Technical_Details>
{: .resources}
