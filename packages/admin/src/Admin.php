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
     * The Vite entry point of the SPA, relative to the package root.
     */
    public const ENTRY_POINT = 'resources/js/app.ts';

    /**
     * Where the built assets are published in the application, relative to its public directory.
     */
    public const BUILD_DIRECTORY = 'vendor/kusikusicms-admin';

    /**
     * The URL path the admin is served under, with a leading slash and no trailing slash ("/admin").
     */
    public static function basePath(): string
    {
        return '/'.trim((string) config('kusikusicms.admin.routes.prefix', 'admin'), '/');
    }

    /**
     * Values the prebuilt SPA cannot know at build time, printed as JSON in window.KusikusiAdmin by the
     * shell and read by resources/js/config.ts.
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
     * Otherwise they point at the published build in public/vendor/kusikusicms-admin.
     */
    public static function vite(): Vite
    {
        return (new Vite)
            ->useHotFile(self::packagePath('public/hot'))
            ->useBuildDirectory(self::BUILD_DIRECTORY)
            ->withEntryPoints([self::ENTRY_POINT]);
    }

    /**
     * Whether the SPA assets can be served: the dev server is running (hot file present) or the build
     * was published to the application. When false the shell shows how to publish them, instead of
     * failing with Vite's "manifest not found" exception.
     */
    public static function assetsAvailable(): bool
    {
        return is_file(self::packagePath('public/hot'))
            || is_file(public_path(self::BUILD_DIRECTORY.'/manifest.json'));
    }

    /**
     * Absolute path of a file inside this package.
     */
    public static function packagePath(string $path = ''): string
    {
        return dirname(__DIR__).($path !== '' ? DIRECTORY_SEPARATOR.$path : '');
    }
}
