# nayaka.dev

Portfolio, blog and lecture notes. Astro 6 + Svelte 5, static, in the *kolom* design language.
The full plan is in [docs/SPEC.md](docs/SPEC.md).

## Layout

| Path | What |
|---|---|
| `apps/web` | the Astro site |
| `packages/kolom-tokens` | `tokens.json` → `dist/tokens.css` + `../kolom-tex/kolom-palette-colors.tex`, with a WCAG contrast gate |
| `packages/kolom-tex` | the TeX side: `kolomnotes.cls`, `beamerthemekolom.sty`, `kolom-*.sty` (canonical copies) |
| `content/` | blog, projects, notes, slides, cheatsheets, music, pages |
| `.github/workflows/ci.yml` | check → build → Lighthouse CI budgets → Cloudflare Pages |

## Commands

```sh
pnpm install
pnpm dev        # tokens + astro dev
pnpm check      # tokens + astro check
pnpm build      # tokens + static build into apps/web/dist
pnpm preview
pnpm tokens     # regenerate CSS + TeX colours from tokens.json
```

Lighthouse locally: `pnpm build && npx @lhci/cli@0.15.x autorun` (needs Chrome).

## Using the TeX template elsewhere

Point TeX at `packages/kolom-tex`, e.g. `export TEXINPUTS=/path/to/nayaka.dev/packages/kolom-tex//:`,
or symlink it into `~/texmf/tex/latex/kolom`. Colours come from `kolom-palette-colors.tex`,
which is generated: edit `packages/kolom-tokens/tokens.json` and run `pnpm tokens`.

## Deploy setup (once)

Create a Cloudflare Pages project named `nayaka-dev`, then add the repo secrets
`CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

## Licence

Code: MIT (`LICENSE`). Writing (blog, notes, slides, cheatsheets): CC BY-NC-SA 4.0 (`LICENSE-CONTENT.md`), which also lists what neither licence covers (fonts, motif references).
