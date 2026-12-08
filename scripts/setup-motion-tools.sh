#!/bin/sh
# PDF "Claude'ni motion dizaynerga aylantiradigan 7 ta GitHub repo" - hammasini o'rnatadi.
# Har yangi sessiyada bir marta: sh scripts/setup-motion-tools.sh
set -e
ROOT=$(cd "$(dirname "$0")/.." && pwd)
clone() { [ -d "$HOME/$2/.git" ] && git -C "$HOME/$2" pull -q --ff-only || git clone -q --depth 1 "https://github.com/$1.git" "$HOME/$2"; }

echo "1/7 Lemo Opuscar (kutubxona + core paketlar)"
sh "$ROOT/.claude/skills/lemo-opuscar/scripts/setup.sh" >/dev/null
sh "$ROOT/.claude/skills/lemo-opuscar/scripts/setup.sh" deps | tail -2

echo "2/7 Video ShotCraft -> ~/video-shotcraft"
clone Vincentwei1021/video-shotcraft video-shotcraft

echo "3/7 Blender MCP (uvx mcp-for-blender, .mcp.json da ro'yxatda)"
uv tool install -q mcp-for-blender 2>/dev/null || true

echo "4/7 Manim (uv tool, Python 3.12)"
command -v pkg-config >/dev/null && pkg-config --exists pangocairo || { apt-get update -q && apt-get install -y -q libpango1.0-dev; } >/dev/null 2>&1 || true
uv tool install -q --python 3.12 manim 2>/dev/null || true

echo "5/7 pixelfx -> ~/pixelfx"
clone patch-gg/pixelfx pixelfx

echo "6/7 librosa"
pip3 install -q librosa 2>&1 | grep -v WARNING || true

echo "7/7 React Three Rapier (football-short)"
(cd "$ROOT/football-short" && npm install --no-audit --no-fund --loglevel=error)

python3 -c "import librosa; print('  librosa', librosa.__version__)"
"$HOME/.local/bin/manim" --version | head -1
echo "Tayyor."
