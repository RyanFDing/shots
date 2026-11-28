# Prints an inline SVG QR code for a URL (used in launch/site/deck). Needs: python3 -m pip install qrcode
# Usage: python3 launch/tools/qr.py https://www.rding.dev/shots/
import sys, qrcode
q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, border=0)
q.add_data(sys.argv[1]); q.make(fit=True)
m = q.get_matrix(); n = len(m)
d = "".join(f"M{x},{y}h1v1h-1z" for y, row in enumerate(m) for x, v in enumerate(row) if v)
print(f'<svg class="qr" viewBox="-2 -2 {n+4} {n+4}" role="img" aria-label="QR code that opens {sys.argv[1]}" shape-rendering="crispEdges"><rect x="-2" y="-2" width="{n+4}" height="{n+4}" fill="#fff"/><path fill="#211D2B" d="{d}"/></svg>')
