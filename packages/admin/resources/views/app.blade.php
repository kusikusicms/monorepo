{{--
    HTML shell of the KusikusiCMS admin SPA, rendered by AdminController for every admin URL.

    - window.KusikusiAdmin carries the runtime configuration the prebuilt SPA cannot know at build time
      (Admin::runtimeConfig(), read by resources/js/core/config.ts). Js::from() encodes it safely for a script tag.
    - $vite prints the script and style tags: the published build, or the dev server while `npm run dev`
      runs in packages/admin (see Admin::vite()).
--}}
<!doctype html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow">
    <title>{{ $config['appName'] }} · Admin</title>
    <script>window.KusikusiAdmin = {{ Illuminate\Support\Js::from($config) }};</script>
    {{ $vite }}
</head>
<body>
    <div id="app"></div>
</body>
</html>
