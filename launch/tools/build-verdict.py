# Builds launch/site/verdict/index.html from the scorecard data below (kept in step with launch/VERDICT.md by hand).
# Run from the repo root: python3 launch/tools/build-verdict.py
import html, subprocess
subprocess.run(["python3", "launch/tools/sync-tokens.py"], check=False)
D = "Day, bullet"
COLS = ["Shots, as submitted", "Shots, finished", "Terrarium (won)", "Dreamsy (placed)"]
ROWS = [
  ("The feeling", None, [
    (1, f"The keepers carried warmth, but the 49-second film was wordless, with captions ({D} 2), and in Ryan's words the demo undersold the build ({D} 6)."),
    (2, "It opens on a feeling most people know: “I know I screenshotted that.” It has not been tested on anyone."),
    (3, f"Selling a feeling was its strength ({D} 3)."),
    (None, f"Not described ({D} 4).")]),
  ("The demo moment", None, [
    (1, f"No narration, and no moment a judge could try for themselves ({D}s 2, 6)."),
    (2, "Strong on paper (the Ask answer with its source, a second phone opening the link; launch/DEMO.md), but the narrated video is not filmed; a silent capture of the sample beats exists. The capture of the live site failed on Ask\u2019s own suggestion (docs/PRO-BAR.md gap 1); a local build (latest checked: 12bf740) answers it, the live site is unchecked."),
    (3, f"One cause-and-effect moment that worked on a real phone ({D} 3)."),
    (2, f"A narrated 80-second video that said the name and the verb in the first two seconds ({D} 4).")]),
  ("A live link", None, [
    (0, f"The “Live app” link pointed at GitHub, so judges had nothing to open ({D} 2)."),
    (2, "rding.dev/shots: sample mode opens with no account (HANDOFF D1 to D3). Real mode is proven only by tests so far, and nobody has opened the live site from here (Progress in HANDOFF and HANDOFF-LAUNCH)."),
    (0, f"None ({D} 3)."),
    (3, f"Yes, with guest access ({D} 4).")]),
  ("Polish", None, [
    (2, f"The native build was reviewed hard: a critic flagged 44 of about 275 screen mockups against our privacy rules and every one was rewritten (README at c8c3612). It was still a one-day build, and the name changed an hour before the deadline ({D} 6)."),
    (2, "The web build swaps iPhone-only pieces for web equivalents (docs/AUDIT.md W7 to W9; docs/screens). Risk: on the web it can feel less native than the hackathon build did."),
    (3, f"“Taste” ({D} 3)."),
    (None, "Not described.")]),
  ("Numbers", None, [
    (1, f"108 merged PRs, 474 tests and about 20k lines existed ({D} 2). Nothing we know says the submission led with them."),
    (2, "It leads with one build number (deck slide 7, video 1:18) and says plainly that it has no user numbers yet."),
    (0, f"None ({D} 3)."),
    (3, f"36 games live, about 490 tests ({D} 4). “36 live” is an output number; Shots has nothing like it.")]),
  ("Money", None, [
    (1, "Whop was in the stack (HANDOFF “Where things stand”). Nothing we know says it was pitched."),
    (1, "Free with caps. docs/COSTS.md estimates about $0.004 to read one screenshot; a paid tier is not decided and payments are not switched on (D10; the hackathon's Whop checkout needs keys, docs/SPEC.md). It is honest, and it is thin."),
    (0, f"No business model ({D} 3)."),
    (3, f"A money loop ({D} 4).")]),
  ("Originality", f"Three screenshot apps in the field ({D} 2)", [
    (1, f"A screenshot organizer, one of three screenshot apps in the field. The four keepers were the original part ({D} 2)."),
    (1, "Same category, and Captr (4.8 from 156 App Store ratings), already headlines \u201cYour screenshots, now today\u2019s list\u201d (docs/PRO-BAR.md). What Shots can show (answers with their source, drafts behind a confirm tap, an honesty rule) has to be told to a judge."),
    (None, f"Only three entries are described at all ({D}s 2 to 4). Judgment: the most unusual of those three."),
    (2, f"“Roblox where the studio is AI”: a known shape with a new engine ({D} 4).")]),
  ("Social", "Added by us; inference that it mattered", [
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
# phones: each scorecard row shows its ratings; "Why" opens the reasons (hidden on wider screens, where the table shows everything)
MORE = '<button class="more" type="button" aria-expanded="false">Why</button>'
for name, sub, cells in ROWS:
    th = f'<th scope="row"><b>{e(name)}</b>' + (f'<span>{e(sub)}</span>' if sub else "") + MORE + "</th>"
    body += "<tr>" + th + "".join(f'<td class="c{k}" data-col="{e(COLS[k])}">{dots(r)}<p>{e(t)}</p></td>' for k, (r, t) in enumerate(cells)) + "</tr>\n"
body += '<tr class="votes"><th scope="row"><b>Community votes</b><span>Not the ranking: that came from the judges (' + D + ' 5)</span>' + MORE + '</th>' + "".join(f'<td class="c{k}" data-col="{e(COLS[k])}"><b class="v">{v}</b><p>{e(n)}</p></td>' for k, (v, n) in enumerate(VOTES)) + "</tr>\n"
tpl = open("launch/tools/verdict.tpl.html").read()
open("launch/site/verdict/index.html", "w").write(tpl.replace("{{HEAD}}", head).replace("{{BODY}}", body))
print("ok")
