# KusikusiCMS Starter

> **Read-only split.** This repository is automatically split from [`apps/starter`](https://github.com/kusikusicms/monorepo/tree/main/apps/starter) in the [kusikusicms/monorepo](https://github.com/kusikusicms/monorepo). Please open issues and pull requests in the monorepo; pull requests sent here are closed automatically.

The starter template for [KusikusiCMS](https://github.com/kusikusicms/monorepo): a ready-to-run Laravel 13 application with the [`kusikusicms/models`](https://github.com/kusikusicms/models), [`kusikusicms/routes`](https://github.com/kusikusicms/routes), [`kusikusicms/media`](https://github.com/kusikusicms/media), [`kusikusicms/acl`](https://github.com/kusikusicms/acl), [`kusikusicms/api`](https://github.com/kusikusicms/api) and [`kusikusicms/admin`](https://github.com/kusikusicms/admin) packages already installed and wired together, so you can start managing content right away instead of assembling the packages yourself.

## Creating a new project

```bash
composer create-project kusikusicms/starter my-site
cd my-site
```

`composer create-project` automatically copies `.env.example` to `.env`, generates the application key, runs the initial migrations and creates the `home` entity (see the `post-create-project-cmd` scripts in `composer.json`). By default it uses SQLite, so there is nothing else to configure to get started.

Build the front-end assets and start the app:

```bash
npm install
npm run build
php artisan serve
```

Create your first administrator (it gets every entity permission and can manage roles):

```bash
php artisan k:acl:create-admin
```

Open `http://localhost:8000` for the website and `http://localhost:8000/admin` to sign in and manage content.

The admin is a prebuilt single-page application: its compiled files are published to `public/vendor/kusikusicms-admin` when the project is created and again after every `composer update`, so it needs no Node. It signs in with a session cookie on the same domain; set `APP_URL` in `.env` to the address you open (with the port in development) and it works without further settings. If you also serve the admin from other hosts, set `SANCTUM_STATEFUL_DOMAINS` to every host, including the `APP_URL` one, because it replaces Sanctum's default list.

### The home entity

The website's content hangs from an entity of model `Home` with the id `home`. The admin's **Content** section starts there and shows an error if it does not exist. New projects get it from `database/seeders/HomeSeeder.php`. To create it in another database, for example after switching to MySQL or on a server:

```bash
php artisan db:seed --class=HomeSeeder
```

It never changes an existing `home`. The seeders keep model events on, because entities get their defaults and their URL from them: do not add `WithoutModelEvents`.

## What's included

| Package | Purpose |
| --- | --- |
| [`kusikusicms/models`](https://github.com/kusikusicms/models) | Core Eloquent models (`Entity`, contents, relations) and domain events |
| [`kusikusicms/routes`](https://github.com/kusikusicms/routes) | Run-time entity routes: slug paths, redirects and a catch-all resolver |
| [`kusikusicms/media`](https://github.com/kusikusicms/media) | Media library and file management |
| [`kusikusicms/acl`](https://github.com/kusikusicms/acl) | Entity permissions (view, create, update, delete per branch) on Spatie Laravel Permission |
| [`kusikusicms/api`](https://github.com/kusikusicms/api) | Versioned JSON API (`/api/v1`) with Sanctum token and session cookie auth |
| [`kusikusicms/admin`](https://github.com/kusikusicms/admin) | Admin single-page application (Vue + Nuxt UI) at `/admin`, backed by the API |

The `User` model uses `HasApiTokens` (Sanctum) and `HasRoles` (Spatie), and the Sanctum and permission migrations are included.

Each package publishes its own configuration under `config/kusikusicms/<package>.php` and its own migrations. To customize a package (for example, to change the admin route prefix or disable a package's routes), publish its config:

```bash
php artisan vendor:publish --tag=kusikusicms-config
# or a single package
php artisan vendor:publish --tag=kusikusicms-admin-config
```

## Configuring the database

The starter ships with SQLite for a zero-configuration start. To use MySQL/PostgreSQL instead, update `.env` before running migrations:

```
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=my_site
DB_USERNAME=root
DB_PASSWORD=
```

```bash
php artisan migrate
php artisan db:seed --class=HomeSeeder
```

## Development

```bash
composer test   # run the test suite
composer lint   # fix code style with Pint (if configured)
npm run dev     # Vite dev server with hot reload
```

## Upgrading

New versions of the packages are released independently from this starter. Once published, update them like any other Composer dependency:

```bash
composer update kusikusicms/models kusikusicms/routes kusikusicms/media kusikusicms/acl kusikusicms/api kusikusicms/admin
php artisan migrate
```

## Getting help

- [KusikusiCMS monorepo](https://github.com/kusikusicms/monorepo) — source, issues and contributing guide for every package and this starter.
- [Laravel documentation](https://laravel.com/docs) — for everything that isn't KusikusiCMS-specific (routing, Eloquent, queues, etc.).

## Security

If you discover a security vulnerability, please follow the instructions in [SECURITY.md](https://github.com/kusikusicms/monorepo/blob/main/SECURITY.md) instead of opening a public issue.

## License

MIT License © Cuatromedios SC. See [LICENSE](https://github.com/kusikusicms/monorepo/blob/main/LICENSE).
