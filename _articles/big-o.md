---
title: Big-O notation
description: Time complexity of algorithms and data structures.
tags: [Computer]
date: 2026-12-26
last_modified_at: 2026-12-29
---

<!-- TEST: the graph of the seven types of Big-O, and one below the heading of each of the four explained types. Drawn by assets/articles/big-o/page.js. -->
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

## O(n): Linear time complexity
{: .linear}

<div class="graph small-graph"><canvas id="linear-graph" role="img" aria-label="Graph: O(n) is a straight line, from 1 step for an input of 1 to 10 steps for an input of 10."></canvas></div>

Linear search
I want to start of with linear time complexity. Linear functions can often be avoided by caching certain variables to make the function constant time instead. 
An example of a linear function is a search function. Imagine a linked list and I want to find a certain node in the list by its index.
Then I will have to loop over (at most) the entire list to finally arrive at my node.

```
function find(list, index)
    node = list.head
    repeat index - 1 times
        node = node.next
    return node 
```

## O(1): Constant time complexity
{: .constant}

<div class="graph small-graph"><canvas id="constant-graph" role="img" aria-label="Graph: O(1) stays flat at one step, whatever the size of the input."></canvas></div>

Now imagine I will find this node, just to insert another new node. Then I would have to perform this look up after which I will insert the node.
This can be avoided by caching the node instead. If you already know the node, then this insert function will only be O(1).

```
function insert(node)
    newNode = new Node()
    newNode.next = node.next
    node.next = newNode
    return newNode
```

## O(n²): Quadratic time complexity
{: .quadratic}

<div class="graph small-graph"><canvas id="quadratic-graph" role="img" aria-label="Graph: O(n²) curves upwards, from 1 step for an input of 1 to 100 steps for an input of 10."></canvas></div>

```
function sort(list)
    n = length of list
    repeat n - 1 times
        for i = 0 to n - 2
            if list[i] > list[i + 1]
                swap list[i] and list[i + 1]
```

## O(log n): Logarithmic time complexity
{: .logarithmic}

<div class="graph small-graph"><canvas id="logarithmic-graph" role="img" aria-label="Graph: O(log n) rises ever more slowly, to about 3 steps for an input of 10."></canvas></div>

```
function search(list, target)
    low = 0
    high = length of list - 1
    while low <= high
        middle = (low + high) / 2, rounded down
        if list[middle] == target
            return middle
        if list[middle] < target
            low = middle + 1
        else
            high = middle - 1
    return not found
```

## Big-O in practice

| Type			| Notation                       | Examples				 |
|---------------|--------------------------------|-----------------------|
| Constant		| **O(1)**{: .constant}          | Binary Search		 |
| Logarithmic   | **O(log n)**{: .logarithmic}   | Linear Search		 |
| Linear		| **O(n)**{: .linear}            | Heap Sort, Merge Sort |
| Superlinear   | **O(n log n)**{: .superlinear} | Bubble Sort			 |
| Quadratic     | **O(n²)**{: .quadratic}        | Tower of Hanoi		 |
| Exponential   | **O(2ⁿ)**{: .exponential}      |						 |
| Factorial     | **O(n!)**{: .factorial}        | Traveling Salesman	 |

## Resources

- "Big O Notation." *GeeksforGeeks*, 28 Mar. 2026, <https://www.geeksforgeeks.org/dsa/analysis-algorithms-big-o-analysis/>.
- Rose, Sam. "Big O." *samwho.dev*, 25 Oct. 2026, <https://samwho.dev/big-o/>.
{: .resources}
