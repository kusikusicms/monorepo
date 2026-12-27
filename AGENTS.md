# AGENTS.md — Project‑specific guidelines for coding agents

Updated: 2026-10-10 (local)

This document describes how autonomous coding agents should operate in this repository. It provides context, constraints, commands, file layout, and quality gates so agents can make safe, effective changes with minimal human intervention.

---

## 1) Project overview

- Name: KusiKusi CMS (monorepo)
- Language/stack: PHP (Laravel ecosystem), Composer packages, Blade templates, Node tooling for frontend assets.
- Monorepo layout:
  - `apps/` — Application(s) built with/around the packages.
    - `apps/sandbox/` — Development Laravel app wired to the local `packages/*` through symlinked path repositories.
    - `apps/starter/` — Clean end-user template (`kusikusicms/starter`), installs the packages from Packagist; do not add path repositories here.
  - `packages/` — Reusable packages for the CMS (`models`, `routes`, `media`, `admin`, `acl`, `api`).
    - `packages/models/` — Core models and domain entities (e.g., `Entity`), events, collections, etc.
    - `packages/routes/` — Run-time entity routes (`EntityRoute`, `RouteManager`), the catch-all fallback route and the install command.
    - `packages/acl/` — Entity permissions on `spatie/laravel-permission` (policy, opt-in write guard, `whereUserCan()`, `k:acl:*` commands). Has its own `packages/acl/AGENTS.md`.
    - `packages/api/` — Versioned JSON API (`/api/v1`): Sanctum token and SPA cookie auth, entity endpoints, error envelope, pagination, capabilities and extension hooks. Has its own `packages/api/AGENTS.md`.
    - `packages/admin/` — Admin SPA (Vue 3 + Nuxt UI v4 + Pinia) served at `/admin`, a pure client of `api`. Has its own Node project and its own `packages/admin/AGENTS.md`.
  - Root files: `README.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`, `composer.json`, `package.json`, etc.
  - `monorepo.json` — source of truth for which projects (packages and apps) are split to read-only repositories (`split`) and published to Packagist on release (`publish`), and for the Laravel major (`laravelMajor`, currently 13) the versions are locked to. Do not hardcode project lists in workflows; read this file.
  - `docs/repository-setup.md` — checklist of GitHub/Packagist settings that live outside the repository.

