#!/usr/bin/env bash
# Generate a reference pack for a 3D subject from an approved hero image.
# Usage: GEN_CMD=<wrapper> ID="<identity paragraph>" bash gen_reference_pack.sh OUT_DIR [KIND] [HERO]
#   OUT_DIR  output folder for the generated sheets (or environment variable O)
#   KIND     character (default) | mechanism | place | material | transforming
#   HERO     approved hero image, default OUT_DIR/01_hero.png (generate and approve it first,
#            for example with blockout renders as reference)
# Works with any image model that accepts a reference image. Environment:
#   GEN_CMD  executable called as:  $GEN_CMD --out <file.png> --size <WxH> --ref <ref.png> --prompt "<text>"
#            (e.g. a small script around an image-editing endpoint, or your agent's image tool)
#   ID       identity paragraph repeated in every prompt: 4-6 strong identifiers
#            (colors in hex, silhouette, distinctive parts, materials)
# Replace the <...> parts of the prompts below with the project's content. Exit 1 if any sheet failed.
set -u
GEN_CMD="${GEN_CMD:?set GEN_CMD to an image-generation wrapper (see header)}"
O="${1:-${O:-}}"; KIND="${2:-character}"
[ -n "$O" ] || { echo "usage: GEN_CMD=<wrapper> bash $0 OUT_DIR [KIND] [HERO]" >&2; exit 2; }
REF="${3:-$O/01_hero.png}"
[ -f "$REF" ] || { echo "hero image not found: $REF (generate and approve it first)" >&2; exit 2; }
mkdir -p "$O"
ID="${ID:-Same exact subject as the reference image (<4-6 strong identifiers: colors in hex, silhouette, distinctive parts, materials>).}"
ID="$ID Keep identical proportions, colors and design. No text labels, no logo."
FAILED="$O/.failed"; rm -f "$FAILED"
gen () { if "$GEN_CMD" --out "$O/$1" --size "$2" --ref "$REF" --prompt "$ID $3" > "$O/$1.log" 2>&1 && [ -s "$O/$1" ]; then echo "$1 ok"
         else echo "$1 FAILED (see $O/$1.log)"; echo "$1" >> "$FAILED"; fi; }

case "$KIND" in
character)
  gen 02_turnaround_front_side_back.png 1536x1024 "Orthographic turnaround for 3D modeling: FRONT, LEFT SIDE, BACK on one shared ground line, identical scale, no perspective. A-pose: arms ~45 deg, palms toward thighs, thumbs forward. White background, flat light, faint horizontal guide lines at top of head, chin, shoulders, elbows, hips, wrists, knees, ground." &
  gen 03_turnaround_34.png 1536x1024 "Orthographic turnaround: 3/4 FRONT and 3/4 BACK, same A-pose and scale, white background, flat light." &
  gen 04_head.png 1536x1024 "Head model sheet: front, side profile, 3/4 front, top view, same scale, neutral expression, white background." &
  wait
  gen 05_hands.png 1024x1024 "RIGHT hand model sheet: palm side, back side, thumb-side profile, relaxed half-closed, fist. 4 fingers + thumb. White background." &
  gen 06_skeleton_rig.png 1536x1024 "Technical rigging blueprint: FRONT and SIDE views in A-pose, body semi-transparent, animation skeleton overlaid (pelvis, spine, neck, head, clavicles, shoulders, elbows, wrists, fingers, hips, knees, ankles, toes), joints as circles, bones as thin lines, white background." &
  gen 07_action_side.png 1536x1024 "Animation key pose sheet, four poses in a row seen from the SIDE on one ground line: <list the key poses of the action>. Plain light grey background." &
  ;;
mechanism)
  gen 02_orthographic.png 1536x1024 "Orthographic sheet for 3D modeling: FRONT, SIDE and TOP views, identical scale, aligned, no perspective, white background, flat light." &
  gen 03_exploded.png 1536x1024 "Exploded view along the assembly axis, every part separated and visible, white background, flat light." &
  gen 04_links_detail.png 1536x1024 "Close-up sheet of the joints and links between parts, one panel per link, white background." &
  wait
  gen 05_states.png 1536x1024 "Two states side by side at the same scale and angle: CLOSED and OPEN. White background, flat light." &
  ;;
place)
  gen 02_wide.png 1536x1024 "Wide establishing view of the place, soft neutral daylight." &
  gen 03_top_plan.png 1536x1024 "Top plan of the same place, orthographic, seen from directly above." &
  gen 04_foreground.png 1536x1024 "Foreground of the same place at eye height, construction details readable." &
  wait
  gen 05_ground_materials.png 1536x1024 "Close-up sheet of the ground and wall materials of the same place, flat diffuse light, no cast shadows." &
  gen 06_film_light.png 1536x1024 "Same place and same framing as the wide view under the light of the film: <describe the light>." &
  ;;
material)
  gen 02_closeup.png 1024x1024 "Macro close-up of the material surface, flat diffuse light, no specular highlights." &
  gen 03_section.png 1024x1024 "Clean cut section showing the internal structure of the same material, flat diffuse light." &
  gen 04_states.png 1536x1024 "Two states of the same material side by side, same scale: INITIAL and TRANSFORMED (<describe the transformation>)." &
  ;;
transforming)
  gen 02_initial_profile.png 1536x1024 "Initial state in strict orthographic side profile, neutral background, flat light." &
  gen 03_transformation_front.png 1536x1024 "Macro of the transformation front: before, during and after visible in one continuous image. <describe the transformation>." &
  gen 04_final_state.png 1536x1024 "Final state in the pose and camera angle of the longest-held shot: <describe the framing>." &
  ;;
*) echo "unknown KIND: $KIND (character | mechanism | place | material | transforming)" >&2; exit 2 ;;
esac
wait
[ ! -s "$FAILED" ] || { echo "FAILED: $(tr '\n' ' ' < "$FAILED")"; exit 1; }
echo ALL_DONE
# Then: assemble the sheets of "$O" into one contact sheet and check every sheet by eye (see references/reference-sheets.md).
