# AGENTS.md — create-sveltekitten

This is a CLI scaffolding tool (`bunx github:importstar/create-sveltekitten`). It generates SvelteKit projects from templates and can patch existing projects via a codemod system. See `CONTRIBUTING.md` for the full narrative walkthrough of shipping a template fix.

## Commands

```bash
bun install        # the repo uses bun (bun.lock); pnpm is only for scaffolded projects that choose it
bun run build      # src/ → dist/ (tsc), src/ui/ → dist/ui.js (Vite) — always run after editing src/
bun run dev        # build, then run the CLI (for local testing)
bun run test       # build, then vitest over test/ (runs the built dist/ with Node)
```

Write `bun run <script>`, never `bun test`: that is bun's own test runner, not the `test` script. `dist/ui.js` embeds `node_modules` paths in comments, so rebuild it with bun and the committed `bun.lock`; another package manager changes the file and fails the CI `dist/` check.

```bash
```

Run the CLI locally:
```bash
node dist/index.js            # scaffold (interactive)
node dist/index.js --name demo --template ssr --mode fullstack --pm pnpm --yes   # scaffold, no prompts
# --yes without --pm selects bun. --pm bun|pnpm overrides detection (npm_config_user_agent).
node dist/index.js patch      # patch an existing project
node dist/index.js patch --mode fullstack   # same, for an SSR project whose .sveltekitten.json has no ssrMode
```

The `dist/` directory is committed — always rebuild before committing.

## Repository layout

```
src/
  index.ts          — entry point: routes commands, contains scaffold logic
  patch.ts          — patch command implementation
  codemods/
    index.ts        — codemod registry + types
    apply.ts        — applyCodemods(): the pure engine patch.ts and the tests share
    helpers.ts      — replaceFile / createFile / deleteFile / replaceText / replaceTexts transform helpers
  ui.d.ts           — the terminal UI's API, as index.ts and patch.ts import it (`./ui.js`)
  ui/               — the terminal UI: Svelte components on a custom renderer (see Terminal UI)
templates/
  ssr/              — SSR files shared by both modes (UI, login form, items UI, e2e/login + items tests)
  ssr-fullstack/    — overlay for ssrMode fullstack: Drizzle/SQLite, session auth, items service, package.json + lockfile
  ssr-openapi/      — overlay for ssrMode openapi (BFF): proxy, API client + spec, JWT cookies, package.json + lockfile
  spa/              — SPA template
dist/               — compiled output (committed, enables bunx github: usage)
vite.config.ts     — bundles src/ui/ into dist/ui.js
scripts/make-codemod-fixture.mjs — writes codemod fixture inputs from git history
test/               — vitest: CLI, codemod fixtures (test/fixtures/codemods/<to>/<variant>/)
```

## Terminal UI

