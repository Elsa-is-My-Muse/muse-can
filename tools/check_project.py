"""Validate local Markdown/HTML references without making network requests."""
from pathlib import Path
import re
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
errors = []
count = 0
for path in [*ROOT.rglob("*.md"), *ROOT.rglob("*.html")]:
    if any(part in {".git", "node_modules", ".venv"} for part in path.relative_to(ROOT).parts):
        continue
    text = path.read_text(encoding="utf-8-sig")
    references = re.findall(r"!?\[[^\]]*\]\(([^\s)]+)(?:\s+[^)]*)?\)", text)
    references += re.findall(r'(?:href|src)="([^"<>]+)"', text)
    for ref in references:
        url = urlsplit(ref)
        if url.scheme or url.netloc or not url.path:
            continue
        target = (path.parent / unquote(url.path)).resolve()
        count += 1
        if not target.is_relative_to(ROOT) or not target.is_file():
            errors.append(f"{path.relative_to(ROOT)}: missing {ref}")
if errors:
    raise SystemExit("\n".join(errors))
print(f"PASS: {count} local documentation and asset references")
