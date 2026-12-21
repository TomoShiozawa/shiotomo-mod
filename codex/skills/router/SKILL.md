---
name: router
description: Inspect or configure shiotomo-mod routing modes, or run an explicit shiotomo /decide judgment using Jev or Laya. Use only for shiotomo router and decision requests.
---

Resolve `../../cli.mjs` relative to this SKILL.md. Invoke it with Node 24 and one literal argument, safely quoted.

- For status pass `/router`. For an explicit mode change pass `/router auto`, `/router off`, `/router simple`, `/router standard` or `/router complex`.
- For an explicit decision pass the supplied `/decide ...` argument intact. Run `/decide` alone for syntax. Do not enable an external backend implicitly.

Report the result. Mode changes apply to subsequent shiotomo CLI sessions. The current native Codex turn keeps its model. For interactive routing, give the user the absolute command `node "<path to cli.mjs>"` to run in their project terminal.
