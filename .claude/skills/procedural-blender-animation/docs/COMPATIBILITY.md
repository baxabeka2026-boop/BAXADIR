# Using the skills outside Hermes Agent

The skills were written for [Hermes Agent](https://hermes-agent.nousresearch.com/) and name its tools (`terminal`, `skill_view`, `vision_analyze`…). The method does not depend on them. Any agent that can **run shell commands, read and write files, and look at images** can follow it. Map the tool names as below.

## Tool mapping

| Hermes tool (as named in the skills) | What it does | Claude Code | Generic agent (Codex CLI, OpenCode, Cursor, custom) |
|---|---|---|---|
| `terminal` | Run a shell command (Blender, FFmpeg, Python scripts) | `Bash` | the shell or exec tool |
| `read_file` | Read a text file | `Read` | the file-read tool, or `cat` |
| `search_files` | Find files or search their content | `Grep` (content), `Glob` (file names) | `rg` / `find` in the shell |
| `patch` / `write_file` | Edit or create a file | `Edit` / `Write` | the edit tool |
| `vision_analyze` | Look at a rendered image or contact sheet | `Read` on the PNG/JPG path (Claude sees images natively) | attach or open the image in a vision-capable model |
| `skill_view(name=X)` | Load skill X | the `Skill` tool, or `Read ~/.claude/skills/X/SKILL.md` | open `skills/X/SKILL.md` |
| `skill_view(name=X, file_path=P)` | Load a reference, template or script of skill X | `Read ~/.claude/skills/X/P` | open `skills/X/P` |
| `<skill_dir>`, `<pilot_skill_dir>` | Installed folder of a skill | `~/.claude/skills/<name>` (personal) or `.claude/skills/<name>` (project) | wherever you copied `skills/<name>` |
| `<active_profile_skills_dir>` | Folder holding all installed skills | `~/.claude/skills` or `.claude/skills` | your skills folder |
| Sub-agents / delegation | Run the Poses, Hands, Animator, Critic and Finisher roles in parallel or in sequence | `Task` (sub-agents); reusable roles as `.claude/agents/<role>.md` | run several agent sessions, or play the roles one after another |
| Sub-agent model setting | Force a model for delegated agents | `model:` field in the `.claude/agents/<role>.md` frontmatter | your tool's model option |
| Clarify (ask the user) | Ask the director a decision | just ask in chat | just ask |

## Practical notes

- **Video review.** No agent "watches" a video. Every skill relies on extracted frames, so extract them with FFmpeg (`ffmpeg -i film.mp4 -vf fps=8 frames/f_%04d.png`), assemble labelled contact sheets and look at those. Back the eye with numeric probes (rotation per frame, contact distances).
- **Long renders.** Hermes runs long renders as background processes. In Claude Code, launch them in the background too (`Bash` with `run_in_background`, or `nohup … &`) and poll a log file. Do not block a single command for 15 minutes.
- **Paths in commands.** The skills write commands with placeholders such as `python3 "<skill_dir>/scripts/audit_contacts.py"`. Replace each placeholder with your real install path.
- **Frontmatter.** The `metadata.hermes` block in each `SKILL.md` is ignored by other agents. Claude Code only needs `name` and `description`, and both are present.
- **Delegation contract.** `procedural-blender-animation/references/agent-contract.md` describes roles, ownership and handoffs, independently of the tool used to spawn the agents. With Claude Code, give each sub-agent its brief file and the skill to read; the pilot (main session) integrates the results.
