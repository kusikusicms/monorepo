<?php

namespace KusikusiCMS\Admin\Tests;

use Illuminate\Foundation\Application;
use KusikusiCMS\Admin\AdminServiceProvider;
use Orchestra\Testbench\TestCase as BaseTestCase;

/**
 * Base test case of the admin package. Only the admin provider is loaded: the shell reads the api and
 * Sanctum settings with defaults, so it renders without those packages.
 */
abstract class TestCase extends BaseTestCase
{
    /**
     * @param  Application  $app
     * @return array<int, class-string>
     */
    protected function getPackageProviders($app): array
    {
        return [
            AdminServiceProvider::class,
        ];
    }

    /**
     * The `web` middleware group encrypts cookies, which needs an application key.
     *
     * The hot file points to a path that never exists: `npm run dev` creates the package's real
     * public/hot, and the shell would then load the dev server instead of the build under test.
     *
     * @param  Application  $app
     */
    protected function defineEnvironment($app): void
    {
        $app['config']->set('app.key', 'base64:'.base64_encode(str_repeat('a', 32)));
        $app['config']->set('kusikusicms.admin.assets.hot_file', __DIR__.'/no-dev-server');
    }
}
