# Vendored: Liquid Glass UI

`glass/src/components/liquid-glass/` is a verbatim copy of the kit folder of
[Liquid Glass UI](https://github.com/bilalgursen/liquid-glass) (docs: https://liquidglass.onemorethink.dev/docs).

| | |
| --- | --- |
| Upstream | https://github.com/bilalgursen/liquid-glass |
| Path | `src/components/liquid-glass/` (all 39 files, `controls/` included) |
| Commit | `f1b6a52c942057268a75f9a3fd51ae5e496a3edb` |
| Licence | MIT, © 2026 Bilal Abdullah Gürşen: [`LICENSE-liquid-glass`](LICENSE-liquid-glass), shipped as `dist/glass/THIRD_PARTY_LICENSES.txt` |
| Checksums | [`liquid-glass.sha256`](liquid-glass.sha256), checked by `npm run verify:kit` |

The kit's agent skill from the same commit (`skills/liquid-glass/`) is at `.claude/skills/liquid-glass/`.

## Rules

The kit's own rules apply (`.claude/skills/liquid-glass/SKILL.md`):

- **Never edit a file in the kit folder.** Customise through documented props, `className` and the
  `--glass-tint` CSS variable only. Anything the dashboard needs around the kit lives in
  `glass/src/island/` and `glass/src/styles.css`.
- No shader, `backdrop-filter` or canvas of our own "like" the kit's, and no fallbacks or dark-mode
  switches around a component: without WebGL2 a component shows its own CSS look.
- `@ui-sdk/core` and `@ui-sdk/react` are pinned to the exact version the kit pins
  (`0.1.0-beta.13`). The island only imports `GlassCard` and `GlassLayer`, which need neither, so
  neither is in the bundle; they are installed so the whole kit type-checks and other components
  can be used later.

## Updating

1. Copy the folder from a newer upstream commit over this one, byte for byte
   (`diff -r <clone>/src/components/liquid-glass glass/src/components/liquid-glass` must then print nothing),
   and the skill to `.claude/skills/liquid-glass/` the same way.
2. Pin `@ui-sdk/*` to the versions that commit's `package.json` pins.
3. `npm run verify:kit -- --write`, update the commit above, `npm run typecheck`, `npm run build`,
   and check the dashboard in a browser.
