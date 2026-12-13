"""Leadership Story: static wiring checks (the story reuses existing pages and endpoints; it adds no API)."""
import os
import re

from fastapi.testclient import TestClient

from app.api import app

c = TestClient(app)
STATIC = os.path.join(os.path.dirname(__file__), "..", "app", "static")
read = lambda f: open(os.path.join(STATIC, f), encoding="utf-8").read()


def test_story_assets_served_and_linked():
    for f in ("/story.js", "/story.css"):
        assert c.get(f).status_code == 200, f
    html = read("index.html")
    assert "/story.css" in html
    assert "from './story.js'" in read("app.js")


def test_eleven_chapters_in_order():
    js = read("story.js")
    nums = [int(n) for n in re.findall(r"\{ n: (\d+), id: '", js)]
    assert nums == list(range(1, 12))


def _page_keys():
    app_js, story_js = read("app.js"), read("story.js")
    block = app_js[app_js.index("const PAGES = ["):app_js.index("...Story.NEW_PAGES")]
    keys = set(re.findall(r"\['([a-z0-9]+)', '", block))
    new = story_js[story_js.index("export const NEW_PAGES"):story_js.index("// ---", story_js.index("export const NEW_PAGES"))]
    keys |= set(re.findall(r"\['([a-z0-9]+)', '", new))
    return keys, story_js


def test_every_existing_page_is_in_one_navigation_group():
    keys, js = _page_keys()
    groups = js[js.index("export const GROUPS"):js.index("export const NEW_PAGES")]
    grouped = re.findall(r"'([a-z0-9]+)'", re.sub(r"\['[A-Z][^']*', \[", "[", groups))
    assert len(grouped) == len(set(grouped)), "a page appears in two groups"
    assert keys - set(grouped) == set(), f"pages missing from navigation: {keys - set(grouped)}"


def test_story_screens_are_real_pages():
    keys, js = _page_keys()
    chapters = js[js.index("export const CHAPTERS"):js.index("export const ROUTES")]
    routes = js[js.index("export const ROUTES"):js.index("export const GROUPS")]
    screens = set(re.findall(r"\['([a-z0-9/]+)', '[^']+'\]", chapters)) | set(re.findall(r"'([a-z]+(?:/[a-z]+)?)'", "".join(re.findall(r"screens: \[([^\]]*)\]", routes))))
    lab_tabs = set(re.findall(r"\['([a-z]+)', '[^']+', '[a-z]+'\]", read("app.js")[read("app.js").index("const LABTABS"):read("app.js").index("R.lab =")]))
    for s in screens:
        base, _, sub = s.partition("/")
        assert base in keys, s
        if sub:
            assert base == "lab" and sub in lab_tabs, s


def test_story_uses_only_existing_endpoints():
    js = read("story.js")
    used = set(re.findall(r"api\('(/api/[a-z/]+)", js)) | set(re.findall(r"api\(`(/api/[a-z/]+)", js))
    routes = {r.path for r in app.routes}
    for u in used:
        assert u.rstrip("?") in routes, u
