"""Validate the installed 3D skill suite, local links, orphan documents and Python syntax.

This is a documentation/integration check, not an animation-quality test.
Every file under a skill's references/, templates/ or scripts/ must be named
without ambiguity in the suite's Markdown (`<skill>/<path>`, `<path>` inside its
own skill, a resolving Markdown link, or a bare name unique in its scope);
otherwise it is reported as an orphan. A generic name such as workbench.md
cited by another skill does not count. Only Python stdlib is required.
Names given with --forbid may appear in no text and no file name, the first author's name may appear only in
the author field, and the pilot SKILL.md has a word limit.
SKILL.md YAML is checked by required fields and simple scalar patterns;
creation-time skill validation handles YAML parsing.
"""
from __future__ import annotations

import argparse
import ast
import json
from pathlib import Path
import re
import sys


NAMES = (
    'procedural-blender-animation', 'three-d-staging', 'three-d-mise-en-scene', 'three-d-modeling',
    'three-d-rigging', 'three-d-body-animation', 'three-d-hands-contacts',
    'three-d-lookdev', 'three-d-finishing', 'three-d-quality-review',
)
PERSONAL_PATH = re.compile(r'[A-Za-z]:[/\\]Users[/\\]|/home/[a-z]', re.IGNORECASE)
# Names of past projects, characters, brands and clients: supplied with --forbid, never stored here.
# No personal name outside the author field.
PILOT = 'procedural-blender-animation'
PILOT_MAX_WORDS = 2600
LOCAL_LINK = re.compile(r'`((?:references|templates|scripts|assets)/[^`\s]+\.(?:md|py|json|yaml|sh))[`\s]')
CROSS_LINK = re.compile(r'`((three-d-[a-z-]+|procedural-blender-animation)/(?:references|templates|scripts|assets)/[^`\s]+\.(?:md|py|json|yaml|sh))[`\s]')
SUPPORT_DIRS = ('references', 'templates', 'scripts', 'assets')


def personal_name(front):
    """Pattern finding the first author's name on any line but the author field; None without an author."""
    m = re.search(r'^author:\s*["\']?([^,"\'\n]+)', front, re.M)
    first = m.group(1).strip() if m else ''
    return re.compile(r'^(?!author:).*\b' + re.escape(first) + r'\b', re.M) if first else None


def forbidden_names(names):
    """Case-insensitive pattern matching any of the given project names; None without names."""
    names = [n.strip() for n in names if n.strip()]
    return re.compile(r'(?<![A-Za-z])(?:' + '|'.join(map(re.escape, names)) + r')(?![A-Za-z])', re.IGNORECASE) if names else None


