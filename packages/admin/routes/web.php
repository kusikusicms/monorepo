<?php

use Illuminate\Support\Facades\Route;
use KusikusiCMS\Admin\Http\Controllers\AdminController;

/*
 * Admin SPA routes. Both routes return the same HTML shell; the SPA (vue-router in history mode)
 * decides which page to render from the URL. The catch-all makes deep links and page reloads such as
 * /admin/entities/home work. It only matches inside the admin prefix, so application routes outside
 * it are never shadowed.
 */
Route::middleware(config('kusikusicms.admin.routes.middleware', ['web']))
    ->prefix(config('kusikusicms.admin.routes.prefix', 'admin'))
    ->group(function () {
        Route::get('/', AdminController::class)->name('kusikusicms.admin.dashboard');
        Route::get('{path}', AdminController::class)->where('path', '.*')->name('kusikusicms.admin.spa');
    });
