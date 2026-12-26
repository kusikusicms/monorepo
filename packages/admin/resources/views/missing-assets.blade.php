{{--
    Shown by AdminController when the SPA assets are neither published nor served by the dev server,
    instead of failing with Vite's "manifest not found" exception.
--}}
<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow">
    <title>{{ $config['appName'] }} · Admin</title>
    <style>
        body { font-family: system-ui, sans-serif; margin: 3rem auto; max-width: 40rem; padding: 0 1rem; color: #1f2937; }
        code, pre { background: #f3f4f6; border-radius: .25rem; padding: .125rem .375rem; }
        pre { padding: .75rem 1rem; overflow-x: auto; }
    </style>
</head>
<body>
    <h1>Admin assets not published</h1>
    <p>The KusikusiCMS admin is installed, but its compiled assets are not in <code>public/{{ \KusikusiCMS\Admin\Admin::buildDirectory() }}</code>. Publish them with:</p>
    <pre>php artisan vendor:publish --tag={{ \KusikusiCMS\Admin\Admin::publishTag() }} --force</pre>
    <p>Then reload this page.</p>
</body>
</html>