def inspect_skill(name, folder, folders, forbidden=None):
    problems = []
    file = folder / 'SKILL.md'
    text = file.read_text(encoding='utf-8-sig')
    if not text.startswith('---\n'):
        problems.append('missing frontmatter start')
        front = ''
    else:
        pieces = text.split('---', 2)
        front = pieces[1] if len(pieces) == 3 else ''
        if len(pieces) != 3:
            problems.append('missing frontmatter end')
    actual_name = re.search(r'^name:\s*(.*?)\s*$', front, re.M)
    if not actual_name or actual_name.group(1).strip('"\'') != name:
        problems.append('frontmatter name mismatch')
    desc = re.search(r'^description:\s*(.*?)\s*$', front, re.M)
    description = desc.group(1).strip('"\'') if desc else ''
    if not description or len(description) > 60 or not description.endswith('.'):
        problems.append('description must be nonempty, <=60 chars and end with period')
    for key in ('version', 'author', 'license', 'platforms', 'metadata'):
        if not re.search(r'^' + key + r':', front, re.M):
            problems.append('missing frontmatter field ' + key)
    for pattern in (r'\bhermes:', r'\btags:', r'\brelated_skills:'):
        if not re.search(pattern, front):
            problems.append('missing metadata ' + pattern)
    for heading in ('When to Use', 'Procedure', 'Pitfalls', 'Verification'):
        aliases = {'Procedure': ('Procedure', 'Proc\u00e9dure'), 'Pitfalls': ('Pitfalls', 'Pi\u00e8ges'), 'Verification': ('Verification', 'V\u00e9rification')}
        allowed = aliases.get(heading, (heading,))
        if not any(re.search(r'^##\s+' + re.escape(h) + r'\b', text, re.M | re.I) for h in allowed):
            problems.append('missing operational section ' + heading)
    paths = sorted(p for p in folder.rglob('*') if p.is_file() and '__pycache__' not in p.parts
                   and p.suffix in ('.md', '.py', '.json', '.yaml'))
    link_count = 0
    personal = personal_name(front)
    for p in paths:
        content = p.read_text(encoding='utf-8-sig')
        rel = str(p.relative_to(folder)).replace('\\', '/')
        hit = forbidden.search(content) if forbidden else None
        if hit:
            problems.append(f'{rel}: project name {hit.group(0)!r}')
        # The validator holds the path pattern itself as a rule, not as an example.
        if p.name != 'validate_suite.py':
            hit = PERSONAL_PATH.search(content)
            if hit:
                problems.append(f'{rel}: personal path {hit.group(0)!r}')
            if personal and personal.search(content):
                problems.append(f'{rel}: personal name outside the author field')
        if forbidden and forbidden.search(p.stem):
            problems.append(f'{rel}: file named after a project or subject; name it after a property or a method')
        if p.suffix == '.py':
            try:
                ast.parse(content, filename=str(p))
            except SyntaxError as exc:
                problems.append(f'{rel}: Python syntax error {exc}')
        if p.suffix == '.md':
            for match in LOCAL_LINK.finditer(content):
                target = match.group(1)
                candidate = folder / target
                # Explicit common-contract reference can be cross-skill.
                if target == 'references/agent-contract.md' and name != 'procedural-blender-animation':
                    candidate = folders['procedural-blender-animation'] / target
                link_count += 1
                if not candidate.is_file():
                    problems.append(f'{rel}: unresolved local link {target}')
            for target in re.findall(r'\[[^\]]*\]\(([^)]+)\)', content):
                if '://' in target or target.startswith('#'):
                    continue
                path_only = target.split('#', 1)[0]
                if not path_only:
                    continue
                link_count += 1
                if not (p.parent / path_only).is_file():
                    problems.append(f'{rel}: unresolved Markdown link {target}')
            for match in CROSS_LINK.finditer(content):
                target, other = match.groups()
                suffix = target[len(other) + 1:]
                link_count += 1
                if other not in folders or not (folders[other] / suffix).is_file():
                    problems.append(f'{rel}: unresolved cross-skill link {target}')
    if name == PILOT and len(text.split()) > PILOT_MAX_WORDS:
        problems.append(f'SKILL.md has {len(text.split())} words, limit {PILOT_MAX_WORDS}: move detail to references/')
    if name != PILOT:
        for required in ('references/workbench.md', 'templates/handoff.md'):
            if not (folder / required).is_file():
                problems.append('missing required specialist document ' + required)
    return {'name': name, 'directory': str(folder.resolve()), 'files_checked': len(paths),
            'links_checked': link_count, 'description_characters': len(description), 'problems': problems}


