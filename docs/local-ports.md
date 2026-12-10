# Local ports

Every Trislab product has its own block of 100 ports on this computer, so that all of them run side by side. Block `n` owns the ports `20000 + 100n` to `20099 + 100n`. This repository has block 8, in [ports.json](../ports.json).

## What this Worker opens

| Port | What | Where it is set |
| --- | --- | --- |
| `20800` | The form handler under `pnpm dev`: <http://localhost:20800> | `port` under `[dev]` in `wrangler.toml` |
| `20821` | The Wrangler debugger | `inspector_port` under `[dev]` in `wrangler.toml` |

Both listen on `127.0.0.1` only (`ip` under `[dev]`). Two worktrees of this repository share the block, so only one of them can run `pnpm dev` at a time.

## Origins of the local sites

The local `SITES` in `wrangler.toml` allows a form post from these origins. The ports belong to the sites' own blocks; this Worker opens none of them.

| Site | Block | As Cloudflare Pages serves it | `astro dev` | `astro preview` |
| --- | --- | --- | --- | --- |
| `astragroup-website-fasadanakljuc` | 16 | <http://localhost:21600> | <http://localhost:21606> | <http://localhost:21608> |
| `astragroup-website-strehanakljuc` | 17 | <http://localhost:21700> | <http://localhost:21706> | <http://localhost:21708> |

The two sites still start on Astro's default port until they take the website template release with these ports. Until then, a post from such a local site is refused.

## Changing a port

A pull request that adds or changes a port updates `ports.json`, the configuration and this page. `test/ports.test.mjs` fails when they disagree, or when another fixed local port is configured.
