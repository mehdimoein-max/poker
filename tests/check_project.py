"""Static quality checks; no Firebase access and no third-party dependencies."""

from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
import json
import re
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.scripts = []
        self.links = []
        self.script = None
        self.module = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if attrs.get("id"):
            self.ids.append(attrs["id"])
        if tag == "a" and attrs.get("href"):
            self.links.append(attrs["href"])
        if tag == "script" and not attrs.get("src"):
            self.script = []
            self.module = attrs.get("type") == "module"

    def handle_data(self, data):
        if self.script is not None:
            self.script.append(data)

    def handle_endtag(self, tag):
        if tag == "script" and self.script is not None:
            self.scripts.append(("".join(self.script), self.module))
            self.script = None


def check_js(source, module=False):
    with tempfile.NamedTemporaryFile(suffix=".mjs" if module else ".cjs", mode="w", encoding="utf-8") as f:
        f.write(source)
        f.flush()
        subprocess.run(["node", "--check", f.name], check=True)


def main():
    for filename, alternate in [("index.html", "online-v2.html"), ("online-v2.html", "index.html")]:
        source = (ROOT / filename).read_text(encoding="utf-8")
        page = Page()
        page.feed(source)
        duplicates = [i for i, c in Counter(page.ids).items() if c > 1]
        assert not duplicates, (filename, duplicates)
        assert alternate in page.links, (filename, "missing cross-link")
        assert 'lang="fa"' in source and 'dir="rtl"' in source
        assert page.scripts, (filename, "no inline scripts")
        for js, module in page.scripts:
            references = set(re.findall(r"(?:getElementById|\$)\(['\"]([^'\"]+)['\"]\)", js))
            missing = references - set(page.ids)
            assert not missing, (filename, sorted(missing))
            check_js(js, module)
        print(f"PASS {filename}: {len(page.ids)} unique IDs, script syntax, ID references, alternative entry link")
    for filename in ("firebase-config.js", "code.js", "i18n.js", "offline-i18n.js", "online-i18n.js"):
        check_js((ROOT / filename).read_text(encoding="utf-8"), module=filename.startswith("firebase"))
        print(f"PASS {filename}: JavaScript syntax")
    rules = json.loads((ROOT / "database.rules.json").read_text(encoding="utf-8"))["rules"]
    assert rules[".read"] is False and rules[".write"] is False
    for namespace in ("activeRoomsV5", "votingRecordsV5", "teamComparisonsV5"):
        assert namespace in rules
    print("PASS database.rules.json: valid JSON, root deny defaults, current namespaces present")
    print("Static checks passed. Firebase rule semantics and deployed settings are not covered.")


if __name__ == "__main__":
    main()
