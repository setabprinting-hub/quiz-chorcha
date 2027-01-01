"""Compare preserved HTML hooks and data with the last published pre-rebuild revision."""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
import json
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
ref = sys.argv[1] if len(sys.argv) > 1 else "124a9cb"
def old(name):
    return subprocess.check_output(["git", "show", f"{ref}:{name}"], cwd=root).decode()

class Inventory(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.ids = Counter()
        self.actions = Counter()
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            self.ids[attrs["id"]] += 1
        for key in ("data-go", "data-profile-filter", "data-db-range", "data-pref-key"):
            if key in attrs:
                self.actions[(key, attrs[key])] += 1

files = sorted((root / "src/views").glob("*.html"))
assert len(files) == 14
for file in files:
    before = Inventory(old(file.relative_to(root)))
    after = Inventory(file.read_text())
    removed = before.ids - after.ids
    if file.stem == 'dashboard':
        removed.pop('pvGaugeGrad', None)  # Solid, theme-aware score ring.
    assert not removed, (file, removed)
    assert not (before.actions - after.actions), (file, before.actions - after.actions)
    assert not (after.ids - (before.ids | Counter(after.ids.keys()))), file
    print(file.stem, len(after.ids), 'ids', sum(after.actions.values()), 'actions')
name = "src/default-qbank.json"
data = json.loads((root / name).read_text())
previous = json.loads(old(name))
assert data["schemaVersion"] == previous["schemaVersion"]
for key in ("questions","formulas","graphs","flowcharts"):
    ids = {item["id"] for item in data[key]}
    missing = {item["id"] for item in previous[key]} - ids
    assert not missing, (key, len(missing))
    print(key, len(ids))
