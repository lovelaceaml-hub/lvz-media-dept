"""Run with python3 -m unittest test_build from the production-guide folder."""

import hashlib
import json
import tempfile
import unittest
from pathlib import Path

import build


class TemplateTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.src = self.root / "src"
        for name in ("post", "js", "sources"):
            (self.src / name).mkdir(parents=True)
        self.put("layout.html", "<title>DOCUMENTTITLE</title><style>/*CSS*/</style><!--BUNDLES-->")
        self.put("style.css", "body{}")
        self.put("post/print.css", "@media print{}")
        self.put("post/captions.js", "const captions={};")
        self.put("post/print.js", "function printMenu(){}")
        self.put("js/02-menu.js", "printMenu();")
        self.put("js/01-core.js", "const active=false;")
        self.plans = {
            k: dict(title="Plan", detail="Short overview.", **{f: [] for f in build.FIELDS})
            for k in build.PRESETS
        }
        self.put("post/starters.json", json.dumps(self.plans))
        self.book = [dict(title="Begin", group="Plan", detail="Review the brief.",
                          steps=["Choose a purpose."], proof="Clear scope.")]
        self.put("sources/handbook.json", json.dumps(self.book))

    def put(self, name, text):
        (self.src / name).write_text(text, encoding="utf-8")

    def test_reproducible_empty_project(self):
        self.put("sources/extra.json", '"DO_NOT_PACK"')
        receipt = build.build(self.root)
        path = self.root / "dist" / build.OUTPUT
        body = path.read_bytes()
        self.assertEqual(receipt, f"{hashlib.sha256(body).hexdigest()}  {build.OUTPUT}\n")
        self.assertEqual(receipt.encode(), path.with_suffix(".html.sha256").read_bytes())
        self.assertEqual(build.build(self.root), receipt)
        self.assertEqual(path.read_bytes(), body)
        text = body.decode()
        self.assertNotIn("DO_NOT_PACK", text)
        self.assertIn('<script type="application/json" id="project">null</script>', text)
        self.assertIn('<script id="globals" type="application/json">{"starters":', text)
        self.assertIn("body{}\n@media print{}", text)
        self.assertIn("const captions={};\nfunction printMenu(){}\nconst active=false;\nprintMenu();", text)

    def test_reject_private_and_unknown_fields(self):
        for value in ("https://example.invalid/a", "data:text/plain,abc", "../private",
                      "one@example.invalid", "555-010-0000", "file:///tmp/example"):
            with self.subTest(value=value):
                self.plans["base"]["title"] = value
                self.put("post/starters.json", json.dumps(self.plans))
                with self.assertRaises(ValueError):
                    build.build(self.root)
        self.plans["base"]["title"] = "Plan"
        self.plans["blank"]["owner"] = "Private"
        self.put("post/starters.json", json.dumps(self.plans))
        with self.assertRaises(ValueError):
            build.build(self.root)
        self.assertFalse((self.root / "dist").exists())

    def test_reject_inline_breakout_and_bad_layout(self):
        self.put("js/03-extra.js", "</script>")
        with self.assertRaises(ValueError):
            build.build(self.root)
        self.put("js/03-extra.js", "void 0;")
        self.put("layout.html", "<!--BUNDLES--><!--BUNDLES-->")
        with self.assertRaises(ValueError):
            build.build(self.root)


if __name__ == "__main__":
    unittest.main()
