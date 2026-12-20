"""Repair standalone Electronics Lab headers without running lesson scripts."""
import argparse
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
LAB = ROOT / "electronics-lab"
TEMPLATES = ROOT / "tools/lab_nav"
HOME = "https://electro-industrial-works.github.io/EIW-Automation-Releases/"
MARKER = re.compile(r"""<([a-z]+)\b[^>]*\bid\s*=\s*["']eiw-return["'][^>]*>""", re.I)


def template(name):
    return (TEMPLATES / (name + ".txt")).read_text(encoding="utf-8").strip()


def repair(source):
    markers = list(MARKER.finditer(source))
    if len(markers) > 1:
        raise ValueError("duplicate Home controls")
    dynamic = bool(re.search(r"document\.body\.innerHTML\s*=\s*" + chr(96) + r"\s*<header", source))
    if dynamic:
        kind = "dynamic"
    elif re.search(r'<header>\s*<div class="top(?: eiw-line)?">\s*<div class="brand"', source):
        kind = "top"
    else:
        kind = "compact"

    if markers:
        m = markers[0]
        control = source[m.start():source.index("</" + m[1] + ">", m.end())]
        if "Trang chủ" not in control or "Home" not in control or HOME not in control:
            raise ValueError("incomplete bilingual Home control")
        if dynamic and "en?'en/':''" not in control:
            raise ValueError("check dynamic Home style and language switch")
        if not dynamic and HOME+"en/" not in control:
            raise ValueError("check static Home style and English link")
        return add_styles(source, kind)

    if re.search(r"""<a\b[^>]*\bhref=["'](?:\.\./(?:en/)?(?:index\.html)?|""" +
                 re.escape(HOME) + r"""(?:en/)?)["']""", source, re.I):
        raise ValueError("unrecognized existing home link, review before adding another")
    if source.count("</head>") != 1:
        raise ValueError("expected one </head>")

    if dynamic:
        header = source.split("<header", 1)[1].split("</header>", 1)[0]
        if source.count("</header>") != 1 or not all(x in header for x in
                ('class="logo"', 'id="reset"', 'id="vi"', 'id="en"', "T(", "en")):
            raise ValueError("unrecognized dynamic Lab header")
        source = source.replace("</header>", template("button-js") + "</header>")
    else:
        if re.search(r'document\.body\.innerHTML\s*=', source):
            raise ValueError("unsupported generated header")
        button = template("button")
        if kind == "top":
            source = source.replace('class="top"', 'class="top eiw-line"', 1)
            place = re.search(r'</button>(?=\s*</div>\s*</div>\s*</header>)', source)
        elif '<div class="eiw-line">' in source:
            place = re.search(r'<div class="eiw-line">.*?(?=</div>\s*<header)', source, re.S)
        else:
            place = re.search(r'<body\b[^>]*>', source, re.I)
            button = '<div class="eiw-line"><span class="logo">EIW</span>' + button + '</div>'
        if not place:
            raise ValueError("unrecognized static Lab header")
        source = source[:place.end()] + button + source[place.end():]

    return add_styles(source, kind)


def add_styles(source, kind):
    for match in re.finditer(r'<style id="([^"]+)">.*?</style>', template(kind), re.S):
        if f'id="{match[1]}"' not in source:
            if source.count("</head>") != 1:
                raise ValueError("expected one </head>")
            source = source.replace("</head>", match[0] + "\n</head>")
    return source


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--check", action="store_true")
    mode.add_argument("--staged", action="store_true")
    args = parser.parse_args()
    if args.staged:
        paths = [ROOT / name.decode("utf-8") for name in git(
            "diff", "--cached", "--name-only", "-z", "--diff-filter=ACMR", "--",
            "electronics-lab/").split(b"\0") if name]
    else:
        paths = sorted(LAB.rglob("*"))
    changes = {}
    errors = []
    count = 0
    for path in paths:
        if path.suffix.lower() not in (".html", ".htm") or path.stem.lower() == "index":
            continue
        name = path.relative_to(ROOT).as_posix()
        count += 1
        try:
            if path.is_symlink() or LAB not in path.resolve().parents:
                raise ValueError("unexpected file location")
            raw = git("show", ":" + name) if args.staged else path.read_bytes()
            original = raw.decode("utf-8")
            updated = repair(original)
            if updated == original:
                continue
            if repair(updated) != updated:
                raise ValueError("repair did not produce a stable result")
            if args.staged:
                working = path.read_bytes()
                if working.replace(b"\r\n", b"\n") != raw.replace(b"\r\n", b"\n"):
                    raise ValueError("unstaged edits present, stage the full lesson first")
                updated = repair(working.decode("utf-8"))
                original = working.decode("utf-8")
            if "\r\n" in original:
                updated = updated.replace("\r\n", "\n").replace("\n", "\r\n")
            changes[path] = updated.encode("utf-8")
            print("Missing Home:", name)
        except (ValueError, OSError) as error:
            errors.append(f"{name}: {error}")
    for error in errors:
        print(error, file=sys.stderr)
    if errors or (args.check and changes):
        return 1
    for path, content in changes.items():
        path.write_bytes(content)
    if args.staged and changes:
        git("--literal-pathspecs", "add", "--", *(p.relative_to(ROOT).as_posix() for p in changes))
    print(f"Lab Home: {count} checked, {len(changes)} repaired")
    return 0


if __name__ == "__main__":
    sys.exit(main())
