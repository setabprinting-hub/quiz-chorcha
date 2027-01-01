"""Build the working source outside the publication tree. Print the preview directory."""
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

root = Path(__file__).resolve().parents[1]
preview = Path(tempfile.mkdtemp(prefix="palla-preview-"))
for name in ("src", "assets", "data", "scripts"):
    shutil.copytree(root / name, preview / name)
for name in ("index.html", "manifest.webmanifest", "favicon.svg", "icon-192.png",
             "icon-512.png", "icon-maskable-512.png", "sw.js"):
    shutil.copy2(root / name, preview / name)
subprocess.run([sys.executable, "scripts/build-app.py"], cwd=preview, check=True, stdout=sys.stderr)
print(preview)
