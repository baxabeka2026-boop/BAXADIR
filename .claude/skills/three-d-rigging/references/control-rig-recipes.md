# Control rig: reusable recipes

Load this to build, adapt or save an animation rig: imported skinned skeleton, rigid-parts model, kneeless
character. The scripts in `scripts/` cover the common cases; the sections below say what to do when a case falls
outside their scope.

## 0. Verifiable construction rules (`scripts/rig_lint.py`)
`blender -b rig.blend --python-exit-code 2 --python rig_lint.py -- --armature NAME [--report report.json]` prints PASS/FAIL per rule and exits 1 on any FAIL. Hygiene is not capability: a poor rig can pass everything, so judge the capability matrix as well. The rules expect the prefixes of §1 (`--prefixes` changes the accepted list); on an imported skeleton whose deform bones keep their original names, R1 to R3 fail by design: read them as information.
- R1 one role per bone, by prefix `CTRL_` / `MCH_` / `DEF_` / `UI_` / `OUT_` / `ORG_`; R2 only `DEF_` bones deform; R3 vertex groups name `DEF_` bones only (a control that deforms ties the skin to the interface).
- R4 left/right symmetry of rest heads and tails; R5 no unused driver variable, no constant driver expression.
- R6 no orphan mechanism: a bone is useful if a constraint, driver, B-bone handle or object reads it, or if it has a useful child.
- R7 controls visible and drawn, mechanisms hidden; R8 each control locks the channels that have no documented meaning.
- R9 IK chains pre-bent, with a pole; R10 what touches the ground is not under a scaling mechanism, or the foot changes size during a squash.
- Joint pivot = geometric centre of the ball part (fitted sphere), so that rotation opens no gap.
- Behavior tests to add: rest unchanged; linear stretch beyond reach (constant length ratio between segments); pole sweep without a step far above the average step; crouch (knee on the pole side, foot on the ground); contacts during a squash.

## 1. Choose the architecture
| Situation | Architecture | Why |
|---|---|---|
| Skinned skeleton (FBX/GLB/.blend, weights present) | `CTRL_` control bones + `MCH_` mechanisms added to the same armature; the deform bones keep their rest pose and weights and follow through constraints | The bind and existing animations stay valid; the rig can be removed without touching the skin |
| Rigid parts parented to empties / objects | Armature alongside; each empty is unparented then follows its bone through `CHILD_OF` with `inverse_matrix = (arm.matrix_world @ bone.matrix_local)⁻¹` | Rest pose unchanged (zero deviation); everything attached to the empties (lights, screens, effects) keeps working |
| Rigid parts without empties | Parent each part to its bone (`parent_type='BONE'`) with the parent inverse taken at rest | Equivalent, without the empty layer |
| Segment without a joint (leg/arm with no knee/elbow, tube) | `STRETCH_TO` bone from the lower attachment toward the upper one, `volume='VOLUME_XZX'` | The segment squashes/stretches while keeping its volume; minimal solution only, since it allows neither knee, curve nor arc |
| Stylized tube limb ("rubber hose") | **One continuous mesh** skinned to a deform chain of two B-bones with enough segments; IK + pole; stretch shared equally beyond reach; a curvature control in the middle of each segment (offset perpendicular to it drives the B-bone curve handles); ease driven for the hose effect | Stacked rigid parts bend only at pivots and open seams; the continuous tube bends, arcs and stretches without one. If the model comes in parts, **rebuild the model**: a rig does not create a deformation the topology lacks |

Prefixes: `CTRL_` (animator), `MCH_` (hidden mechanism), `*_out` (bridge to the deform rest geometry).
Sort into bone collections `Controls`, `FK_arms`, `IK_arms`, `Body_FK`, `Mechanism` (hidden), `Deform` (hidden).

## 2. Skinned humanoid: `scripts/humanoid_control_rig.py`
`blender -b --python humanoid_control_rig.py -- in.blend out.blend [--map auto|ue|mixamo|map.json] [--armature NAME]`
- The role → bone map is detected (Unreal mannequin and Mixamo naming conventions) or given as JSON; it is stored on
  the armature (`control_rig_map`, `control_rig_forward`, `control_rig_ground`) for the test, retarget and gait scripts.
