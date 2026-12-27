# kusikusicms/admin

> **Read-only split.** This repository is automatically split from [`packages/admin`](https://github.com/kusikusicms/monorepo/tree/main/packages/admin) in the [kusikusicms/monorepo](https://github.com/kusikusicms/monorepo). Please open issues and pull requests in the monorepo; pull requests sent here are closed automatically.
> Install it with `composer require kusikusicms/admin`.

The KusikusiCMS admin is a single-page application (Vue 3 + [Nuxt UI](https://ui.nuxt.com)) for managing content. It is served by your Laravel application at `/admin` and talks to the [`kusikusicms/api`](https://github.com/kusikusicms/monorepo/tree/main/packages/api) JSON API. It ships **prebuilt**, so your application does not need Node to use it.

Status: sign-in and the **Content** section (browse, edit and create entities) work. The media and access screens come next, and so do moving, deleting and reordering entities.

- Namespace: `KusikusiCMS\Admin`
- Service provider: `KusikusiCMS\Admin\AdminServiceProvider` (auto-discovered)
- Requires: `kusikusicms/api` (and through it `kusikusicms/models`, `kusikusicms/acl`, Laravel Sanctum)

## How it works

```
Browser ──GET /admin/...──▶ Laravel: AdminController ──▶ Blade shell (app.blade.php)
                                                           ├─ window.KusikusiAdmin = {basePath, apiPrefix, csrfCookieUrl, appName}
                                                           └─ <script> tags of the published SPA build
SPA (Vue) ──fetch, session cookie + X-XSRF-TOKEN──▶ /api/v1/...  (kusikusicms/api)
```

1. **The shell.** Every URL under the admin prefix (`/admin`, `/admin/anything/else`) returns the same small HTML page. The SPA reads the URL and renders the page itself, so deep links and reloads work. The catch-all route only matches inside the prefix, so your own routes are never shadowed.
2. **Runtime configuration.** The SPA is built once, so values that depend on your app (admin prefix, API prefix, Sanctum prefix, app name) are printed by the shell in `window.KusikusiAdmin` and read at startup.
3. **Authentication.** The admin runs on the same domain as the API. It signs in with Sanctum's SPA cookie session (`GET /sanctum/csrf-cookie`, then `POST /api/v1/auth/session`), so no token is ever stored in the browser. Every request after that is authorized by the API (`kusikusicms/acl` policies).
4. **State.** [Pinia](https://pinia.vuejs.org) stores hold the signed-in user (`auth`) and what the server offers (`capabilities`, from `GET /api/v1/capabilities`). On sign-out every store is reset, so no data of the previous user stays in memory.

## Installation

The admin needs the API with SPA cookie authentication. If you have not set it up yet, follow the [api installation guide](https://github.com/kusikusicms/monorepo/tree/main/packages/api/docs/installation.md): it covers the `HasApiTokens` trait on your `User` model and the Sanctum and permission migrations. Create a first admin user with `php artisan k:acl:create-admin` from `kusikusicms/acl`.

```bash
composer require kusikusicms/admin
php artisan vendor:publish --tag=kusikusicms-admin-assets
```

Then open `https://your-app.test/admin` and sign in.

The assets are copied to `public/vendor/kusikusicms-admin`. They are also tagged `laravel-assets`, which Laravel republishes with `--force` after every `composer update` (the `post-update-cmd` script of a standard Laravel app), so they stay in sync with the installed version. If you open `/admin` before publishing, a page tells you the command to run.

### Sanctum settings

The admin's domain must count as "stateful" for Sanctum. On a single domain this works out of the box, because Sanctum's default list includes your `APP_URL` host. Otherwise set the list in `.env` (with the port in development). It replaces the default, so include the `APP_URL` host too:

```dotenv
SANCTUM_STATEFUL_DOMAINS=localhost:8000,sandbox.test,admin.example.com
```

If sign-in fails, the error shown on the login page comes from the API. The [authentication troubleshooting table](https://github.com/kusikusicms/monorepo/tree/main/packages/api/docs/authentication.md#troubleshooting) explains each one.

## Content

**Content** opens the entity with id `home` and model `Home`: its editor, and a table of the entities inside it. Open one to get its **Edit** and **Children** tabs.

- **The admin requires that entity.** Without it, Content shows an error and the rest of the admin keeps working. New projects made with `kusikusicms/starter` already have it. In other projects create it once, in a seeder or in tinker:

  ```php
  Entity::create(['id' => 'home', 'model' => 'Home'])->createContents(['title' => 'Home']);
  ```

- **Only the tree under `home` appears here.** Other root entities (for example `categories`) are not listed: each gets its own section, see [Adding a section for another root](#adding-a-section-for-another-root).
- **Fields, labels, languages and which models can be created inside each one** come from `config/kusikusicms/models.php` (`definitions`, `default_fields`, `languages`). See the [models configuration](https://github.com/kusikusicms/monorepo/tree/main/packages/models/docs/configuration.md). A stored field that is missing from the definition is still shown, so it can be edited.
- **New entities are drafts.** Turn on **Published** to make them public between their dates, which are in the browser's time zone.
- **Saving sends only what changed**, in every language at once. If two people change the same field, the last one to save wins.
- **Permissions** come from `kusikusicms/acl`. Users who may not view `home` get a list of the entities under it that they may view.

## Configuration

Publish the config with `php artisan vendor:publish --tag=kusikusicms-admin-config` to get `config/kusikusicms/admin.php`:

| Key | Default | Purpose |
|---|---|---|
| `routes.enabled` | `true` | Set to `false` to not register the admin routes |
| `routes.prefix` | `admin` | URL prefix of the admin. The SPA follows it automatically |
| `routes.middleware` | `['web']` | Middleware of the shell routes. The shell carries no data, so authentication is not needed here |
| `assets.*` | the generic admin | Which compiled SPA the shell loads. Only for packages that ship their own admin, see [Building a specialized admin](#building-a-specialized-admin) |

The API prefix is read from `kusikusicms.api.prefix` and the CSRF cookie URL from `sanctum.prefix`.

## Customizing the look

The SPA uses Nuxt UI, which is built on Tailwind CSS v4 and [Reka UI](https://reka-ui.com). The look is controlled by design tokens:

- **Colors:** the `brand-*` palettes in `resources/css/app.css`. `ui.colors` in `vite.config.ts` maps each Nuxt UI alias (`primary`, `secondary`, `success`, `info`, `warning`, `error`, `neutral`) to one of them. Shade 500 is used in the light theme and 400 in the dark theme, except `secondary`, `success`, `warning`, `error` and muted text, which use 300 in dark so they stay readable (see the `.dark` block).
- **Colors of a single theme:** override the `--ui-*` variables in `app.css`, under `:root, .light { ... }` for light and `.dark { ... }` (placed after it) for dark. A variable set for light must also be set in `.dark`, even to keep its default value, because `:root` matches in both themes and overrides the dark values of Nuxt UI. A variable set only in `.dark` does not affect light.
- **Fonts, radius, other tokens:** `resources/css/app.css`.

Changing the look requires rebuilding the SPA (see Development). It is not configurable from a published application.

## Development

The SPA sources live in this package (`resources/js`, `resources/css`, `resources/images`). The build output (`public/build`) is committed because it ships with the package.

```bash
cd packages/admin
npm install
npm run dev        # Vite dev server with hot module replacement
npm run test       # Vitest unit tests (CI=1 npm run test to run them as CI does)
npm run build      # type-check (vue-tsc) and build into public/build
```

While `npm run dev` runs, it writes `packages/admin/public/hot`. The shell sees that file and loads the assets from the dev server instead of the published build. The sandbox app installs this package through a symlink, so start the sandbox (`cd apps/sandbox && php artisan serve`) and open `http://localhost:8000/admin` or `http://sandbox.test/` if running it using Herd.

**Always run `npm ci && npm run build` and commit `public/build` with your source changes.** CI rebuilds it and fails if it differs from the committed one. `npm ci` matters: the output depends on the exact installed versions and folders, so a `node_modules` made by pnpm or Yarn, or older than `package-lock.json`, gives a different build. Stop `npm run dev` first, because `npm ci` replaces `node_modules`.

Source layout:

| Path | Purpose |
|---|---|
| `resources/js/app.ts` | Entry point: assembles the core, the CMS module and the logo |
| `resources/js/cms/` | The generic CMS module: `index.ts` lists its pages and menu entries, `views/` holds the pages, `components/` their parts and `stores/` their state |
| `resources/js/cms/entityTree.ts` | `entityTreeRoute()`: a section that manages the tree under one root entity |
| `resources/js/core/` | What any admin needs. It never imports files outside itself (`boundary.test.ts` checks it) |
| `resources/js/core/createAdminApp.ts` | Creates the app from a list of modules, with Pinia, the router and Nuxt UI |
| `resources/js/core/module.ts` | The `AdminModule` contract: `routes` and `navigation` |
| `resources/js/core/config.ts` | Reads `window.KusikusiAdmin` |
| `resources/js/core/api/client.ts` | `fetch` wrapper: session cookie, `X-XSRF-TOKEN`, error envelope (`ApiError`), 419 retry, 401 handler |
| `resources/js/core/stores/` | Pinia stores (`auth`, `capabilities`) and the reset plugin |
| `resources/js/core/router.ts` | The login route and guard, around the modules' pages. Pages are private unless `meta.public` |
| `resources/js/core/layouts/`, `core/views/` | The dashboard layout and the login page |

To add a page to the generic admin, create it in `cms/views/` and add its route and menu entry to `cms/index.ts`.

### Adding a section for another root

Content is one use of a reusable page. To manage another root entity, add a route and a menu entry to the module:

```ts
import { entityTreeRoute } from './entityTree'

routes: [
    entityTreeRoute({
        path: 'categories',
        name: 'categories',
        title: 'Categories',
        root: { id: 'categories', model: 'Categories' },
    }),
],
navigation: [{ label: 'Categories', icon: 'i-lucide-tags', to: { name: 'categories' } }],
```

### Building a specialized admin

A product with its own screens (for example, an admin for publishing comics) can reuse the core and this package's Laravel side, and replace only the compiled SPA. One installation serves one admin.

The SPA needs its own entry file, which chooses the modules:

```ts
import '../css/app.css'
import { createAdminApp } from '<path to packages/admin>/resources/js/core/createAdminApp'
import { cmsModule } from '<path to packages/admin>/resources/js/cms' // optional: keep the generic screens
import { comicsModule } from './comics'
import logo from '../images/logo.svg'

createAdminApp({ modules: [cmsModule, comicsModule], logo }).mount('#app')
```

A module is an object with `routes` (paths without a leading slash) and `navigation` (sidebar entries). Exactly one module must provide the home page, the route with path `''`; `cmsModule` does.

The product's Laravel package then points the shell to its build, in its service provider. It also publishes that build itself:

```php
public function register(): void
{
    config()->set('kusikusicms.admin.assets', [
        'entry_point' => 'resources/js/app.ts',
        'build_directory' => 'vendor/acme-comics',
        'hot_file' => dirname(__DIR__).'/public/hot',
        'publish_tag' => 'acme-comics-assets',
    ]);
}
```

The SPA sources are not part of the installed Composer package, so for now a specialized admin has to be built inside the monorepo.

PHP tests run from the monorepo root with `vendor/bin/phpunit --testsuite admin`.

## License

MIT. See [LICENSE](LICENSE).
