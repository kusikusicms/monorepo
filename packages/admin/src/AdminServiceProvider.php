<?php

namespace KusikusiCMS\Admin;

use Illuminate\Support\ServiceProvider;

/**
 * Registers the admin SPA: its configuration, the Blade shell, the routes that serve it and the
 * publishable compiled assets.
 */
class AdminServiceProvider extends ServiceProvider
{
    /**
     * Merge the package configuration under `kusikusicms.admin`.
     */
    public function register(): void
    {
        $this->mergeConfigFrom(__DIR__.'/../config/admin.php', 'kusikusicms.admin');
    }

    /**
     * Load the views and routes and declare the publishable files.
     */
    public function boot(): void
    {
        $this->loadViewsFrom(__DIR__.'/../resources/views', 'kusikusicms-admin');

        if (config('kusikusicms.admin.routes.enabled', true)) {
            $this->loadRoutesFrom(__DIR__.'/../routes/web.php');
        }

        $this->publishes([
            __DIR__.'/../config/admin.php' => config_path('kusikusicms/admin.php'),
        ], ['kusikusicms-config', 'kusikusicms-admin-config']);

        // The compiled SPA (public/build, committed in the package) is copied to the application's public
        // directory. It is also tagged `laravel-assets`, which Laravel apps republish with --force on every
        // `composer update` (post-update-cmd), so the assets always match the installed package version.
        $this->publishes([
            __DIR__.'/../public/build' => public_path(Admin::BUILD_DIRECTORY),
        ], ['kusikusicms-admin-assets', 'laravel-assets']);
    }
}
