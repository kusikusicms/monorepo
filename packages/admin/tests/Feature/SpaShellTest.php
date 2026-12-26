<?php

namespace KusikusiCMS\Admin\Tests\Feature;

use Illuminate\Filesystem\Filesystem;
use Illuminate\Support\Js;
use KusikusiCMS\Admin\Admin;
use KusikusiCMS\Admin\Tests\TestCase;

/**
 * The shell served for every admin URL: runtime config, asset tags, and the page shown when the
 * assets were never published.
 */
class SpaShellTest extends TestCase
{
    private string $publishedBuild;

    protected function setUp(): void
    {
        parent::setUp();

        $this->publishedBuild = public_path(Admin::BUILD_DIRECTORY);
    }

    protected function tearDown(): void
    {
        (new Filesystem)->deleteDirectory($this->publishedBuild);

        parent::tearDown();
    }

    /**
     * Copy the committed build where `vendor:publish --tag=kusikusicms-admin-assets` would put it.
     */
    private function publishAssets(): void
    {
        (new Filesystem)->copyDirectory(Admin::packagePath('public/build'), $this->publishedBuild);
    }

    public function test_it_serves_the_shell_with_runtime_config_and_published_assets(): void
    {
        $this->publishAssets();
        config()->set('app.name', 'Acme');

        $response = $this->get('/admin');

        $config = [
            'basePath' => '/admin',
            'apiPrefix' => '/api/v1',
            'csrfCookieUrl' => '/sanctum/csrf-cookie',
            'appName' => 'Acme',
        ];

        $response->assertOk()
            ->assertViewHas('config', $config)
            ->assertSee('<div id="app"></div>', false)
            ->assertSee('window.KusikusiAdmin = '.Js::from($config)->toHtml().';', false)
            ->assertSee('<script type="module" src="http://localhost/vendor/kusikusicms-admin/assets/app-', false);
    }

    public function test_deep_links_return_the_same_shell(): void
    {
        $this->publishAssets();

        $this->get('/admin/entities/home/contents')
            ->assertOk()
            ->assertSee('<div id="app"></div>', false);
    }

    public function test_runtime_config_follows_the_configured_prefixes(): void
    {
        config()->set('kusikusicms.admin.routes.prefix', '/backoffice/');
        config()->set('kusikusicms.api.prefix', 'cms-api/v1');
        config()->set('sanctum.prefix', 'auth');

        $this->assertSame([
            'basePath' => '/backoffice',
            'apiPrefix' => '/cms-api/v1',
            'csrfCookieUrl' => '/auth/csrf-cookie',
            'appName' => config('app.name'),
        ], Admin::runtimeConfig());
    }

    public function test_another_package_can_serve_its_own_build_through_the_shell(): void
    {
        $files = new Filesystem;
        $build = public_path('vendor/acme-admin');
        $files->ensureDirectoryExists($build);
        $files->put($build.'/manifest.json', (string) json_encode([
            'resources/js/library.ts' => ['file' => 'assets/library-1.js', 'src' => 'resources/js/library.ts', 'isEntry' => true],
        ]));

        config()->set('kusikusicms.admin.assets', [
            'entry_point' => 'resources/js/library.ts',
            'build_directory' => '/vendor/acme-admin/',
            'hot_file' => $build.'/hot',
        ]);

        try {
            $this->get('/admin')
                ->assertOk()
                ->assertSee('src="http://localhost/vendor/acme-admin/assets/library-1.js"', false)
                ->assertDontSee('kusikusicms-admin');
        } finally {
            $files->deleteDirectory($build);
        }
    }

    public function test_the_dev_server_of_another_package_is_used_while_it_runs(): void
    {
        $hotFile = (string) tempnam(sys_get_temp_dir(), 'hot');
        file_put_contents($hotFile, 'http://localhost:5199');

        config()->set('kusikusicms.admin.assets.entry_point', 'resources/js/library.ts');
        config()->set('kusikusicms.admin.assets.hot_file', $hotFile);

        try {
            $this->get('/admin')
                ->assertOk()
                ->assertSee('src="http://localhost:5199/resources/js/library.ts"', false);
        } finally {
            unlink($hotFile);
        }
    }

    public function test_missing_assets_of_another_package_show_its_own_publish_tag(): void
    {
        config()->set('kusikusicms.admin.assets.build_directory', 'vendor/acme-admin');
        config()->set('kusikusicms.admin.assets.publish_tag', 'acme-admin-assets');

        $this->get('/admin')
            ->assertOk()
            ->assertSee('public/vendor/acme-admin')
            ->assertSee('vendor:publish --tag=acme-admin-assets');
    }

    public function test_it_explains_how_to_publish_missing_assets_instead_of_failing(): void
    {
        $this->get('/admin')
            ->assertOk()
            ->assertSee('Admin assets not published')
            ->assertSee('vendor:publish --tag=kusikusicms-admin-assets');
    }
}
