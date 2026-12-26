<?php

namespace KusikusiCMS\Admin\Tests\Feature;

use Illuminate\Support\ServiceProvider;
use KusikusiCMS\Admin\AdminServiceProvider;
use KusikusiCMS\Admin\Tests\TestCase;

class ProviderBootTest extends TestCase
{
    public function test_provider_boots_and_merges_config(): void
    {
        $this->assertTrue(config('kusikusicms.admin.routes.enabled'));
        $this->assertSame('admin', config('kusikusicms.admin.routes.prefix'));
    }

    public function test_dashboard_and_spa_routes_are_registered_by_default(): void
    {
        $this->assertTrue(app('router')->has('kusikusicms.admin.dashboard'));
        $this->assertTrue(app('router')->has('kusikusicms.admin.spa'));
    }

    public function test_compiled_assets_are_publishable_with_the_package_and_laravel_tags(): void
    {
        $expected = [realpath(__DIR__.'/../../public/build') => public_path('vendor/kusikusicms-admin')];

        foreach (['kusikusicms-admin-assets', 'laravel-assets'] as $tag) {
            $paths = collect(ServiceProvider::pathsToPublish(AdminServiceProvider::class, $tag))
                ->mapWithKeys(fn ($to, $from) => [realpath($from) => $to])
                ->all();

            $this->assertSame($expected, $paths, "Tag {$tag}");
        }
    }

    public function test_the_committed_build_has_a_manifest_with_the_entry_point(): void
    {
        $manifest = json_decode((string) file_get_contents(__DIR__.'/../../public/build/manifest.json'), true);

        $this->assertArrayHasKey('resources/js/app.ts', $manifest);
    }

    /**
     * The build is served from public/vendor/kusikusicms-admin (or ASSET_URL), never from /build, so
     * chunk and asset URLs inside it must be relative (renderBuiltUrl in vite.config.ts). An absolute
     * "/build/" URL makes Vite preload lazy chunks from a path that does not exist.
     */
    public function test_the_committed_build_uses_relative_asset_urls(): void
    {
        foreach (glob(__DIR__.'/../../public/build/assets/*.{js,css}', GLOB_BRACE) ?: [] as $file) {
            $this->assertStringNotContainsString('/build/', (string) file_get_contents($file), basename($file));
        }
    }
}
