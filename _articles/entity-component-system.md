---
# PLACEHOLDER ARTICLE: replace with one of your own. Every field is explained
# in _templates/article.md.
title: Entity component system
description: Building game objects from plain data instead of class hierarchies, and why that makes code both easier to change and faster to run.
tags: [Engine architecture, C++, Data-oriented design]
thumbnail: /assets/articles/entity-component-system/thumbnail.svg
thumbnail_alt: A table of six entities and four component types, where a system picks the entities with both a position and a velocity, next to each component type packed in its own array
archived: true
date: 2026-12-20
last_modified_at: 2026-12-29
---

## The trouble with hierarchies

A classic way to build game objects is inheritance: `GameObject`, then
`Character`, then `Enemy`, then `FlyingEnemy`. It works until an object needs
a mix the hierarchy didn't plan for, such as a flying enemy you can also pick
up. Then code gets copied, or pushed up into base classes that every object
pays for.

## Entities, components and systems

An entity component system (ECS) splits a game object into three parts:

- **Entities** are just IDs. An entity has no data or behaviour of its own.
- **Components** are plain data attached to an entity: a position, a
  velocity, a mesh, health. They have no behaviour either.
- **Systems** hold all the behaviour. Each one runs over every entity that has
  a certain set of components.

What an object can do comes from the components it has. To make something fly,
give it the components the flying system looks for. In the picture above, the
movement system only touches entities 0, 2 and 5: the ones with both a
position and a velocity.

```cpp
struct Position { float x, y, z; };
struct Velocity { float x, y, z; };

// Moves every entity that has both a Position and a Velocity. Registry stands
// in for whatever stores the components, such as EnTT's registry.
void MovementSystem(Registry& registry, float dt)
{
    for (Entity entity : registry.view<Position, Velocity>())
    {
        Position& p = registry.get<Position>(entity);
        const Velocity& v = registry.get<Velocity>(entity);
        p.x += v.x * dt;
        p.y += v.y * dt;
        p.z += v.z * dt;
    }
}
```

## Why it's fast

An ECS usually stores all components of one type together, in one array, as on
the right of the picture. A system that walks through positions and velocities
then reads memory in order, which is what CPU caches are best at. Systems that
touch different components can also run on different threads.

There are two common ways to store those arrays. *Archetype* ECSs, like Flecs
and Unity's DOTS, group entities that have the same set of components.
*Sparse set* ECSs, like EnTT, keep one array per component type, which makes
adding and removing components cheap.

## The trade-offs

Behaviour spread over many systems can be harder to follow than one class, and
relations between entities, like parents and children, need extra design. For
a small game, a few plain classes may be all you need.

My engine, [Driftwood]({% link _projects/driftwood-engine.md %}), is built
around an ECS.

## Resources

- Caini, M. (2019, March 7). ECS back and forth: Part 2 – Where are my entities? *skypjack on software*. <https://skypjack.github.io/2019-03-07-ecs-baf-part-2/>
- Mertens, S. (n.d.). *Entity component system FAQ*. GitHub. Retrieved December 25, 2026, from <https://github.com/SanderMertens/ecs-faq>
- Nystrom, R. (2014a). Component. In *Game programming patterns*. Genever Benning. <https://gameprogrammingpatterns.com/component.html>
- Nystrom, R. (2014b). Data locality. In *Game programming patterns*. Genever Benning. <https://gameprogrammingpatterns.com/data-locality.html>
- Unity Technologies. (n.d.). *Archetypes concepts* (Entities 1.0.16). <https://docs.unity3d.com/Packages/com.unity.entities@1.0/manual/concepts-archetypes.html>
{: .resources}
