# Maintaining this skill suite

Read this before adding or changing a lesson.

## Checks
- Documentation check via `terminal`: `python3 "<pilot_skill_dir>/scripts/validate_suite.py" --skills-root "<skills_dir>" --report "<new_report.json>"`. Resolve the paths from the current installation. It verifies files, required fields, local links, orphan documents and Python syntax; it does not validate a film.
- In the published repository, also run its test suite and wait for the result BEFORE pushing: it enforces rules the validator does not see (maximum size of a `SKILL.md`, English text without accented letters, rules that must stay written where agents look for them).
- The contract, manifest, vehicle and Blender audit tools state their own scope in their headers. `scripts/blender_recipe_check.py` re-checks the cited Blender recipes on the installed version without rendering; cite only API it names.
- After a push of the published suite, update the changelog and publish a tagged release: a changelog alone does not appear among the releases.

## Adding a craft skill
- Add its name to `NAMES` in `scripts/validate_suite.py`; give it a workbench reference and a handoff template (required for every specialist); add it to the table of `references/agent-contract.md` and to the "Craft skills" list of the pilot's `SKILL.md`.
- Write links to another skill as `<skill>/references/<file>.md`: a bare `references/...` link is resolved in the current skill and fails.
- Name every new reference, template or script in at least one Markdown file of the suite, otherwise nobody finds it and the validator reports an orphan.
- After an overhaul, have a fresh agent plan, read-only, three films unrelated to each other (character, mechanism, landscape) and fix the contradictions and biases it finds.

## Keep the suite agnostic
- Before publishing, run the validator with `--forbid "name1,name2"` (recent projects, brands, characters, private tools), then **reread the added sentences**: a word search does not see a recipe that describes a film without naming it (the exact sequence of its states, a threshold measured on it, a look valid for its subject only). No project name is written in a script of the suite, not even as a forbidden pattern.
- Every lesson must be reusable in any project: no character, brand or project name, no personal path, no value tuned on one film, no detail specific to an operating system or to the agent tool in use.
- A lesson is worded by **property** (translucent, viscous, thin and flexible, polished, articulated, granular), never by subject. Test: does the sentence still help for a character, an engine, a landscape and a piece of clothing? If not, go back to the cause.
- A subject can serve as an example in parentheses, provided at least two from different domains are given.
- No file, title or prerequisite carries the name of a subject. File each lesson in the skill of the craft it concerns (modelling, lookdev, physics, directing, finishing, review); do not create a file per type of subject or per project.
- A number tuned on a project stays in that project; here, give the method to find it, or a starting point announced as such.
- Never present a generative image or video pass over rendered frames as a solution: this is a 3D suite. Image generation keeps its place for references, framing studies and textures.

## Keep the suite light
- The pilot's `SKILL.md` stays around 2,600 words and always under the size limit of the tests: working order, gates and links. All detail goes to `references/`.
- Before adding a rule, look for the one it replaces. A lesson repeated by hand several times becomes a tested script.
- Try every script on a subject unrelated to the project that gave birth to it, failures included. Try each case in a fresh folder: leftovers of an earlier trial give false failures and false successes. For a process stop, count the processes really remaining a few seconds later, launched directly and through a shell: a correct exit code does not prove that the children are dead.
