---
name: r3f-rapier-physics
description: Real physics (falling, collisions, bouncing, ragdoll-ish tumbles, stacks toppling) in three.js scenes with React Three Rapier (github.com/pmndrs/react-three-rapier), installed in football-short. Use when a shot needs objects to fall, collide, jump or scatter believably, in the deni-2d-3d / history-reels-3d Remotion scenes or any R3F scene.
---

# React Three Rapier in Remotion

Installed: `football-short` -> `@react-three/rapier` (works with `@react-three/fiber` 9 + `@remotion/three`).

Remotion renders frames out of order and in parallel, so physics must be **deterministic and frame-driven**, never real-time:

```tsx
import {Physics, RigidBody, CuboidCollider} from '@react-three/rapier';
import {useCurrentFrame, useVideoConfig} from 'remotion';

// 1) paused + manual stepping: advance the world to the current frame each render
<Physics paused timeStep={1 / fps} gravity={[0, -9.81, 0]}> ... </Physics>
```

Recommended pattern (robust for parallel rendering): **bake, then play back.**
1. Write a small bake script/component that steps the Rapier world (`@dimforge/rapier3d-compat`, already a dependency) from frame 0 to N with fixed `dt = 1/fps`, recording each body's position + quaternion per frame into `src/<scene>/physics-<name>.json`.
2. In the scene, read the frame's transform from that JSON with `useCurrentFrame()` - no live simulation at render time.
3. Same seed and same initial conditions -> identical result on every render and in Studio scrubbing.

- Colliders: `RigidBody colliders="cuboid" | "ball" | "hull"`, ground as `type="fixed"`.
- `restitution` (bounce), `friction`, `linearDamping`; impulses via `rigidBody.applyImpulse`.
- Docs: https://github.com/pmndrs/react-three-rapier