- Automatic measurements: facing direction (ankle → toe), ground (min of the skinned vertices), heel (rearmost vertex
  weighted to the foot), hinge axes (knee, elbow).
- Content: `CTRL_root`, `CTRL_torso` (pelvis AND first spine bone as children → the hips pivot alone), IK legs with
  `CTRL_foot` (`roll` property: < 0 heel pivot, > 0 heel lifted on the ball, toes flat via `CTRL_toe`), knee pole
  following the foot, FK + IK arms with a `CTRL_root['arm_ik_l/r']` switch and snapping operators (`rig_tools.py` text block).
- Then verify: `scripts/qualify_control_rig.py -- out.blend` (34 tests; tolerances proportional to the character size).

## 3. Rules that make IK reliable
- **Exact hinge**: give the limb's FK and IK chains a roll that puts the local X axis on the measured bend axis
  (`edit_bone.align_roll(hinge × direction)`), lock the IK on X (`lock_ik_y/z`) and the FK forearm on X.
  `*_out` children (deform rest geometry) pass the result on: the deform bones receive exactly
  their pose, whatever the original roll. Without this, FK → IK snapping is exact in position but off by several degrees.
- **Straight chain at rest (T-pose, hanging arm)**: dead point of the solver, which stays stretched toward the target and
  ignores the pole. Remedy that leaves the rest pose alone: give the middle IK bone a permanent pose rotation of a few degrees
  toward the pole (the solver's start state), and never reset the `MCH_` bones or bones carrying an IK constraint
  when clearing a pose. For an empties model, the bones can also be pre-bent by a few mm: the `CHILD_OF` absorbs the difference.
- **Choose `pole_angle` on a bent pose** (target moved toward the chain root, away from the pole), maximising
  the "middle joint ↔ pole" alignment. At rest, a straight chain gives the same result for every angle.
- **Extension**: a 2-bone IK pops near full extension (≥ ~97 %). Measure it separately and keep the animation
  below it (lower the pelvis, shorten the step) instead of looking for a pole error.
- **Foot**: heel and ball pivots on the ground, driven by a driver on `roll`; the driver sign is set by the pivot's
  local X axis compared with the "toe down" axis = `up × forward`. Test both signs by measurement, not by eye.
- **Poles**: knee pole in front of the knee, child of the foot; elbow pole behind the elbow, child of the chest. A
  fixed pole above or outside produces "T-pose" limbs.

## 4. Blender pitfalls met in scripts
- `animation_data_clear()` also removes the drivers (foot roll, IK/FK switch): disable an animation with `animation_data.action = None`.
- After writing from Python a property that drives a driver: `obj.update_tag()` then `view_layer.update()` before measuring.
- `rotation_difference().angle` can exceed 180°: compare with `min(a, 2π − a)`.
- A `use_module` text block (tools, panel) only runs on file open with "Auto Run Python Scripts"; otherwise Text Editor ▸ Run Script. Tell the user.
- A `hide_viewport` object is not evaluated: unhide it before reading its pose in a script.
- A path containing `[` `]` silently breaks `glob`: use `os.listdir` or `glob.escape`.

## 5. Qualify, then save for reuse
1. Tests (qualification script or equivalent): identical rest, IK reaches its targets, knee on the right side,
   continuity below 97 %, roll pivots, feet planted when the body moves, IK/FK snapping both ways on bent / twisted /
   raised / near-straight poses, animated switch continuous at subframes, elbow following its pole on 4 sides. For an
   empties model: rest deviation of the empties, leg aiming at its hip, volume preserved.
2. Replay an already approved animation through the new controls and compare bone positions frame by frame
   (expected deviation ≈ 0 on the body and legs; every deviation must be explained).
3. Asset: a dedicated `.blend` holding only the character and the rig (no set, camera or animation), neutral pose,
   drivers kept, images packed (`image.pack()`), a fixed state for elements animated elsewhere (screen,
   face), `asset_mark()` on the armature and on the character collection, `orphans_purge`. Reopen the file, check
   that no file is missing, pose it, then render a check image.
4. Deliver alongside: the build script (reproducible), the tests, and a notice (controls, properties, limits,
   regeneration command) in the project folder.
