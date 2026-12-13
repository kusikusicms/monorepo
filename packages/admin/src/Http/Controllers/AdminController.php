<?php

namespace KusikusiCMS\Admin\Http\Controllers;

use Illuminate\Contracts\View\Factory as ViewFactory;
use Illuminate\Contracts\View\View;
use Illuminate\Routing\Controller;
use KusikusiCMS\Admin\Admin;

/**
 * Serves the HTML shell of the admin SPA.
 *
 * Every URL under the admin prefix returns the same shell: the SPA reads the path and renders the
 * page itself (vue-router in history mode). The shell carries no data and needs no authentication;
 * the SPA signs in against the JSON API (kusikusicms/api) and every API call is authorized there.
 */
class AdminController extends Controller
{
    /**
     * Render the SPA shell with its runtime configuration and asset tags, or, when the assets were
     * never published, a page explaining how to publish them.
     */
    public function __invoke(ViewFactory $views): View
    {
        $config = Admin::runtimeConfig();

        if (! Admin::assetsAvailable()) {
            return $views->make('kusikusicms-admin::missing-assets', ['config' => $config]);
        }

        return $views->make('kusikusicms-admin::app', [
            'config' => $config,
            'vite' => Admin::vite(),
        ]);
    }
}
