# Builds the decks from their .src.html: inlines the QR code and the screenshot wall.
#   launch/site/deck/index.src.html     -> launch/site/deck/index.html     (12 slides)
#   launch/site/deck/60/index.src.html  -> launch/site/deck/60/index.html  (3 slides, 60 seconds)
# Run from the repo root: python3 launch/tools/build-deck.py
import subprocess, os
qr = subprocess.check_output(["python3", "launch/tools/qr.py", "https://www.rding.dev/shots/"], text=True).strip()
shots = sorted(f for f in os.listdir("launch/site/assets/shots") if f[:2].isdigit() and int(f[:2]) <= 24)
for folder, up in [("launch/site/deck", "../"), ("launch/site/deck/60", "../../")]:
    src = open(f"{folder}/index.src.html").read()
    wall = "".join(f'<img src="{up}assets/shots/{f}" alt="" loading="lazy">' for f in shots)
    open(f"{folder}/index.html", "w").write(src.replace("{{QR}}", qr).replace("{{WALL}}", wall))
