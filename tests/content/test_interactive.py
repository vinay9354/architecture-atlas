"""Run the Node test files for the interactive visualizations (docs/assets/interactive/).

Each visualization keeps its model (the calculations) in pure functions that the same script
exports under Node, so the numbers a reader sees are tested without a browser. The tests use only
Node's built-in test runner; they are skipped when Node is not installed.
"""
from __future__ import annotations

import re
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
TEST_DIR = ROOT / "tests" / "interactive"
PAGES = ROOT / "docs" / "interactive"
SCRIPTS = ROOT / "docs" / "assets" / "interactive"
SCRIPT_TAG = re.compile(r'<script src="\.\./\.\./assets/interactive/([a-z0-9-]+)\.js" defer></script>')
# Interactive scripts must not reach the network, run generated code, store data, or inject markup.
FORBIDDEN = (
    "fetch(", "XMLHttpRequest", "WebSocket", "eval(", "new Function", "innerHTML", "outerHTML",
    "insertAdjacentHTML", "document.write", "localStorage", "sessionStorage", "document.cookie",
    "http://", "https://", "import(",
)
SVG_NS = "http://www.w3.org/2000/svg"


def viz_pages() -> list[Path]:
    return sorted(p for p in PAGES.glob("*.md") if p.name != "index.md")


class InteractiveModelTests(unittest.TestCase):
    def test_node_model_tests_pass(self) -> None:
        node = shutil.which("node")
        if node is None:
            self.skipTest("node is not installed")
        files = sorted(str(p) for p in TEST_DIR.glob("*.test.js"))
        if not files:
            self.skipTest("no interactive model tests yet")
        result = subprocess.run(
            [node, "--test", *files], cwd=ROOT, capture_output=True, text=True, timeout=300
        )
        self.assertEqual(result.returncode, 0, result.stdout[-4000:] + result.stderr[-2000:])


    def test_every_page_has_fallback_script_and_tests(self) -> None:
        for page in viz_pages():
            text = page.read_text(encoding="utf-8")
            with self.subTest(page=page.name):
                self.assertIn('class="atlas-viz__fallback"', text, "static fallback missing")
                self.assertIn("## Worked example", text, "static worked example missing")
                slugs = SCRIPT_TAG.findall(text)
                self.assertTrue(slugs, "no deferred script tag for a visualization")
                for slug in slugs:
                    self.assertIn(f'data-viz="{slug}"', text)
                    self.assertTrue((SCRIPTS / f"{slug}.js").is_file(), f"{slug}.js missing")
                    self.assertTrue((TEST_DIR / f"{slug}.test.js").is_file(), f"{slug} has no tests")

    def test_scripts_stay_local_and_inert(self) -> None:
        for script in sorted(SCRIPTS.glob("*.js")):
            # The SVG namespace URI is an identifier for createElementNS, not a network address.
            text = script.read_text(encoding="utf-8").replace(SVG_NS, "")
            for token in FORBIDDEN:
                with self.subTest(script=script.name, token=token):
                    self.assertNotIn(token, text)


if __name__ == "__main__":
    unittest.main()
