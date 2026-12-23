# kusikusicms/admin

> **Read-only split.** This repository is automatically split from [`packages/admin`](https://github.com/kusikusicms/monorepo/tree/main/packages/admin) in the [kusikusicms/monorepo](https://github.com/kusikusicms/monorepo). Please open issues and pull requests in the monorepo; pull requests sent here are closed automatically.
> Install it with `composer require kusikusicms/admin`.

The KusikusiCMS admin is a single-page application (Vue 3 + [Nuxt UI](https://ui.nuxt.com)) for managing content. It is served by your Laravel application at `/admin` and talks to the [`kusikusicms/api`](https://github.com/kusikusicms/monorepo/tree/main/packages/api) JSON API. It ships **prebuilt**, so your application does not need Node to use it.

Status: foundation. Sign-in, sign-out and the dashboard layout work. The content, media and access screens come next.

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

The admin's domain must count as "stateful" for Sanctum. On a single domain this works out of the box, because Sanctum adds your `APP_URL` host. Otherwise list the host (with the port in development) in `.env`:

```dotenv
SANCTUM_STATEFUL_DOMAINS=localhost:8000,sandbox.test,admin.example.com
```

If sign-in fails, the error shown on the login page comes from the API. The [authentication troubleshooting table](https://github.com/kusikusicms/monorepo/tree/main/packages/api/docs/authentication.md#troubleshooting) explains each one.

## Configuration

Publish the config with `php artisan vendor:publish --tag=kusikusicms-admin-config` to get `config/kusikusicms/admin.php`:

| Key | Default | Purpose |
|---|---|---|
| `routes.enabled` | `true` | Set to `false` to not register the admin routes |
| `routes.prefix` | `admin` | URL prefix of the admin. The SPA follows it automatically |
| `routes.middleware` | `['web']` | Middleware of the shell routes. The shell carries no data, so authentication is not needed here |

The API prefix is read from `kusikusicms.api.prefix` and the CSRF cookie URL from `sanctum.prefix`.

## Customizing the look

The SPA uses Nuxt UI, which is built on Tailwind CSS v4 and [Reka UI](https://reka-ui.com). The look is controlled by design tokens:

- **Colors:** `ui.colors` in `vite.config.ts` maps the `primary` and `neutral` aliases to Tailwind palettes (currently `emerald` and `slate`).
- **Fonts, radius, other tokens:** `resources/css/app.css`.

Changing the look requires rebuilding the SPA (see Development). It is not configurable from a published application.

## Development

The SPA sources live in this package (`resources/js`, `resources/css`). The build output (`public/build`) is committed because it ships with the package.

```bash
cd packages/admin
npm install
npm run dev        # Vite dev server with hot module replacement
npm run test       # Vitest unit tests
npm run build      # type-check (vue-tsc) and build into public/build
```

While `npm run dev` runs, it writes `packages/admin/public/hot`. The shell sees that file and loads the assets from the dev server instead of the published build. The sandbox app installs this package through a symlink, so start the sandbox (`cd apps/sandbox && php artisan serve`) and open `http://localhost:8000/admin` or `http://sandbox.test/` if running it using Herd.

**Always run `npm run build` and commit `public/build` with your source changes.** CI rebuilds it and fails if it differs from the committed one.

Source layout:

| Path | Purpose |
|---|---|
| `resources/js/app.ts` | Entry point: creates the app with Pinia, the router and Nuxt UI |
| `resources/js/config.ts` | Reads `window.KusikusiAdmin` |
| `resources/js/api/client.ts` | `fetch` wrapper: session cookie, `X-XSRF-TOKEN`, error envelope (`ApiError`), 419 retry, 401 handler |
| `resources/js/stores/` | Pinia stores (`auth`, `capabilities`) and the reset plugin |
| `resources/js/router.ts` | Routes and the login guard. Pages are private unless `meta.public` |
| `resources/js/layouts/`, `views/` | The dashboard layout and the pages |

PHP tests run from the monorepo root with `vendor/bin/phpunit --testsuite admin`.

## License

MIT. See [LICENSE](LICENSE).
