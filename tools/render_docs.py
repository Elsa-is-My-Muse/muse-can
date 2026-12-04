"""Render this project's documentation subset to bundled, dependency-free HTML.

Markdown remains the source of truth. Run after editing docs; --check detects drift.
This is a small project-specific renderer, not a general Markdown implementation.
"""
import argparse
from html import escape
from pathlib import Path
import re
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
SOURCES = [*sorted((ROOT / "docs").glob("*.md")), ROOT / "CONTRIBUTING.md"]


def href(url):
    parsed = urlsplit(url)
    if parsed.scheme:
        return url if parsed.scheme in {"https", "http"} else "#"
    if parsed.path.endswith("README.md") or parsed.path.endswith("README.zh-CN.md"):
        return "../index.html"
    if parsed.path.endswith("CONTRIBUTING.md"):
        return "contributing.html" + ("#" + parsed.fragment if parsed.fragment else "")
    return re.sub(r"\.md(?=#|$)", ".html", url)


def inline(text):
    text = escape(text, quote=False)
    text = re.sub(r"`([^`]+)`", r"<code>\1</code>", text)
    text = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", text)
    return re.sub(r"\[([^\]]+)\]\(([^ )]+)\)", lambda m: '<a href="' + escape(href(m[2]), quote=True) + '">' + m[1] + '</a>', text)


def render(source):
    lines = source.read_text(encoding="utf-8").splitlines()
    title = lines[0].lstrip("# ")
    zh = "zh-CN" in source.name
    body = []
    i = 0
    while i < len(lines):
        line = lines[i]
        if not line.strip():
            i += 1
            continue
        if line.startswith("```"):
            i += 1
            code = []
            while i < len(lines) and not lines[i].startswith("```"):
                code.append(lines[i])
                i += 1
            body.append("<pre><code>" + escape("\n".join(code)) + "</code></pre>")
        elif line.startswith("#"):
            heading = re.match(r"(#{1,6}) (.*)", line)
            if heading:
                level, text = len(heading[1]), heading[2]
                slug = re.sub(r"[^\w -]", "", text.lower()).replace(" ", "-")
                body.append(f'<h{level} id="{escape(slug)}">{inline(text)}</h{level}>')
        elif line.startswith("|"):
            rows = []
            while i < len(lines) and lines[i].startswith("|"):
                cells = lines[i].strip().strip("|").split("|")
                if not all(re.fullmatch(r"\s*:?-+:?\s*", c) for c in cells):
                    rows.append(cells)
                i += 1
            body.append('<div class="table-wrap"><table>')
            for n, cells in enumerate(rows):
                cell_tag = "th" if n == 0 else "td"
                body.append("<tr>" + "".join(f"<{cell_tag}>{inline(c.strip())}</{cell_tag}>" for c in cells) + "</tr>")
            body.append("</table></div>")
            continue
        elif re.match(r"(?:- |\d+\. )", line):
            ordered = line[0].isdigit()
            tag = "ol" if ordered else "ul"
            body.append(f"<{tag}>")
            while i < len(lines) and re.match(r"(?:- |\d+\. )", lines[i]):
                body.append("<li>" + inline(re.sub(r"^(?:- |\d+\. )", "", lines[i])) + "</li>")
                i += 1
            body.append(f"</{tag}>")
            continue
        else:
            body.append("<p>" + inline(line) + "</p>")
        i += 1
    language = "zh-CN" if zh else "en"
    return f'''<!doctype html>
<html lang="{language}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>{escape(title)} · MuseCAN Studio</title><link rel="icon" href="../assets/mark.svg" type="image/svg+xml"><link rel="stylesheet" href="../assets/docs.css"></head>
<body><nav><a href="../index.html"><img src="../assets/mark.svg" width="28" height="28" alt=""> MuseCAN Studio</a><a href="https://github.com/Elsa-is-My-Muse/muse-can">GitHub ↗</a></nav><main>{''.join(body)}</main><footer>Independent software by Elsa-is-My-Muse · MIT</footer></body></html>
'''


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    for source in SOURCES:
        target = ROOT / "docs/contributing.html" if source.name == "CONTRIBUTING.md" else source.with_suffix(".html")
        html = render(source)
        if args.check:
            if not target.is_file() or target.read_text(encoding="utf-8") != html:
                raise SystemExit(f"Regenerate documentation: {target.name}")
        else:
            target.write_text(html, encoding="utf-8", newline="\n")
    print(f"PASS: {len(SOURCES)} bundled documentation pages {'checked' if args.check else 'rendered'}")


if __name__ == "__main__":
    main()
