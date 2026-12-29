---
# PLACEHOLDER ARTICLE: replace with one of your own. Every field is explained
# in _templates/article.md.
title: Linear algebra for games
description: Vectors, the dot and cross product, and matrices as moves of space. The maths behind almost every line of game and graphics code.
tags: [Maths, Vectors, Matrices]
thumbnail: /assets/articles/linear-algebra/thumbnail.svg
thumbnail_alt: A grid stretched and sheared by a matrix, with the matrix's two columns drawn as arrows
archived: true
date: 2026-12-20
last_modified_at: 2026-12-29
math: true  # loads MathJax, so the LaTeX formulas below show as math
---

## Vectors

A vector is a direction with a length. In a game it can be a position, a
velocity, a surface normal or the direction to a light. Most of the time it
has three components, $$\mathbf{v} = (x, y, z)$$, and its length is

$$
\lVert \mathbf{v} \rVert = \sqrt{x^2 + y^2 + z^2}
$$

Dividing a vector by its length *normalizes* it: the direction stays, and the
length becomes 1. Directions such as normals are almost always normalized.

## The dot product

The dot product multiplies two vectors component by component and adds up the
results. It also equals the product of their lengths and the cosine of the
angle between them:

$$
\mathbf{a} \cdot \mathbf{b} = a_x b_x + a_y b_y + a_z b_z
  = \lVert \mathbf{a} \rVert \, \lVert \mathbf{b} \rVert \cos\theta
$$

For two normalized vectors that is just the cosine. It is positive when they
point the same way, zero at a right angle and negative when they point apart.
That makes it the answer to questions like "how directly does light hit this
surface?" and "is this enemy in front of me?". Drag the arrows to try it:

{% include dot-product.html %}

## The cross product

The cross product of two vectors gives a third one at right angles to both,
with a length equal to the area of the parallelogram they span:

$$
\mathbf{a} \times \mathbf{b} = (a_y b_z - a_z b_y,\; a_z b_x - a_x b_z,\; a_x b_y - a_y b_x)
$$

Take two edges of a triangle, cross them and normalize the result, and you
have the triangle's normal. The order matters: swapping the edges flips the
normal, which is why the winding order of a triangle decides which side is
the front.

## Matrices move space

A matrix is easiest to read by its columns: each column is where one of the
basis vectors lands. In the picture above, this matrix sends the x axis to the
orange arrow and the y axis to the teal one, and every point of the grid moves
along with them:

$$
M = \begin{bmatrix} 1.6 & 0.6 \\ 0.4 & 1.3 \end{bmatrix}
$$

Multiplying matrices chains these moves together, and the order matters here
too. With column vectors, $$M = T \, R \, S$$ scales first, then rotates, then
translates: read it from right to left.

Translation needs one trick. A 3 × 3 matrix can't move the origin, so games
use 4 × 4 matrices and give each vector a fourth component, $$w$$. It is 1 for
positions, which translation moves, and 0 for directions, which it leaves
alone.

## Resources

- de Vries, J. (n.d.). *Transformations*. LearnOpenGL. <https://learnopengl.com/Getting-started/Transformations>
- Lengyel, E. (2016). *Foundations of game engine development: Vol. 1. Mathematics*. Terathon Software LLC. <https://foundationsofgameenginedev.com/>
- Sanderson, G. [3Blue1Brown]. (2016, August 7). *Linear transformations and matrices \| Chapter 3, Essence of linear algebra* [Video]. YouTube. <https://www.youtube.com/watch?v=kYB8IZa5AuE>
- Ström, J., Åström, K., & Akenine-Möller, T. (2015). *Immersive linear algebra*. Immersive Math. <https://immersivemath.com/ila/index.html>
{: .resources}
