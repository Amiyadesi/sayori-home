"""Check direct links between the built desk and blog, without network access."""
from functools import lru_cache
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
import sys


class Page(HTMLParser):
    def __init__(self, file):
        super().__init__()
        self.links, self.targets = [], set()
        self.feed(file.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        data = dict(attrs)
        if data.get("id"):
            self.targets.add(data["id"])
        if tag == "a" and data.get("href"):
            self.links.append(data["href"])
        # The garden interprets #topic-... as a filter on the interactive graph.
        if data.get("data-garden-topic"):
            self.targets.add("topic-" + data["data-garden-topic"])


@lru_cache(maxsize=None)
def read(file):
    return Page(file)


def sources(home, blog):
    for edition in sorted((home / "assets/data").glob("home-*.json")):
        locale = edition.stem.removeprefix("home-")
        prefix = "" if locale == "zh" else locale + "/"
        for page in ("", "about/", "services/", "resume/", "social/", "games/"):
            yield "https://sayori.org/" + prefix + page, home / prefix / page / "index.html"
        base = blog / prefix
        for page in ("", "archive/", "essays/", "privacy/"):
            yield "https://blog.sayori.org/" + prefix + page, base / page / "index.html"
        posts = sorted((base / "posts").rglob("index.html"))
        if not posts:
            raise SystemExit(f"No posts found under {base}. Build all editions first.")
        pages = [p / "index.html" for p in sorted(base.iterdir()) if p.name.isdigit() and p.is_dir()]
        for file in pages + posts:
            yield "https://blog.sayori.org/" + file.parent.relative_to(blog).as_posix() + "/", file


def main():
    root = Path(__file__).resolve().parents[1]
    home = root / "public"
    blog = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else root.parent / "sayori-blog/dist"
    roots = {"sayori.org": home, "blog.sayori.org": blog}
    if not (home / "assets/data/home-zh.json").exists():
        raise SystemExit("Run node scripts/sync-home-content.mjs first.")
    checked = cross = pages = 0
    failures = {}
    for source, file in sources(home, blog):
        pages += 1
        host = urlsplit(source).hostname
        for href in read(file).links:
            url = urlsplit(urljoin(source, href))
            if url.hostname not in roots or url.scheme not in ("http", "https"):
                continue
            checked += 1
            cross += host != url.hostname
            base = roots[url.hostname]
            target = (base / unquote(url.path).lstrip("/")).resolve()
            if target.is_dir():
                target /= "index.html"
            if not target.exists() and not target.suffix:
                target = target.with_suffix(".html")
            if not target.is_relative_to(base) or not target.is_file():
                failures.setdefault(url.geturl(), source)
            elif url.fragment and unquote(url.fragment) not in read(target).targets:
                failures.setdefault(url.geturl(), source)
    print(f"{pages} pages, {checked} internal links, {cross} cross-site links, {len(failures)} unresolved targets")
    for broken, source in sorted(failures.items()):
        print(f"{source} -> {broken}")
    return int(bool(failures))


if __name__ == "__main__":
    sys.exit(main())
