import pathlib, re

root = pathlib.Path(__file__).parent

def script_tags(folder, first=None):
    files = sorted(p.name for p in (root / folder).glob("*.js"))
    if first and first in files:
        files.remove(first)
        files.insert(0, first)
    return "\n".join(f'  <script src="./{folder}/{name}"></script>' for name in files)

# 1. Sync index.html with every *.js in js/factions and js/ai
idx_path = root / "index.html"
html = idx_path.read_text(encoding="utf-8")

html = re.sub(
    r"<!-- AUTO:FACTIONS -->.*?<!-- /AUTO:FACTIONS -->",
    f"<!-- AUTO:FACTIONS -->\n{script_tags('js/factions')}\n  <!-- /AUTO:FACTIONS -->",
    html,
    flags=re.DOTALL,
)
html = re.sub(
    r"<!-- AUTO:AI -->.*?<!-- /AUTO:AI -->",
    f"<!-- AUTO:AI -->\n{script_tags('js/ai', first='general.js')}\n  <!-- /AUTO:AI -->",
    html,
    flags=re.DOTALL,
)
idx_path.write_text(html, encoding="utf-8")

# 2. Bundle everything into one standalone offline HTML file
bundled = re.sub(
    r'<link rel="stylesheet" href="\./styles\.css">',
    lambda _: f"<style>\n{(root / 'styles.css').read_text(encoding='utf-8')}\n</style>",
    html,
)
bundled = re.sub(
    r'<script src="\./(js/[^"]+)"></script>',
    lambda m: f"<script>\n{(root / m.group(1)).read_text(encoding='utf-8')}\n</script>",
    bundled,
)
(root / "wh40k-club-release.html").write_text(bundled, encoding="utf-8")
print("Synced index.html and built wh40k-club-release.html")
