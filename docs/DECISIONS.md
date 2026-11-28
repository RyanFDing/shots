# Decisions

Kept by the app session (see `HANDOFF.md`). Product decisions D1 to D10 live in `HANDOFF.md`; the decision log for the build is in `docs/SPEC.md`.

## Could not be done as worded

- 2026-11-28 03:50 PST: `docs.expo.dev` (and `openai.com`, `convex.dev`) are blocked by this cloud session's network policy, so the versioned Expo docs (`AGENTS.md`, HANDOFF rule 12) cannot be fetched. Instead the installed SDK 58 package source and type definitions in `node_modules/` are read before touching an Expo API, and each such place is named in the commit or code comment.
- 2026-11-28 03:50 PST: the `psychologist` agent (`.claude/agents/psychologist.md`) is not registered as an agent type in this cloud session, and its frontmatter says `model: fable`, which HANDOFF rule 11 forbids. It is run as a general-purpose subagent that reads that file as its full brief, on `opus` (hard judgment) or `sonnet` (ticket reviews). Its "vault copy" step writes to `~/vault`, which does not exist here; reports go to `docs/` instead.

## For Ryan to review

(Defaults taken while Ryan was away. Each is easy to reverse.)

## Needs Ryan

(Things that cannot be done from the cloud.)
