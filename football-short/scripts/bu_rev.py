"""python3 scripts/bu_rev.py [share]: frames at that share of every cut of out/bahn/cuts.json (or only the cuts named after it)"""
import json, sys
j = json.load(open("out/bahn/cuts.json")); c = j["cuts"] + [{"id": "END", "from": j["total"]}]; k = float(sys.argv[1]) if len(sys.argv) > 1 else .72; only = set(sys.argv[2:])
print(" ".join(str(round((a["from"] + (b["from"] - a["from"]) * k) * 30)) for a, b in zip(c, c[1:]) if not only or a["id"] in only))