def _is_referenced(path, skill, folders, corpus):
    """True when some other Markdown file names this exact file without ambiguity.

    Accepted forms: `<skill>/<rel>` anywhere in the suite; `<rel>` (e.g.
    `references/workbench.md`) inside the same skill, unless qualified by another
    skill name; a Markdown link that resolves to the file; the bare file name inside
    the same skill when that name is unique in the skill, or anywhere when it is
    unique in the whole suite. A generic name used by another skill never counts.
    """
    folder = folders[skill]
    rel = path.relative_to(folder).as_posix()
    target = path.resolve()
    qualified = re.compile(r'(?<![\w-])' + re.escape(f'{skill}/{rel}') + r'(?!\w)')
    local = re.compile(r'(?<![\w.-])' + re.escape(rel) + r'(?!\w)')
    bare = re.compile(r'(?<![\w./-])' + re.escape(path.name) + r'(?!\w)')
    same_name = [p for name, f in folders.items() for p in f.rglob(path.name)
                 if p.is_file() and '__pycache__' not in p.parts]
    unique_in_skill = sum(1 for p in same_name if folder in p.parents) == 1
    unique_in_suite = len(same_name) == 1
    for md, text in corpus.items():
        if md == path:
            continue
        in_skill = folder in md.parents
        if qualified.search(text):
            return True
        if in_skill:
            for m in local.finditer(text):
                owner = re.search(r'([\w-]+)/$', text[:m.start()])
                if not owner or owner.group(1) not in folders or owner.group(1) == skill:
                    return True
        for link in re.findall(r'\[[^\]]*\]\(([^)#\s]+)', text):
            if '://' not in link and (md.parent / link).resolve() == target:
                return True
        if bare.search(text) and ((in_skill and unique_in_skill) or unique_in_suite):
            return True
    return False


def validate(root, forbidden=None):
    folders = {}
    discovery_problems = []
    for name in NAMES:
        found = [p.parent for p in root.rglob('SKILL.md') if p.parent.name == name]
        if len(found) != 1:
            discovery_problems.append({'name': name, 'matches': [str(p) for p in found]})
        else:
            folders[name] = found[0]
    if discovery_problems:
        return {'status': 'FAIL', 'discovery_problems': discovery_problems, 'skills_checked': 0}
    results = [inspect_skill(name, folders[name], folders, forbidden) for name in NAMES]
    corpus = {}
    for name in NAMES:
        for md in folders[name].rglob('*.md'):
            corpus[md] = md.read_text(encoding='utf-8-sig')
    for result, name in zip(results, NAMES):
        folder = folders[name]
        for p in sorted(folder.rglob('*')):
            if not p.is_file() or '__pycache__' in p.parts:
                continue
            rel = p.relative_to(folder)
            if not rel.parts or rel.parts[0] not in SUPPORT_DIRS:
                continue
            if not _is_referenced(p, name, folders, corpus):
                result['problems'].append(f'orphan document {rel.as_posix()}: not named in any skill Markdown')
    errors = sum(len(x['problems']) for x in results)
    return {'status': 'PASS' if not errors else 'FAIL', 'skills_checked': len(results),
            'files_checked': sum(x['files_checked'] for x in results),
            'links_checked': sum(x['links_checked'] for x in results),
            'problems_count': errors, 'skills': results,
            'scope': 'documents, required fields, literal local links, orphan documents, ownership documents and Python syntax; not animation quality'}


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--skills-root', type=Path, required=True)
    parser.add_argument('--report', type=Path)
    parser.add_argument('--forbid', default='', help='comma-separated names of past projects, brands or characters that must not appear')
    args = parser.parse_args(argv)
    try:
        if not args.skills_root.is_dir():
            raise ValueError('skills-root must be an existing directory')
        if args.report and args.report.exists():
            raise FileExistsError('report already exists; choose a new path')
        result = validate(args.skills_root, forbidden_names(args.forbid.split(',')))
        payload = json.dumps(result, indent=2, ensure_ascii=False)
        if args.report:
            args.report.parent.mkdir(parents=True, exist_ok=True)
            with args.report.open('x', encoding='utf-8') as stream:
                stream.write(payload + '\n')
        print(payload)
        return 0 if result['status'] == 'PASS' else 1
    except (OSError, ValueError) as exc:
        print(json.dumps({'status': 'ERROR', 'error': str(exc)}, ensure_ascii=False), file=sys.stderr)
        return 2


if __name__ == '__main__':
    raise SystemExit(main())
