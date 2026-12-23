<?php

use KusikusiCMS\Admin\Admin;

return [
    // Configuration options for KusikusiCMS Admin package

    'routes' => [
        // Set to false to skip registering the package routes.
        'enabled' => true,
        'prefix' => 'admin',
        'middleware' => ['web'],
    ],

    // Which compiled SPA the shell loads. The defaults are the generic admin of this package. A package
    // that ships its own admin sets these keys from its service provider's register() method; an
    // application normally leaves them alone.
    'assets' => [
        // The Vite entry point, as it appears in the build's manifest.json.
        'entry_point' => Admin::ENTRY_POINT,
        // Where the build is published, relative to the public directory.
        'build_directory' => Admin::BUILD_DIRECTORY,
        // Absolute path of the file Vite writes while its dev server runs. Null: public/hot in this package.
        'hot_file' => null,
        // The vendor:publish tag shown when the assets are missing.
        'publish_tag' => Admin::PUBLISH_TAG,
    ],
];
