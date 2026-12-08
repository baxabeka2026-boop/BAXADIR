---
name: blender-mcp
description: Drive a live Blender instance through Blender MCP (github.com/ahujasid/blender-mcp) - create/modify 3D scenes, materials, lights, camera animation, Poly Haven assets - by tool calls. Use when the user wants Claude to control Blender directly. For headless code-only Blender renders use deni-3d-blender instead.
---

# Blender MCP

The MCP server is registered in the repo's `.mcp.json` as `blender` (`uvx mcp-for-blender`, telemetry disabled).
Its tools (`mcp__blender__*`) only work while a Blender with the add-on is running and listening on localhost:9876:

1. Blender 3.0+ on the same machine as the Claude session (the user's own computer; this cloud container has only the `bpy` module, no Blender UI).
2. Install the add-on: download `addon.py` from the repo -> Blender **Edit > Preferences > Add-ons > Install** -> enable "Interface: MCP for Blender".
3. In the 3D View sidebar (N) -> **BlenderMCP** tab -> **Start MCP Server**.
4. Then use the tools: `get_scene_info`, `get_object_info`, `execute_blender_code`, `get_viewport_screenshot`, Poly Haven / Sketchfab / Hyper3D tools.

If the tools fail with a connection error, Blender is not running or the server button is off: tell the user, do not retry blindly.
