#!/usr/bin/env python3
"""Generate or verify the byte-for-byte canonical deployment manifest."""
import argparse, hashlib, json, pathlib
root = pathlib.Path(__file__).resolve().parents[1]
dist = root / "dist"
manifest = dist / "release.json"
parser = argparse.ArgumentParser()
parser.add_argument("--write", action="store_true")
args = parser.parse_args()
data = {"release": "1.8", "files": {
    p.relative_to(dist).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
    for p in sorted(dist.rglob("*")) if p.is_file() and p != manifest and p.name != ".nojekyll"
}}
content = json.dumps(data, indent=2, sort_keys=True) + "\n"
if args.write:
    manifest.write_text(content)
elif manifest.read_text() != content:
    raise SystemExit("Release manifest mismatch; regenerate only after validating the canonical build.")
print(f"Portal Command {data['release']}: {len(data['files'])} runtime files verified")
