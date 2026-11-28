# Builds launch/site/deck/index.html from index.src.html: inlines the QR code and the screenshot wall.
# Run from the repo root: python3 launch/tools/build-deck.py
import subprocess, os
src = open("launch/site/deck/index.src.html").read()
qr = subprocess.check_output(["python3", "launch/tools/qr.py", "https://www.rding.dev/shots/"], text=True).strip()
shots = sorted(f for f in os.listdir("launch/site/assets/shots") if f[:2].isdigit() and int(f[:2]) <= 24)
wall = "".join(f'<img src="../assets/shots/{f}" alt="" loading="lazy">' for f in shots)
open("launch/site/deck/index.html", "w").write(src.replace("{{QR}}", qr).replace("{{WALL}}", wall))
