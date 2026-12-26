---
title: Big-O notation
description: Time complexity of algorithms and data structures.
tags: [Computer]
thumbnail: "#"
thumbnail_alt: Poop complexity
date: 2026-12-26
last_modified_at: 2026-12-26
---

<!-- TEST: the graph of the seven types of Big-O. Drawn by assets/articles/big-o/page.js. -->
<div class="graph"><canvas id="big-o-graph" role="img" aria-label="Graph: O(n!) grows fastest, then O(2ⁿ), O(n²), O(n log n), O(n) and O(log n), and O(1) stays flat."></canvas></div>
<script src="https://cdn.jsdelivr.net/npm/chart.js@4"></script>

## Introduction
In computer science, the Big-O notation is generally used to describe the relation between the size of the input and the time it takes to operate on it for a given function. 
In this article I am going to explain what Big-O notation is, using four examples.

## Types of Big-O
The four types of Big-O notation that I will be explaining are; **O(1)**{: .constant}, **O(n)**{: .linear}, **O(n²)**{: .quadratic}, and **O(log n)**{: .logarithmic}. 
Outside of these four types there are plenty more that are out of scope of this article; **O(n log n)**{: .superlinear}, **O(n!)**{: .factorial}, **O(2ⁿ)**{: .exponential}.
The 'n' in the Big-O notation represents the size of the input. Let the input for the function be a list, then 'n' becomes the size of the list.

**O(1)**{: .constant}
: Constant time complexity; No matter the size of the input, the operation will always take the same amount of time;

**O(n)**{: .linear}
: Linear time complexity; The time an operation takes scales linearly. A function with twice the input, will take twice the time;

**O(n²)**{: .quadratic}
: Quadratic time complexity; The time an operation takes scales exponentially. Usually you loop iterate over the input n * n times;

**O(log n)**{: .logarithmic}
: Logarithmic time complexity; The time an operation takes scales logarithmically. The bigger the set, the less it takes per element;
{: .term-list}

## O(1): Constant time complexity
{: .constant}

## O(n): Linear time complexity
{: .linear}

## O(n²): Quadratic time complexity
{: .quadratic}

## O(log n): Logarithmic time complexity
{: .logarithmic}

## Big-O in practice
(table with examples of popular algorithms and data structures and their time complexity.)

## Resources

- "Big O Notation." *GeeksforGeeks*, 28 Mar. 2026, <https://www.geeksforgeeks.org/dsa/analysis-algorithms-big-o-analysis/>.
- Rose, Sam. "Big O." *samwho.dev*, 25 Oct. 2026, <https://samwho.dev/big-o/>.
{: .resources}
