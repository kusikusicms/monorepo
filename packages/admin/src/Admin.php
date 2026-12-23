<?php

namespace KusikusiCMS\Admin;

use Illuminate\Foundation\Vite;

/**
 * Helpers shared by the admin shell: the runtime configuration handed to the SPA and the Vite
 * instance that prints its asset tags.
 */
final class Admin
{
    /**
     * Default Vite entry point: the generic admin, relative to the package root.
     */
    public const ENTRY_POINT = 'resources/js/app.ts';

    /**
     * Default place where the built assets are published, relative to the application's public directory.
     */
    public const BUILD_DIRECTORY = 'vendor/kusikusicms-admin';

    /**
     * Default vendor:publish tag of the built assets.
     */
    public const PUBLISH_TAG = 'kusikusicms-admin-assets';

    /**
     * The URL path the admin is served under, with a leading slash and no trailing slash ("/admin").
     */
    public static function basePath(): string
    {
        return '/'.trim((string) config('kusikusicms.admin.routes.prefix', 'admin'), '/');
    }

    /**
     * Values the prebuilt SPA cannot know at build time, printed as JSON in window.KusikusiAdmin by the
     * shell and read by resources/js/core/config.ts.
     *
     * The API values come from the config keys of kusikusicms/api and Sanctum, read with defaults so the
     * shell does not need those service providers to render.
     *
     * @return array{basePath: string, apiPrefix: string, csrfCookieUrl: string, appName: string}
     */
    public static function runtimeConfig(): array
    {
        return [
            'basePath' => self::basePath(),
            'apiPrefix' => '/'.trim((string) config('kusikusicms.api.prefix', 'api/v1'), '/'),
            'csrfCookieUrl' => '/'.trim((string) config('sanctum.prefix', 'sanctum'), '/').'/csrf-cookie',
            'appName' => (string) config('app.name', 'KusikusiCMS'),
        ];
    }

    /**
     * A Vite instance configured for the admin assets.
     *
     * A new instance is used instead of the application's Vite singleton, so the app's own hot file,
     * build directory and entry points are left untouched. When `npm run dev` runs in packages/admin it
     * writes public/hot inside the package; the instance then points the tags at the dev server.
     * Otherwise they point at the published build. Which build that is comes from
     * `kusikusicms.admin.assets`, so another package can serve its own admin through this shell.
     */
    public static function vite(): Vite
    {
        return (new Vite)
            ->useHotFile(self::hotFile())
            ->useBuildDirectory(self::buildDirectory())
            ->withEntryPoints([self::entryPoint()]);
    }

    /**
     * Whether the SPA assets can be served: the dev server is running (hot file present) or the build
     * was published to the application. When false the shell shows how to publish them, instead of
     * failing with Vite's "manifest not found" exception.
     */
    public static function assetsAvailable(): bool
    {
        return is_file(self::hotFile())
            || is_file(public_path(self::buildDirectory().'/manifest.json'));
    }

    /**
     * The Vite entry point in use. Each asset setting falls back to its default separately, so setting
     * only some of them (config merging is not recursive) still works.
     */
    public static function entryPoint(): string
    {
        return (string) (config('kusikusicms.admin.assets.entry_point') ?? self::ENTRY_POINT);
    }

    /**
     * Where the build in use is published, relative to the public directory, without outer slashes.
     */
    public static function buildDirectory(): string
    {
        return trim((string) (config('kusikusicms.admin.assets.build_directory') ?? self::BUILD_DIRECTORY), '/');
    }

    /**
     * Absolute path of the file that exists while the Vite dev server of the admin in use runs.
     */
    public static function hotFile(): string
    {
        return (string) (config('kusikusicms.admin.assets.hot_file') ?? self::packagePath('public/hot'));
    }

    /**
     * The vendor:publish tag that publishes the build in use.
     */
    public static function publishTag(): string
    {
        return (string) (config('kusikusicms.admin.assets.publish_tag') ?? self::PUBLISH_TAG);
    }

    /**
     * Absolute path of a file inside this package.
     */
    public static function packagePath(string $path = ''): string
    {
        return dirname(__DIR__).($path !== '' ? DIRECTORY_SEPARATOR.$path : '');
    }
}
