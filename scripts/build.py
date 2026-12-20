#!/usr/bin/env python3
"""Package a clean, reproducible Alfred workflow and SHA-256 checksum."""
import argparse
import hashlib
import plistlib
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FILES = ("info.plist", "workflow.js", "icon.png", "README.md", "LICENSE")
ASSET = "Linear-Ticket-Opener.alfredworkflow"


def build(output_dir: Path, expected_version: str = "") -> Path:
    info = plistlib.loads((ROOT / "info.plist").read_bytes())
    if expected_version and info["version"] != expected_version.removeprefix("v"):
        raise SystemExit("Tag and workflow version do not match")
    if any(info.get("variables", {}).values()):
        raise SystemExit("Refusing to package nonempty workflow variables")
    output_dir.mkdir(parents=True, exist_ok=True)
    asset = output_dir / ASSET
    with zipfile.ZipFile(asset, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for name in FILES:
            entry = zipfile.ZipInfo(name, date_time=(2020, 1, 1, 0, 0, 0))
            entry.compress_type = zipfile.ZIP_DEFLATED
            entry.external_attr = 0o644 << 16
            archive.writestr(entry, (ROOT / name).read_bytes())
    with zipfile.ZipFile(asset) as archive:
        if archive.testzip() is not None or set(archive.namelist()) != set(FILES):
            raise SystemExit("Workflow archive failed validation")
    digest = hashlib.sha256(asset.read_bytes()).hexdigest()
    (output_dir / (ASSET + ".sha256")).write_text(f"{digest}  {ASSET}\n")
    print(f"Built {asset} (v{info['version']})")
    return asset


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path, default=ROOT / "dist")
    parser.add_argument("--expected-version", default="")
    args = parser.parse_args()
    build(args.output_dir, args.expected_version)