Prompts, notes, log lines and the spinner are Svelte components (`src/ui/components/`) drawn by a [custom renderer](https://svelte.dev/docs/svelte/custom-renderers), an experimental Svelte API:

- `renderer.ts` keeps the node tree, `paint.ts` turns it into lines of text, `terminal.ts` mounts a component, redraws it after every change and sends it `key` and `cancel` events. `index.ts` exports the functions declared in `src/ui.d.ts`.
- Markup has two drawing elements: `<row mark color rail>` is a line, `<span color dim inverse strikethrough>` styles text in it. Other elements (`<prompt onkey oncancel>`) only group and listen. Svelte collapses whitespace in markup, so write spaces that matter as `{'  '}`.
- `svelte` is pinned to an exact version because this API may change in a minor release. After updating it, run the tests and look at the prompts in a terminal.
- Custom renderers have no `bind:` on elements, transitions or `<svelte:window>`.
- `vite.config.ts` bundles the UI and the Svelte runtime into `dist/ui.js`. `svelte`, `vite` and the plugin are therefore devDependencies; the published CLI has no dependencies. The bundle must be a client build with the `svelte-custom-renderer` resolve condition: a `build.ssr` build compiles the components for the server and prints nothing.
- `tsc -p src/ui` checks the `.ts` files. `.svelte` files are only checked by the Svelte compiler (a warning fails the build), because `svelte-check` does not support TypeScript 7.0. Keep logic in `.ts`.
- Errors go to stderr. When stdout is not a terminal, only the first and last state of a prompt are written, without escape codes. stdin that ends cancels the prompt.

## Template version system

Every scaffolded project receives a `.sveltekitten.json`:
```json
{ "version": "1.0.0", "template": "ssr", "ssrMode": "openapi" }
```

SSR projects always record `ssrMode` (`fullstack` or `openapi`); SPA projects have none. An SSR scaffold is `templates/ssr/` with `templates/ssr-<ssrMode>/` copied over it, so each project has only its own mode's code and dependencies. `patch` asks for the mode (or takes `--mode`) when an older SSR project has no `ssrMode`, and saves it. `--mode fastapi` is rejected. A project whose `.sveltekitten.json` still says `"ssrMode": "fastapi"` must set it to `"openapi"` and run `patch` again; the engine then treats historical `fastapi` codemod tags as `openapi`.

The version comes from `package.json` at scaffold time. The `patch` command uses it to select applicable codemods.

## Feature architecture convention (inside templates)

Template features under `src/lib/features/<name>/` follow a layered pattern — `src/lib/features/items/` in each template is the canonical example, see `templates/ssr-fullstack/AGENTS.md` / `templates/ssr-openapi/AGENTS.md` / `templates/spa/AGENTS.md` for the full breakdown:

- Imports between files under `src/lib` use the `#lib` subpath import with the file extension (`#lib/features/items/api.js`); SvelteKit 3 has no `$lib`. Kit options live in `sveltekit({ ... })` in `vite.config.ts` (no `svelte.config.js`), env vars in `src/env.ts`.
- `schema.ts` (Zod) → `contract.ts` (interface: what any implementation of the feature's API must do) → `api.ts` (implements the contract) → `context.ts` (`createContext` for the contract; the root layout provides the real implementation) → `queries.ts` (TanStack Query hooks, depend on the contract via an optional parameter defaulting to the context value, not on `api.ts` directly)
- SSR full-stack features additionally split `server.ts` (Drizzle repository, no business rules) from `service.ts` (use-case layer with authorization — e.g. ownership checks). `service.ts` declares the repository interface it needs and exports a `create<Feature>Service(repo)` factory; `server.ts` implements the interface, and `src/lib/server/services.ts` (composition root) wires them. Route handlers (`src/routes/api/<feature>/+server.ts`) call the service from `#lib/server/services.js`, never `server.ts` directly. `service.test.ts` tests the rules against an in-memory repository under `testing/`.
- SSR OpenAPI (BFF) features have **no business rules in SvelteKit**: no `server.ts`, `service.ts` or database. `api.ts` calls the API described by the OpenAPI spec through `apiClient` (via `/api/proxy`), `dto.ts` maps response types to the UI types, and `contract.test.ts` also runs the contract against the real `api.ts` over a fake API `fetch` in `testing/`. Rules belong in that backend. Login is `POST /v1/auth/login` with `strategy: 'jwt'`.
- SSR server code (both modes) logs through `#lib/server/logger.js` only (pino, server-only, `trace_id`/`span_id` on every line). The request line and unexpected errors are logged once by the hooks (`src/lib/hooks/request-log.ts`, `src/lib/hooks/handle-error.ts`), so feature code never logs them; it never logs secrets either. `src/instrumentation.server.ts` reads `OTEL_*` from `process.env` (not `$app/env/private`) because it runs before `Server.init()`. The SPA template has no logger. Details: "Logging and Tracing" in the SSR `AGENTS.md` files.

When this pattern changes, update it in three places together: the template files themselves, the `AGENTS.md` of each affected template (`templates/ssr-fullstack/`, `templates/ssr-openapi/`, `templates/spa/`), and this section. `CLAUDE.md` in each template is a symlink to that file.

## Fixing a bug in a template file

Never change a template file without a matching codemod entry — existing projects cannot receive the fix otherwise.

You must always do all these steps — never skip any:

1. **Edit** the file where it lives: `templates/ssr/` (shared by both SSR modes), `templates/ssr-fullstack/` or `templates/ssr-openapi/` (one mode), or `templates/spa/`. For a file in a mode overlay, the codemod sets `ssrMode` to target only that mode. A dependency change goes into each mode's `package.json`, and that mode's `pnpm-lock.yaml` is regenerated (scaffold the mode, `pnpm install && pnpm dedupe`, copy the lockfile back) so `pnpm install --frozen-lockfile` keeps working.
2. **Add a codemod** — an entry in the `codemods` array in `src/codemods/index.ts`, **at the end**, so existing projects can receive the fix, plus its fixture test (see Testing)
3. **Bump the version** in `package.json` (`npm version patch` / `minor` / `major`)
4. `bun run build && bun run test && npm publish`

### Codemod entry shape

```ts
{
  from: '<current published version>',
  to: '<new version>',
  transforms: [
    {
      file: 'relative/path/from/project/root.ts',
      template: 'ssr',        // optional: 'ssr' | 'spa'
      ssrMode: 'fullstack',   // optional: 'fullstack' | 'openapi' (historical codemods may say 'fastapi'; the engine treats that as openapi)
      transform: (content: string) => content.replaceAll('old', 'new'),
    },
  ],
}
```

### Codemod rules

- Entries in the `codemods` array must be in ascending version order
- `from` = current published version, `to` = new version being released
- `transform` must be a pure function (no side effects, no I/O)
- Missing files are skipped automatically by the runner
- Add one entry per bug fix — do not batch multiple unrelated fixes into one `from`/`to` pair
- Use the helpers in `src/codemods/helpers.ts`: `replaceFile(from, to)` for a whole file, `createFile(to)` for a new one (`create: true`), `replaceText(from, to)` for a snippet, `replaceTexts([[from, to], …])` for several snippets applied all or nothing, `deleteFile(from)` to remove a file that is still the `from` template. They leave an edited file alone **and return a warning**, which `patch` prints with the file and the codemod `from → to`. A hand-written transform returns `{ content, warnings }` when its pattern is missing instead of silently returning the content unchanged.
- A codemod never rewrites files the template did not create. When a release also needs changes in the user's own code (e.g. an upstream migration such as `npx sv migrate sveltekit-3`), give the codemod `notes` (steps `patch` prints afterwards) and `leftovers` (a pattern; `patch` lists the project source files that still match it) — see `src/codemods/v2.0.0.ts`.

**If two codemods in the array touch the same file** (e.g. one adds a function, a later one changes how the route calls it), `patch.ts` chains them correctly within a single run — each transform sees the previous transform's output for that file, not stale on-disk content. This only works because transforms stay pure and guarded (check before replacing); don't rely on a transform re-reading the file from disk mid-run.

## When editing CLI source only (not templates)

No version bump needed unless the change affects `patch` behavior.

## Testing

```bash
bun run test   # bun run build && vitest run; CI runs the same after checking dist/
```

Tests run the built `dist/`, the code users run (`test/ui.test.ts` imports the line editor and text width from `src/ui/`). `test/prompts.test.ts` answers the prompts through a pipe; after changing how something is drawn, also look at it in a real terminal. CI (`.github/workflows/ci.yml`) runs `bun run build`, fails when `git diff --exit-code dist` shows a change (src edited without rebuilding and committing `dist/`), then `bun run test`. A second job scaffolds every variant (SSR full-stack, SSR OpenAPI, SPA) with the CLI flags and runs `pnpm install --frozen-lockfile`, `bash scripts/check.sh` (the template's own lint, check and unit tests, plus OpenAPI drift in openapi mode) and `pnpm build` in it, so a template change that breaks `pnpm lint` or `pnpm check` on a fresh project fails CI. Locally, `bash scripts/check.sh` and `pnpm test:e2e` in a fresh scaffold of the mode you changed cover the template itself.

**Fixture test for a new codemod** (required: the suite fails for any codemod from 0.3.0 on without a fixture):

1. After the version bump, `bun run build && node scripts/make-codemod-fixture.mjs <to>`. For every template/mode the codemod targets it writes `test/fixtures/codemods/<to>/<variant>/`: `input/` (the files the codemod touches as the `from` release scaffolds them, read from git history, plus `.sveltekitten.json`) and `reference/` (the same files from the `to` template). Never edit these by hand.
2. `bunx vitest run -u test/codemods.test.ts` writes `expected/`. Read every expected file: it is what `patch` writes into users' projects.
3. `test/codemod-template-parity.test.ts` checks `expected/` equals `reference/`. A difference is a bug in the codemod or the template, unless it is justified; list those in its `KNOWN_DIFFERENCES` with the reason.

`test/helpers/codemods.ts` has `runCodemodFixture(version, dir)` (returns `Map<file, content>`) and `runCodemodFixtureWithWarnings` for other cases, e.g. an edited file that must produce a warning.

To try `patch` by hand, create a temp directory with a `.sveltekitten.json` and the relevant files (or copy a fixture's `input/`), then run `node dist/index.js patch` from that directory.

## Do not

- Add new commands by modifying `main()` — add a new branch in the `command` switch at the bottom of `index.ts`
- Write codemods that assume file structure beyond what the template generates
- Bump the version without adding a codemod when a template file changes
- Edit `dist/` files by hand — always go through `src/` + `bun run build`
- Add codemods out of version order
- Write transforms with side effects or I/O

---
`CLAUDE.md` in this repo is a symlink to this file, kept so tools that specifically look for that filename (e.g. Claude Code) still resolve to the same content. Edit this file, not that one.
