"""Build the standalone LVZ Media project template with Python 3."""

import hashlib
import json
import re
import tempfile
import unicodedata
from pathlib import Path


ROOT = Path(__file__).resolve().parent
OUTPUT = "LVZ Media - Project template.html"
PRESETS = {"base", "live", "interview", "film", "design", "social", "blank"}
FIELDS = {
    "tasks": {"title", "group", "detail", "priority"},
    "checks": {"title", "group", "detail", "next"},
    "deliverables": {"title", "group", "detail", "next"},
    "roles": {"title", "detail"},
    "outline": {"title", "intention", "watch"},
}
# Only generic instructional prose belongs in the preset and handbook data.
PRIVATE = re.compile(
    r"[@/\\<>]|(?:data|blob|file|mailto|tel|javascript)\s*:|"
    r"[\w-]+\.[a-z][\w-]*\b|\b(?:\d{1,3}\.){3}\d{1,3}\b|"
    r"(?:\d[ \t.()\-+]*){7,}|\b[A-Za-z0-9_-]{32,}\b|"
    r"\b(?:password|api[_ -]?key|token|secret|owner|contact|email|phone)\s*[:=]",
    re.I,
)
# Source code may check URI schemes but must not embed actual remote resources,
# base64 assets, machine paths or a pre-filled working document.
EMBEDDED = re.compile(
    r"(?:https?|ftp)://[a-z0-9\[]|file:/+|data:[\w.+-]+/[\w.+-]+[;,]|"
    r"(?<!\w)[a-z]:[\\/]|(?<![\w/])(?:~?/[\w .-]+/){1,}[\w .-]+/|"
    r"[\w.+-]+@[\w.-]+\.[a-z]{2,}|-----BEGIN [A-Z ]*PRIVATE KEY-----",
    re.I,
)


def require(condition, message):
    if not condition:
        raise ValueError(message)


def read(src, name):
    path = src / name
    require(not src.is_symlink() and not path.parent.is_symlink()
            and not path.is_symlink() and path.is_file(), f"Invalid or missing input {name}")
    return path.read_text(encoding="utf-8")


def unique_object(pairs):
    obj = dict(pairs)
    require(len(pairs) == len(obj), "Duplicate data key")
    return obj


def prose(value):
    require(isinstance(value, str) and value.strip() and len(value) <= 2000,
            "Expected a short paragraph of plain text")
    text = unicodedata.normalize("NFKC", value)
    require(not PRIVATE.search(text)
            and not any(unicodedata.category(c) in ("Cc", "Cf", "Cs") for c in text),
            "Remove links, contact details, paths or embedded content from the starter text")


def fields(obj, keys):
    require(isinstance(obj, dict) and set(obj) == keys, "Unexpected starter fields")


def check_content(starters, handbook):
    fields(starters, PRESETS)
    for preset, plan in starters.items():
        fields(plan, {"title", "detail"} | set(FIELDS))
        prose(plan["title"])
        prose(plan["detail"])
        for group, keys in FIELDS.items():
            rows = plan[group]
            require(isinstance(rows, list) and len(rows) <= 100, "Invalid starter collection")
            require(preset != "blank" or not rows, "Keep the blank starter empty")
            for row in rows:
                fields(row, keys)
                for value in row.values():
                    prose(value)
                if group == "tasks":
                    require(row["priority"] in ("High", "Normal"), "Invalid task priority")
    require(isinstance(handbook, list) and 1 <= len(handbook) <= 100, "Invalid handbook")
    for entry in handbook:
        fields(entry, {"title", "group", "detail", "steps", "proof"})
        steps = entry["steps"]
        require(isinstance(steps, list) and 1 <= len(steps) <= 30, "Invalid handbook steps")
        for key in ("title", "group", "detail", "proof"):
            prose(entry[key])
        for step in steps:
            prose(step)


def render(src):
    starters = json.loads(read(src, "post/starters.json"), object_pairs_hook=unique_object)
    handbook = json.loads(read(src, "sources/handbook.json"), object_pairs_hook=unique_object)
    check_content(starters, handbook)
    data = json.dumps({"starters": starters, "handbook": handbook},
                      ensure_ascii=False, separators=(",", ":"))
    data = data.replace("<", r"\u003c").replace("\u2028", r"\u2028").replace("\u2029", r"\u2029")

    # Ignore every other directory. Within js, accept only numbered application modules.
    modules = src / "js"
    require(modules.is_dir() and not modules.is_symlink(), "Missing application modules")
    names = sorted(path.name for path in modules.glob("*.js"))
    require(names and all(re.fullmatch(r"\d{2}-[a-z0-9-]+\.js", s) for s in names),
            "Use numbered module names such as 01-core.js")
    names = ["post/captions.js", "post/print.js"] + ["js/" + s for s in names]
    app = "(()=>{\n'use strict';\n" + "\n".join(read(src, n) for n in names) + "\n})();"
    css = read(src, "style.css") + "\n" + read(src, "post/print.css")
    layout = read(src, "layout.html")
    for key in ("DOCUMENTTITLE", "/*CSS*/", "<!--BUNDLES-->"):
        require(layout.count(key) == 1, f"Expected exactly one {key} placeholder")
    require("</script" not in app.lower() and "</style" not in css.lower()
            and not re.search(r"<\s*script\b", layout, re.I), "Unexpected inline tag")
    require(not any(EMBEDDED.search(part) for part in (layout, css, app)),
            "Remove embedded assets, addresses or external references from template code")
    bundle = (
        '<script id="globals" type="application/json">' + data + '</script>'
        '<script type="application/json" id="project">null</script>'
        '<script id="application">' + app + '</script>'
    )
    html = (layout.replace("/*CSS*/", css).replace("DOCUMENTTITLE", "New project · LVZ Media")
            .replace("<!--BUNDLES-->", bundle))
    return html.encode("utf-8")


def save(path, data):
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as out:
        temp = Path(out.name)
        try:
            out.write(data)
        except OSError:
            out.close()
            temp.unlink(missing_ok=True)
            raise
    try:
        temp.replace(path)
    finally:
        temp.unlink(missing_ok=True)


def build(root=ROOT):
    body = render(root / "src")
    dest = root / "dist"
    require(not dest.is_symlink(), "Output directory must not be a symbolic link")
    dest.mkdir(exist_ok=True)
    path = dest / OUTPUT
    receipt = f"{hashlib.sha256(body).hexdigest()}  {OUTPUT}\n"
    save(path, body)
    save(dest / (OUTPUT + ".sha256"), receipt.encode("ascii"))
    return receipt


if __name__ == "__main__":
    try:
        print(build(), end="")
    except (OSError, ValueError) as error:
        raise SystemExit(str(error)) from None
