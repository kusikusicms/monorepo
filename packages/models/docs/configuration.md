# Configuration

All package settings live under `kusikusicms.models.*`. You can publish a local copy with:

```
php artisan vendor:publish --tag=kusikusicms-config
```

Default config (`config/kusikusicms/models.php`):
```
return [
    'short_id_length' => 10,
    'short_id_max_attempts' => 5,
    'store_versions' => true,
    'default_language' => 'en',
    'languages' => null,
    'definitions' => [],
    'default_fields' => ['title' => 'text', 'slug' => 'slug'],
];
```

## Keys

- `short_id_length` (int)
  - Length of generated short IDs for models using the `UsesShortId` trait.
  - Capped internally to the DB column length (26 by default).

- `short_id_max_attempts` (int)
  - Maximum number of retries to avoid collisions when generating short IDs.
  - An exception is thrown after exceeding this limit.

- `default_language` (string)
  - Default language for content helpers and scopes when none is provided.

- `languages` (array|null)
  - Languages the contents are written in, e.g. `['en', 'es']`. The default language is always included, first.
  - `null` means only the default language.

- `definitions` (array), `default_fields` (array)
  - See below.

## Describing models for editors

`definitions` tells editors, such as the admin, what each model contains. The key is the exact value of the entity's `model` column (`Page` and `page` are different):

```php
'languages' => ['en', 'es'],

'definitions' => [
    'Page' => [
        'label' => 'Page',
        'fields' => [
            'title' => 'text',
            'slug' => 'slug',
            'body' => ['type' => 'textarea', 'label' => 'Main text', 'help' => 'Shown below the title'],
        ],
        'children' => ['Page'],
    ],
],
```

| Key | Default | Meaning |
|---|---|---|
| `label` | The model name in words | Name shown to people |
| `fields` | `default_fields` | Content fields in display order: `'name' => 'type'`, or an array with `type`, `label` and `help`. Names have up to 32 letters, numbers, `_` or `-` |
| `children` | `null` | Models that can be created inside. `null`: any. `[]`: none |

The standard types are `text` (one line), `textarea` and `slug`. An application with its own editor can use other types.

Definitions only describe the models. They do not validate or restrict what `createContents()` or the API store, and they do not need a PHP class per model. Read them in code with `KusikusiCMS\Models\Support\ModelDefinitions`:

```php
$definitions = app(ModelDefinitions::class);
$definitions->for('Page')->fields; // default fields when Page is not defined
$definitions->languages();         // ['en', 'es']
```

`kusikusicms/api` serves them at `GET /api/v1/models`.

## Reading configuration

```
config('kusikusicms.models.default_language');
config('kusikusicms.models.short_id_length');
```

## Notes
- The package standardizes on the dot-notation namespace: `kusikusicms.models.*`.
- Scopes like `orderByContent()` rely on `default_language` when a language is not passed explicitly.