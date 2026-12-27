# AGENTS.md — `packages/admin`

Guidance for coding agents working on `kusikusicms/admin` (`KusikusiCMS\Admin`). Read the root `AGENTS.md` first, and `packages/api/AGENTS.md` before relying on an endpoint. Human docs live in `README.md`.

## Purpose and boundaries

- The admin SPA (Vue 3, vue-router, Pinia, Nuxt UI v4 on Tailwind v4 and Reka UI) plus the thin Laravel layer that serves it at the admin prefix.
- The SPA is a pure API client of `kusikusicms/api`. **No business logic or authorization in this package**: every read and write goes through the API, which authorizes with `Gate` (acl policies). If the admin needs data or an action the API lacks, add it to `api` (or the owning package's `src/Api/`), not here.
- PHP side: only the shell controller, routes, views, config and asset publishing. Requires `api` (hard dependency: the admin is useless without it).
- The SPA is split into `resources/js/core` (reusable by any admin) and `resources/js/cms` (the generic CMS screens, one `AdminModule`). Planned specialized admins (comics, museums) reuse the core and ship their own prebuilt SPA; one installation serves one admin.
- Status: foundation (login, logout, layout, dashboard). Entity, media and access screens are future work.

## Class and file map

| Path | Role |
|---|---|
| `src/AdminServiceProvider.php` | merges `kusikusicms.admin`, loads views (`kusikusicms-admin::`), routes (when `routes.enabled`), publishes config and `public/build` → `public/vendor/kusikusicms-admin` (tags `kusikusicms-admin-assets` and `laravel-assets`) |
| `src/Admin.php` | `basePath()`, `runtimeConfig()` (printed as `window.KusikusiAdmin`), `vite()` (a **new** `Illuminate\Foundation\Vite` instance with the package hot file and build directory, never the app singleton), `assetsAvailable()`, `packagePath()`; `entryPoint()`, `buildDirectory()`, `hotFile()`, `publishTag()` read `kusikusicms.admin.assets.*`, each falling back to its constant or package default |
| `src/Http/Controllers/AdminController.php` | invokable: the shell, or `missing-assets` when neither the hot file nor the published manifest exists |
| `routes/web.php` | `kusikusicms.admin.dashboard` (`/`) and `kusikusicms.admin.spa` (`{path}` catch-all, `.*`) inside the prefix |
| `resources/views/app.blade.php`, `missing-assets.blade.php` | the SPA shell and the "publish the assets" page |
| `resources/js/app.ts` | entry file, only assembles: `createAdminApp({ modules: [cmsModule], logo }).mount('#app')` |
| `resources/js/cms/index.ts` | `cmsModule`: routes and navigation of the generic CMS; pages in `cms/views/` |
| `resources/js/core/createAdminApp.ts` | merges the modules, installs Pinia + reset plugin, provides `AdminUi`, router, Nuxt UI; does not mount |
| `resources/js/core/module.ts` | `AdminModule` (`routes`, `navigation`), `mergeModules()`, `useAdminUi()` (menu and logo for core components) |
| `resources/js/core/config.ts` | reads `window.KusikusiAdmin` with defaults |
| `resources/js/core/api/client.ts` | `request()`/`api.*`: `credentials: 'include'`, `X-XSRF-TOKEN` from the cookie, `ApiError` from the `{message, code, errors?}` envelope, one retry after refreshing the CSRF cookie on 419, `setUnauthorizedHandler()` called on 401 (unless `ignoreUnauthorized`) |
| `resources/js/core/stores/reset.ts` | Pinia plugin giving setup stores `$reset()`; `resetAllStores()` |
| `resources/js/core/stores/auth.ts` | `user`, `checked`, `isAuthenticated`, `fetchMe()`, `login()`, `logout()`, `clear()` |
| `resources/js/core/stores/capabilities.ts` | `GET /capabilities` once; `has(package)` |
| `resources/js/core/router.ts` | `createAdminRouter(pages)`: login route + module pages as children of the layout; unknown URLs go to `/`; history base = `basePath`; guard calls `fetchMe()` once, pages private unless `meta.public`; `safeRedirect()`; wires the 401 handler |
| `resources/js/core/layouts/DashboardLayout.vue`, `core/views/LoginView.vue` | `UDashboardGroup` layout with the modules' menu, and the login; pages render their own `UDashboardPanel` |
| `public/build/` | **committed** build output (manifest + hashed assets) |

## Invariants

- **`core/` never imports anything outside `core/`** (`core/boundary.test.ts` fails otherwise). What differs between admins (pages, menu, logo) is passed to `createAdminApp()`. Do not refer to module route names such as `dashboard` from the core; go to `/`.
- **The Laravel side serves whichever build `kusikusicms.admin.assets` names.** Use the `Admin` accessors, not the `ENTRY_POINT`/`BUILD_DIRECTORY`/`PUBLISH_TAG` constants, which are only the defaults. Other packages set the config in `register()`.
- **The build is committed and must match the sources.** After any change under `resources/js`, `resources/css`, `resources/images`, `vite.config.ts` or `package*.json`, run `npm run build` in `packages/admin` and commit `public/build` (and the regenerated `components.d.ts`/`auto-imports.d.ts`). CI rebuilds and fails on any diff. The build is deterministic; do not add timestamps or random values to it.
- **Assets ship through git.** Composer installs the split repository, so `public/build` must stay tracked. Do not add it to `.gitignore` or `.gitattributes` `export-ignore`. Sources and Node tooling are `export-ignore`d instead.
- **Built URLs are relative** (`experimental.renderBuiltUrl` in `vite.config.ts`). The build directory is `public/build` but it is served from `public/vendor/kusikusicms-admin` (or `ASSET_URL`); with the default absolute base, Vite preloads lazy chunks from `/build/assets/...` and every page load fires 404s. `ProviderBootTest` fails if `/build/` appears in the build.
- **Colors come from the `brand-*` palettes** in `resources/css/app.css` (`@theme static`), mapped to Nuxt UI aliases by `ui.colors` in `vite.config.ts`. Shade 500 is the light color and 400 the dark one, except `secondary`, `success`, `warning`, `error` and `--ui-text-muted`, which the `.dark` block sets to 300 for contrast (at least 4.5:1 on the dark background; keep it when changing colors). Never name a palette like an alias (circular variables), and set every `--ui-*` color of the `:root, .light` block in the `.dark` block after it too, even to keep the default (e.g. `--ui-bg`): `:root` matches in both themes and unlayered CSS beats Nuxt UI's layered `.dark` values. In components use aliases (`color="error"`, `text-muted`), not palette names.
- **Never mutate the app's Vite singleton** (`Vite::useHotFile()` on the facade): use `Admin::vite()`, so the host application's assets are not affected.
- **Runtime values go through `Admin::runtimeConfig()`**, never baked in at build time. Read other packages' config with defaults (`config('kusikusicms.api.prefix', 'api/v1')`) so the shell renders without their providers; the admin tests load only `AdminServiceProvider`.
- **Session auth only.** Do not store tokens in `localStorage`/`sessionStorage`. Use `api.*` from `client.ts` for every request, never raw `fetch`, so CSRF, the envelope and the 401 handling stay consistent.
- **No third-party requests at runtime.** Icons are bundled (`icon.clientBundle.scan` + `@iconify-json/lucide`); add new icon sets as `@iconify-json/*` dev dependencies. No CDNs and no web fonts from external hosts.
- **Every store must be reset on logout.** Define stores as setup stores with JSON-serializable state; the reset plugin restores the initial snapshot. Do not keep user data outside Pinia (module-level variables) where it would survive a logout.
- **Redirects after login go through `safeRedirect()`** (internal paths only).
- Keep the catch-all route inside the prefix and last.

## Adding a page

1. Create `resources/js/cms/views/XxxView.vue`, rendering a `UDashboardPanel` with a `UDashboardNavbar` (see `DashboardView.vue`).
2. Add it to `routes` in `cms/index.ts` (path without a leading slash) with a `name` and `meta.title`.
3. Add or enable its entry in `navigation` in `cms/index.ts`. The menu is static for now: hiding entries for packages the server lacks (`useCapabilitiesStore().has(...)`) still has to be added to the layout.
4. Put API state in a Pinia setup store, using `api.*`: under `cms/stores/`, or `core/stores/` only if any admin needs it.
5. Add Vitest tests next to the code (`*.test.ts`), then `npm run build`.

## Tests

```bash
cd packages/admin && npm run test     # Vitest (jsdom): client, stores, router helpers
vendor/bin/phpunit --testsuite admin  # from the monorepo root: provider, routes, shell, publishing
```

`SpaShellTest` copies the committed build to the testbench `public/` to render the asset tags and deletes it afterwards. `TestCase` points `assets.hot_file` to a missing file, so the tests also pass while `npm run dev` runs; a test that replaces the whole `assets` array must set `hot_file` too.

`vite.config.ts` leaves `laravel-vite-plugin` out when `VITEST` is set, because the plugin throws outside a build when `CI` is set. Run `CI=1 npm run test` to test as GitHub Actions does.

## Quality gate

Root: `composer test`, `composer lint -- --test`, `composer audit` (nothing introduced by the change), `composer analyse -- --no-progress`. In `packages/admin`: `npm run test`, `npm run build` (includes `vue-tsc`) with no diff in `public/build`, and `npm audit --omit=dev`.

## Dependencies

- TypeScript is pinned to 6.x: `vue-tsc` (Volar) does not support TypeScript 7 yet. Dependabot ignores TypeScript major versions for this reason (`ignore` in the root `.github/dependabot.yml`). Revisit when `@volar/typescript` accepts `typescript@7`, and remove that rule in the same change.
- `@types/node` is a direct dev dependency because `vue-tsc` also checks `vite.config.ts`, which uses `node:url` and `process`. Without it, `npm run build` fails on a clean install.
- Node ≥ 22.12 (Vite 8 and Nuxt UI 4). CI uses Node 26.

## Commits

Conventional Commits with the `admin` scope, e.g. `feat(admin): add the entity tree`.