Primary domain concepts visible in recent work:
- `Entity` model and related domain events (`EntityCreating`, `EntitySaving`, `EntityDeleted`, etc.).
- `EntityCollection` support utilities.
- `EntityBuilder` (`packages/models/src/Builders/`): a custom Eloquent builder holding all the Entity query filters (`childrenOf`, `descendantsOf`, `relatedBy`, `withContents`, `orderByContent`, ...). Design decisions:
  - `Entity` registers it with `#[UseEloquentBuilder(EntityBuilder::class)]`; the old `scopeXxx` model methods were removed (deliberate break, kept on 13.x as the version is not yet used in any project).
  - The builder is split into traits in `Builders/Concerns/` (`FiltersHierarchy`, `FiltersRelations`, `FiltersContents`); it stays one class so subclasses just extend `EntityBuilder`.
  - `lastUsedLang` lives on the builder (per query), not on the model. Use `$this->getModel()` instead of `Entity::` inside the builder.
  - Subclasses add filters with normal `scopeXxx` model methods (resolved via `Builder::__call`), but must override built-in filters by extending `EntityBuilder` (a model scope with a builder method's name is ignored). A subclass with its own builder must extend `EntityBuilder`.
  - Keep the `@method static` / `@property` PHPDoc on `Entity` in sync with the builder methods (needed for Larastan).
- Model definitions (`packages/models/src/Support/ModelDefinitions.php`): the label, content fields and allowed children of each model, plus the content languages, come from `kusikusicms.models` (`definitions`, `default_fields`, `languages`). Design decisions:
  - They live in config, not in model classes, because entities are often handled as the base `Entity` with only a model name.
  - They are descriptive, for editors: nothing validates writes against them. Models without a definition get the default fields.
  - `api` serves them at `GET /models`.
- `EntityContent` events: `EntityContent` maps `creating/created/updating/updated/saving/saved/deleting/deleted` to `EntityContent*` events in `packages/models/src/Events/` (payload `public EntityContent $content`). Design decisions:
  - `Entity::createContents()` no longer uses a bulk `upsert()`. It runs `EntityContent::updateOrCreate()` per field inside `DB::transaction()`, so events fire for every write path and a throwing listener rolls back the whole call. It keeps its signature and returns the number of fields saved.
  - Mass query writes (`where()->update()`, `upsert()`) still skip model events; do not use them in package code for contents that other packages (e.g. `routes`) need to observe.
- `routes` package (`packages/routes`, `KusikusiCMS\Routes`): `entities_routes` stores run-time paths per entity and language (`RouteKind`: `primary`, `alias`, `permanent-redirect`, `temporary-redirect`). Design decisions:
  - Syncing is synchronous: thin listeners call the `RouteManager` singleton. `plan()` (read-only, throws `RoutePathConflictException`) runs on `EntityContentSaving`/`EntitySaving`; `apply()` (transaction) runs on `EntityContentSaved`/`EntityContentDeleted`/`EntitySaved`. A conflict therefore aborts the content or parent write.
  - Event order: the custom `EntitySaved` event fires before `EntityObserver::saved` refreshes `entities_relations`, so `PathBuilder` walks `parent_entity_id` and never the ancestor relations.
  - Query macro and relation: `EntityBuilder` gets `withRoute($lang)` (an `afterQuery` loading the primary paths in one extra query, so it never changes the selected columns; accepts a string or `['lang' => ...]`). `withRoutes()` was removed: use the standard `with('routes')`, a `hasMany` to `EntityRoute` registered on `Entity` with `Entity::resolveRelationUsing()` (the models package cannot depend on routes; subclasses inherit it). `withRoute` lives in the real class `EntityRouteQueries` (each public method returns the closure) and is mixed in with `EntityBuilder::mixin()` for go-to-definition; `packages/routes/stubs/ide-helper.php` (not autoloaded, outside PHPStan paths) declares `@method`/`@property`/`@mixin` docblocks for the IDE. Both are registered by `EntityRouteMacros::register()` in `RoutesServiceProvider::boot()`. Global macros are shared by all builders, so `withRoute` throws `LogicException` on non-Entity queries. The `route` attribute is synced with `syncOriginalAttribute()` so the entity is not dirty and `save()` never writes it.
  - Paths are globally unique (unique `path` index): one language owns `/`, other language roots use explicit slugs (`/es`). Other entities' old redirects are reclaimed, not conflicts. One site per database in 13.x (`domains` reads the first entry).
  - The configured root entity needs no slug content: in the domain `lang` a missing slug counts as empty (`PathBuilder::isDefaultRoot()`), so it always gets `/`. `SyncEntityRoutes` syncs it on `EntitySaved` when created or when `model`/`view` change, and the install command syncs an existing root. Deleting its slug keeps `/`. Other languages need an explicit slug.
  - Slug changes demote the old primary to `permanent-redirect` (or promote an own redirect back) and cascade to all descendants; a parent move re-syncs every language; `model`/`view` changes refresh the denormalized `entity_model`/`entity_view`.
  - The catch-all is a named fallback route (`kusikusicms.routes.catch-all`), so app routes always win; `catch_all.enabled=false` disables it. `RoutesController` parses `{path, format}` with `ParsedPath`, redirects 301/302 keeping format and query, 404s via `abort()`, and calls the configured host controller.
  - The host controller (published `App\Http\Controllers\WebsiteController`) extends the abstract `EntityRouteController`, whose `handle()` calls the public method named `Str::camel(model)` with `(Request, ResolvedRoute)` or `fallback()` (404). Views follow `{format}.{view}` (`ResolvedRoute::viewName()`).
  - `kusikusicms:routes:install` (alias `k:routes:install`) rewrites the `domains` lines of the package config with the answers; keep the `env('KUSIKUSICMS_DOMAIN', ...)`, `'root_entity_id' =>` and `env('KUSIKUSICMS_LANG', ...)` lines in `config/routes.php` (the command throws if they no longer match).
- `acl` package (`packages/acl`, `KusikusiCMS\Acl`): who may view/create/update/delete entities, with Spatie v8 wildcard permissions named `entities.{action}.{entityId}.{scope}` (`self`, `children`, `descendants`). **Read `packages/acl/AGENTS.md` before changing it.** Key decisions:
  - Enforcement is `EntityPolicy` (registered with `Gate::policy`) plus an opt-in, HTTP-only event guard (`KUSIKUSICMS_ACL_GUARD`, bypass with `Acl::withoutAuthorization()`); seeders, queues and console are never blocked.
  - `create` is checked on the parent. The `guest` role (`kusikusicms.acl.guest_role`) applies to everyone, signed in or not.
  - Single checks build candidate names from the tree and use Spatie's `checkPermissionTo()`; `whereUserCan()` parses permission names into SQL. Both must agree (tested).
  - No role commands: in the CLI roles use Spatie's `permission:*` commands; `k:acl:install --admin-role=admin` seeds the manage permission and an admin role.
  - With `api` installed, acl contributes `can` flags, `whereUserCan('view')` on lists, `GET /me/permissions` (with `can_manage_access`) and handlers for `KusikusiCMS\Routes\Abilities` (from `src/Api/`). `PermissionResolver::primeAncestors()`/`batch()` keep the flags at a constant query count.
  - Access management (roles CRUD, structured role permissions `{action, entity_id, scope}`, user search and user roles, the per-entity access view `GET /entities/{id}/permissions`) requires the Spatie permission `kusikusicms.acl.manage` through the `KusikusiCMS\Acl\Abilities` Gate abilities. The logic lives in `Actions\*` and `Services\{ManagerGuard,EntityAccessInspector}` (usable without api); writes refuse to remove the last manager (409 `last_manager`) and to rename, delete or assign the guest role, and clear both permission caches. The access view must agree with `EntityPolicy` (tested).
- `api` package (`packages/api`, `KusikusiCMS\Api`): the JSON API. **Read `packages/api/AGENTS.md` before changing it.** Key decisions:
  - `api` holds the plumbing and the entity endpoints (models stays HTTP-free); it requires `models` and `acl`. Domain packages (`acl`, `routes`) contribute endpoints, resource fields (`EntityResource::extend($fields, $prepare)`), query modifiers (`EntityQuery::extend()`) and capabilities only when `api` is installed (`class_exists` + their `api.enabled` config); they only `suggest` it and keep that code in `src/Api/`.
  - Authorization is always `Gate`: acl's `EntityPolicy`, or ability constants owned by the package (`KusikusiCMS\Routes\Abilities`) whose handlers acl registers. A `Gate::after` denies unhandled `kusikusicms.*`/Entity writes by default (`authorization.unhandled`). Business invariants stay in services (e.g. `RouteManager`), mapped to 409 with `ApiErrorRenderer::map()`.
  - Auth: Sanctum personal access tokens (`/auth/login`) and SPA cookie sessions (`/auth/session`, Sanctum stateful middleware prepended to the API group when `auth.spa.enabled`) share `AttemptLogin` (throttle, user provider); logout detects the mode with `TransientToken`.
  - Errors under the prefix are `{message, code, errors?}`; lists are length-aware paginated (`per_page` capped). Writes go through `save()`/`createContents()` in transactions (entity before contents) so model events fire.
- `admin` package (`packages/admin`, `KusikusiCMS\Admin`): the admin SPA. **Read `packages/admin/AGENTS.md` before changing it.** Key decisions:
  - UI kit: Nuxt UI v4 in plain Vue + Vite (built on Reka UI and Tailwind v4), chosen over Ionic for its desktop admin components (dashboard layout, table, tree, forms) and token-based theming. State in Pinia setup stores.
  - Delivery: the SPA is built into `packages/admin/public/build`, which is **committed** (Composer installs the split repo, so users need no Node) and published to `public/vendor/kusikusicms-admin` (tags `kusikusicms-admin-assets` and `laravel-assets`). CI rebuilds it and fails on a diff.
  - Every URL under the admin prefix returns one Blade shell (catch-all route) with `window.KusikusiAdmin` runtime config (`Admin::runtimeConfig()`) and asset tags from a dedicated Vite instance (`Admin::vite()`), which uses the package's `public/hot` while `npm run dev` runs.
  - The SPA is a pure API client: same-domain Sanctum cookie session, no tokens in the browser, every authorization in the API. The package requires `api`.
  - Structure: `resources/js/core` (login, API client, router guard, layout) is reusable and never imports outside itself; screens come from modules (`AdminModule`: `routes` + `navigation`) combined by `createAdminApp()`. The generic CMS is `resources/js/cms`. Specialized admins (planned: comics, museums) ship their own prebuilt SPA made from the core and point the Laravel shell to it with `kusikusicms.admin.assets`.
  - The Content section starts at the entity with id `home` and model `Home` and never lists other root entities: each root gets its own section (`entityTreeRoute()`). The starter's `HomeSeeder` creates `home` in new projects; the sandbox's `SampleContentSeeder` seeds a bilingual site plus a `categories` root. Seeders that create entities must keep model events on (no `WithoutModelEvents`, which also mutes the seeders they call).
  - Its Node project (`packages/admin/package.json`, own lock file) is separate from the root tooling `package.json`.
- MVC via Laravel: Controllers under `apps/sandbox/app/Http/Controllers/`, views under `apps/sandbox/resources/views/`.

---

## 2) Objectives for agents

- Implement requested features/fixes with minimal disruption to public APIs in `packages/`.
- Preserve Laravel conventions and PSR standards.
- Maintain testability and, if possible, backward compatibility in package code.
- Add or update documentation/comments where behavior is non‑obvious.

---

## 3) Hard constraints (do not violate)

- Do not edit files under `vendor/` or generated artifacts.
- Do not introduce breaking changes to public classes/functions in `packages/` unless explicitly approved by the user.
- Follow PSR-12 coding style and Laravel naming/location conventions.
- Keep business logic inside packages; keep app-specific glue in `apps/sandbox/` unless instructed otherwise.
- Do not commit secrets or environment-specific credentials; `.env` values must be documented, not committed. Workflow secrets (`SPLIT_TOKEN`, `RELEASE_APP_ID`, `RELEASE_APP_PRIVATE_KEY`, `PACKAGIST_*`) are configured in GitHub only.
- Keep database migrations idempotent and backward compatible when possible.
- Respect domain events: if changing `Entity` lifecycle, confirm correct event dispatch order and payload.

---

## 4) Common commands

PHP/Composer:
- Install deps (repo root): `composer install`
- Code style: `composer lint` (Pint); CI runs `composer lint -- --test`
- Static analysis: `composer analyse` (Larastan/PHPStan level 5, `phpstan.neon` + `phpstan-baseline.neon`). New code must not add errors; do not grow the baseline. Larastan boots its analysis app from the root `testbench.yaml`: list there any package provider that registers views, so namespaced view names (`kusikusicms-admin::app`) satisfy Larastan's `view-string` check (run `vendor/bin/phpstan clear-result-cache` after changing it).
- Tests for all packages: `composer test`
- Dependency audit: `composer audit` and `npm audit --omit=dev`. The apps have their own lock files, also audited by `audit.yml`: `composer audit --locked --working-dir=apps/sandbox` and `--working-dir=apps/starter`. Without `--locked` Composer audits the installed `vendor`, which can be older than the lock file (then run `composer install`). Fix advisories with a targeted `composer update <packages> --with-dependencies` in the root and both apps.
- Validate a composer file: `composer validate --strict --no-check-lock --no-check-publish --working-dir=<dir>`

Laravel app (in `apps/sandbox/`):
- Migrate DB: `php artisan migrate`
- Serve app: `php artisan serve`

Node:
- Install deps (root, also installs the husky git hook): `npm install`
- Check a commit message: `echo "feat(models): x" | npx commitlint`
- Check a range: `npx commitlint --from origin/main --to HEAD`
- Release preview (needs the right branch/remote state): `npx semantic-release --dry-run --no-ci`
- Assets in apps (when working on them): `npm run build`, `npm run dev`
- Admin SPA (in `packages/admin/`): `npm install`, `npm run dev`, `npm run test`, `npm run build` (then commit `public/build`), `npm audit --omit=dev`

Note: Paths may require `cd apps/sandbox` before artisan commands.

---

## 5) Repository conventions

- PHP version: follow `composer.json` `php` constraint.
- Namespaces: match folder structure (PSR-4). For packages under `packages/*`, ensure `composer.json` `autoload` maps are honored.
- Events: Classes under `packages/models/src/Events/` represent domain lifecycle hooks. Prefer dispatching them via Laravel’s model/events system rather than manual calls.
- Collections: Domain-specific collections (e.g., `EntityCollection`) should extend Laravel collections appropriately and be type-safe where possible.
- Controllers/Views: App-layer endpoints live under `apps/sandbox/app/Http/Controllers` with Blade views under `apps/sandbox/resources/views`.

---

## 6) Decision process for changes (agent playbook)

1. Clarify scope
   - Restate the task in your own words.
   - Identify which layer(s) are affected: package domain, app glue, views, migrations.
2. Locate relevant code
   - Search for symbols/terms (e.g., `Entity`, `EntityController`, specific event names).
3. Propose minimal design
   - Choose the narrowest change that satisfies requirements.
   - Prefer extension points (events, service classes) over editing core logic when possible.
4. Implement with tests (when feasible)
   - For package changes, add/update unit tests under the corresponding package tests directory if present.
   - For app changes, consider feature tests in the app if a testing skeleton exists.
5. Validate locally
   - `composer install`, run tests, smoke test the dev app if changes affect runtime behavior.
   - **Quality gate (mandatory for every plan):** before a plan is considered done, the changes must pass the tests, including the package unit tests and mono repo unit tests (`composer test`), and the monorepo must pass `composer lint -- --test` and `composer analyse -- --no-progress`. Also run `composer audit`: it must not report anything the changes introduced. Report advisories that were already on `main` to the user instead of fixing them in the same change; they get their own dependency update PR. Include these checks as a final step of every plan and fix any failure caused by the changes.
6. Document
   - Update `README.md` (or package-level docs) if public behavior changes.
   - Update `AGENTS.md` with the new design decisions and implementation details.
   - Any change to the API endpoints (routes, parameters, request bodies or responses), in `api` or contributed by another package, must also update the Insomnia collection, `packages/api/docs/insomnia.json`.
   - Add inline PHPDoc for new/complex methods.

---

## 7) Coding standards and patterns

- Style: PSR-12, Laravel conventions (snake_case DB columns, StudlyCase models, etc.).
- Null/edge handling: Avoid fatal errors; prefer early returns and clear exceptions for invalid state.
- Collections: Prefer immutable-like patterns where possible; avoid surprising side effects.
- Events: Dispatch correct events during create/update/delete/restore lifecycles in expected order.
- Error handling: Throw domain-appropriate exceptions in packages; translate to HTTP responses at controller level.
- Dependency injection: Use Laravel’s container for services; avoid new-ing concrete classes in controllers.

---

## 8) File/location guidance

- New domain classes (entities, value objects, services): place under relevant package, e.g., `packages/models/src/` with proper namespace.
- New events: `packages/models/src/Events/`.
- New Artisan commands: `packages/models/src/Console/`, registered in `ModelsServiceProvider::boot()` inside the `runningInConsole()` block. Document them in `packages/models/README.md` under "Artisan commands" (e.g., `kusikusicms:make:model`, alias `k:make:model`).
- App controllers: `apps/sandbox/app/Http/Controllers/`.
- Blade views: `apps/sandbox/resources/views/`.
- Config published to app: under `apps/sandbox/config/` if required.
- Database migrations (for the app): `apps/sandbox/database/migrations/`.

---

## 9) Backward compatibility checklist (packages)

Before changing classes under `packages/`:
- Public API unchanged? If changed, document the migration in the README and the PR (the changelog is generated at release time).
- Events still dispatched with same payloads and order?
- Default behavior preserved for existing consumers?
- Are there deprecation paths where possible?

---

## 10) Testing guidance

- Prefer unit tests for package logic; feature tests for app integration.
- Use Laravel’s testing helpers if the app tests are available.
- Keep tests deterministic; avoid relying on external services.
- Name tests to reflect behavior (Given_When_Then style acceptable).

---

## 11) Performance and security

- Avoid N+1 queries in controllers and domain services; use eager loading.
- Validate user input at controller/form request level.
- Sanitize output in Blade via escaped output unless explicit HTML intended.
- Do not log secrets; redact sensitive fields.

---

## 12) Git and documentation

- Commit messages: Conventional Commits are **enforced** (commitlint via the husky `commit-msg` hook and in CI). Format `type(scope): description`.
  - Types: `feat`, `fix`, `perf`, `docs`, `style`, `refactor`, `test`, `build`, `ci`, `chore`, `revert`.
  - Scopes (required): `models`, `routes`, `media`, `admin`, `acl`, `api`, `sandbox`, `starter`, `monorepo`, `ci`, `deps`, `deps-dev`, `release`. Use the app or package name when the change is limited to it.
- Pull request titles follow the same format (validated in CI). PRs are squash-merged; the PR title becomes the commit on `main`.
- `CHANGELOG.md` is generated by semantic-release when a release runs. **Do not edit it by hand** and do not add changelog entries in PRs; write a clear Conventional Commit title instead, since it feeds the changelog.
- Keep `README.md` instructions accurate if setup steps change. Package and app READMEs keep their "read-only split" notice.

### Releases, splits and publishing

- Releases are manual (`.github/workflows/release.yml`, `workflow_dispatch`, optional `dry_run`). Agents must never trigger or emulate a release or create tags.
- Versions follow Laravel: `13.x.y`. `feat` → minor, `fix`/`perf` → patch, breaking (`!`/`BREAKING CHANGE`) → minor only. `.github/release/guard-major.cjs` aborts a release whose major differs from `laravelMajor` in `monorepo.json`.
- Every push to `main` splits projects with `split: true` (`.github/workflows/split.yml`). Releases tag only projects with `publish: true`.
- Other workflows: `ci.yml` (validate, Pint, Larastan, package tests, sandbox tests, starter smoke test), `commitlint.yml`, `pr-title.yml`, `security.yml` (dependency review, CodeQL for actions, OpenSSF Scorecard), `audit.yml` (below). Dependabot is configured in `.github/dependabot.yml`; its `*-security` groups put all security fixes of an ecosystem in one PR.
- Dependency audits are **not** part of the PR checks; do not add them back to `ci.yml`. Their result depends on the advisories known that day, so one new advisory would fail every open PR, even those fixing part of it. Design:
  - PRs: `dependency-review` fails only for vulnerabilities the PR adds (`moderate` or higher).
  - `main`: `audit.yml` audits all Composer and npm lock files on push and daily. A failure means `main` needs a dependency update.
  - Releases: `release.yml` calls `audit.yml` and stops if it fails. `ignore_audit` overrides it for an advisory without a fix; dry runs are not blocked.
  - The starter smoke test sets `policy.advisories.block=false` in its temporary `composer.ci.json`, since `composer update` otherwise refuses versions with advisories.
- `dependabot-lockfile.yml` auto-regenerates `package-lock.json` on Dependabot's npm pull requests, working around a `dependabot-core` bug that otherwise leaves the lock file out of sync and fails `commitlint`/`CI` with `npm ci`'s EUSAGE error. It runs on `pull_request` (never `pull_request_target`, which CodeQL flags when PR code is checked out) and reads the App credentials from the **Dependabot** secrets store, since `pull_request` runs triggered by `dependabot[bot]` get no Actions secrets. Never interpolate PR-controlled values (`head_ref`, titles, etc.) directly into `run:` scripts; pass them via `env:`.
- Split repositories are read-only: `packages/*/.github/workflows/close-pull-request.yml` and `apps/starter/.github/workflows/close-pull-request.yml` close PRs there. Do not add other workflows under those folders unless they should ship to the split repository.

---

## 13) Agent guardrails and etiquette

- If requirements are ambiguous or risky (e.g., potential breaking changes), ask for clarification.
- Knowledge Graph: Consult `graphify-out/GRAPH_REPORT.md` or query `graphify-out/graph.json` for component relationships if these files exist
  and dependency blast radiuses before modifying core models or lifecycle events.
- Prefer minimal diff; avoid mass auto-formatting unrelated code.
- Preserve existing license headers and file docblocks.
- When touching critical files (e.g., `packages/models/src/Entity.php`), double-check event flows and collection types.

---

## 14) Quick reference: frequently touched files

- `packages/models/src/Entity.php` — Core entity model; changes may affect multiple events and collections.
- `packages/models/src/Support/EntityCollection.php` — Collection semantics for entities.
- `packages/models/src/Events/*.php` — Lifecycle events.
- `apps/sandbox/app/Http/Controllers/EntityController.php` — App-level endpoints for entities.
- `apps/sandbox/resources/views/entity-show.blade.php` — Rendering layer for entity details.

---

## 15) Ready-to-use task templates

- Add a new small feature to `Entity`:
  1) Locate method/area in `Entity.php`.
  2) Add minimal code; ensure related events still make sense.
  3) Update PHPDoc and, if applicable, tests.

- Add controller action + view in the dev app:
  1) Add method in `EntityController.php`.
  2) Create/update Blade view under `resources/views/`.
  3) Wire route (if routes file is present in the app).

- Introduce a new event:
  1) Create event class under `packages/.../Events/`.
  2) Dispatch it at the correct lifecycle point.
  3) Document purpose and payload.

---

## 16) Assumptions and unknowns

- Exact PHP version, test framework setup, and code style scripts depend on `composer.json`. If missing, ask the user before adding tooling.
- If no tests exist, propose a minimal testing plan before adding new test frameworks.

---

End of AGENTS.md
