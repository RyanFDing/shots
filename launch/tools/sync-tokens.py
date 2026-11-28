# Inlines launch/tools/tokens.css into every page under launch/site/ between the markers
#   /* tokens:start */ ... /* tokens:end */
# so the pages stay self-contained (no shared stylesheet to fetch) but share one token set.
# Run from the repo root: python3 launch/tools/sync-tokens.py   (build-deck.py and build-verdict.py call it too)
import re

PAGES = {  # page -> path from that page to launch/site/assets/
    "launch/site/index.html": "assets/",
    "launch/site/deck/index.src.html": "../assets/",
    "launch/site/walkthrough/index.html": "../assets/",
    "launch/tools/verdict.tpl.html": "../assets/",
}

def sync():
    tokens = open("launch/tools/tokens.css").read()
    for page, assets in PAGES.items():
        s = open(page).read()
        block = "/* tokens:start */\n" + tokens.replace("{{ASSETS}}", assets).strip() + "\n/* tokens:end */"
        new, n = re.subn(r"/\* tokens:start \*/.*?/\* tokens:end \*/", lambda _: block, s, flags=re.S)
        if n != 1:
            raise SystemExit(f"{page}: expected one tokens block, found {n}")
        if new != s:
            open(page, "w").write(new)

if __name__ == "__main__":
    sync()
    print("tokens synced")
