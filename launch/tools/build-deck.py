# Builds the decks: inlines the QR code and the screenshot wall.
#   launch/site/deck/index.src.html     -> launch/site/deck/index.html     (12 slides)
#   launch/site/deck/60/index.src.html  -> launch/site/deck/60/index.html  (3 slides, 60 seconds)
# The 60-second deck's <head> (styles) is always taken from the 12-slide deck, so edit styles there only;
# in 60/index.src.html only the <main> block is used.
# Run from the repo root: python3 launch/tools/build-deck.py
import subprocess, os, importlib.util
subprocess.run(["python3", "launch/tools/sync-tokens.py"], check=False)
qr = subprocess.check_output(["python3", "launch/tools/qr.py", "https://www.rding.dev/shots/"], text=True).strip()
shots = sorted(f for f in os.listdir("launch/site/assets/shots") if f[:2].isdigit() and int(f[:2]) <= 24)
main_src = open("launch/site/deck/index.src.html").read()
head, tail = main_src[:main_src.index('<main class="deck"')], main_src[main_src.index("</main>") + 7:]

def out(path, html, up):
    wall = "".join(f'<img src="{up}assets/shots/{f}" alt="" loading="lazy">' for f in shots)
    open(path, "w").write(html.replace("{{QR}}", qr).replace("{{WALL}}", wall))

out("launch/site/deck/index.html", main_src, "../")
s60 = open("launch/site/deck/60/index.src.html").read()
body60 = s60[s60.index('<main class="deck"'):s60.index("</main>") + 7]
head60 = (head.replace("<title>Shots pitch deck</title>", "<title>Shots in 60 seconds</title>")
              .replace("The pitch deck for Shots, the finished version of our YC Consumer Mobile Hackathon entry.", "Shots in three slides and sixty seconds.")
              .replace("url(../assets/", "url(../../assets/").replace('href="../assets/', 'href="../../assets/'))
tail60 = tail.replace("1 / 12", "1 / 3")
open("launch/site/deck/60/index.src.html", "w").write(head60 + body60 + tail60)
out("launch/site/deck/60/index.html", head60 + body60 + tail60, "../../")
