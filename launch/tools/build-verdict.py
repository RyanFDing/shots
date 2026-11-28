# Builds launch/site/verdict/index.html from the scorecard data below (kept in step with launch/VERDICT.md by hand).
# Run from the repo root: python3 launch/tools/build-verdict.py
import html
D = "Day, bullet"
COLS = ["Shots, as submitted", "Shots, finished", "Terrarium (won)", "Dreamsy (placed)"]
ROWS = [
  ("The feeling", None, [
    (1, f"The keepers carried warmth, but the 49-second film was wordless, with captions ({D} 2), and in Ryan's words the demo undersold the build ({D} 6)."),
    (2, "It opens on a feeling everyone has had: “I know I screenshotted that.” It has not been tested on anyone."),
    (3, f"Selling a feeling was its strength ({D} 3)."),
    (None, f"Not described ({D} 4).")]),
  ("The demo moment", None, [
    (1, f"No narration, and no moment a judge could try for themselves ({D}s 2, 6)."),
    (3, "Ask a question and get the answer with its source screenshot; Mom's text turns into a drafted reply that opens in Messages; a second phone opens the same link (launch/DEMO.md)."),
    (3, f"One cause-and-effect moment that worked on a real phone ({D} 3)."),
    (2, f"A narrated 80-second video that said the name and the verb in the first two seconds ({D} 4).")]),
  ("A live link", None, [
    (0, f"The “Live app” link pointed at GitHub, so judges had nothing to open ({D} 2)."),
    (3, "rding.dev/shots: sample mode with no account; real mode on your own screenshots (HANDOFF D1 to D5, docs/SPEC.md)."),
    (0, f"None ({D} 3)."),
    (3, f"Yes, with guest access ({D} 4).")]),
  ("Polish", None, [
    (2, f"The native build was reviewed hard: a critic flagged 44 of about 275 screen mockups and every one was rewritten (README at c8c3612). It was still a one-day build, and the name changed an hour before the deadline ({D} 6)."),
    (2, "Pending. The web build swaps iPhone-only pieces for web equivalents (docs/AUDIT.md W7 to W9). Risk: on the web it can feel less native than the hackathon build did."),
    (3, f"“Taste” ({D} 3)."),
    (None, "Not described.")]),
  ("Numbers", None, [
    (1, f"108 merged PRs, 474 tests and about 20k lines existed ({D} 2). Nothing we know says the submission led with them."),
    (2, "It leads with build numbers and says plainly that it has no user numbers yet."),
    (0, f"None ({D} 3)."),
    (3, f"36 games live, about 490 tests ({D} 4). “36 live” is an output number; Shots has nothing like it.")]),
  ("Money", None, [
    (1, "Whop was in the stack (HANDOFF “Where things stand”). Nothing we know says it was pitched."),
    (1, "Free with caps. docs/COSTS.md estimates about $0.004 to read one screenshot; the paid tier has no price; payments are not built (D10). It is honest, and it is thin."),
    (0, f"No business model ({D} 3)."),
    (3, f"A money loop ({D} 4).")]),
  ("Originality", f"Three screenshot apps in the field ({D} 2)", [
    (1, f"“Organize your screenshots” was one of three screenshot apps in the field. The four keepers were the original part ({D} 2)."),
    (1, "Same category. It adds answers with their source, drafts behind a confirm tap and an honesty rule. Those are real differences, but a judge has to be told them; a judge does not see them in two seconds."),
    (3, f"Nothing else in the field was described like it ({D}s 2 to 4)."),
    (2, f"“Roblox where the studio is AI”: a known shape with a new engine ({D} 4).")]),
  ("Social", "Added: the most visible difference from the winner", [
    (0, "Single-player."),
    (0, "Still single-player. Sharing is a link to the app, not something you do with friends inside it."),
    (3, f"Friends appear live on a shared island ({D} 3)."),
    (None, f"A platform for games ({D} 4); not described further.")]),
]
VOTES = [("7", f"the most of the three ({D}s 2 to 4)"), ("—", "not entered"), ("3", f"{D} 3"), ("6", f"{D} 4")]
LABEL = {3: "strong", 2: "mixed", 1: "weak", 0: "absent", None: "not known"}
def dots(r):
    if r is None: return '<span class="dots q" aria-label="not known">?</span>'
    return f'<span class="dots r{r}" role="img" aria-label="{LABEL[r]}">' + "".join('<i class="on"></i>' if k < r else '<i></i>' for k in range(3)) + "</span>"
e = html.escape
head = "".join(f'<th scope="col" class="c{k}">{e(c)}</th>' for k, c in enumerate(COLS))
body = ""
for name, sub, cells in ROWS:
    th = f'<th scope="row"><b>{e(name)}</b>' + (f'<span>{e(sub)}</span>' if sub else "") + "</th>"
    body += "<tr>" + th + "".join(f'<td class="c{k}" data-col="{e(COLS[k])}">{dots(r)}<p>{e(t)}</p></td>' for k, (r, t) in enumerate(cells)) + "</tr>\n"
body += '<tr class="votes"><th scope="row"><b>Community votes</b><span>Not the ranking: that came from the judges (' + D + ' 5)</span></th>' + "".join(f'<td class="c{k}" data-col="{e(COLS[k])}"><b class="v">{v}</b><p>{e(n)}</p></td>' for k, (v, n) in enumerate(VOTES)) + "</tr>\n"
tpl = open("launch/tools/verdict.tpl.html").read()
open("launch/site/verdict/index.html", "w").write(tpl.replace("{{HEAD}}", head).replace("{{BODY}}", body))
print("ok")
