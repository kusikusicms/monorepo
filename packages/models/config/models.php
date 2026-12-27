<?php

return [
    'short_id_length' => 10,
    'short_id_max_attempts' => 5,
    'store_versions' => true,
    'default_language' => 'en',

    /*
     * Languages the site's contents are written in, e.g. ['en', 'es']. Editors show one tab per language.
     * The default language is always included. Null means only the default language.
     */
    'languages' => null,

    /*
     * What editors (such as the admin) can show for each entity model, keyed by the exact value of
     * the `model` column. This describes the models; it does not restrict what can be stored.
     * - label: name shown to people. Default: the model name in words.
     * - fields: content fields, in display order, as 'name' => 'type' or
     *   'name' => ['type' => ..., 'label' => ..., 'help' => ...]. Names use letters, numbers, "_" and "-" (max. 32).
     *   The standard types are 'text' (one line), 'textarea' and 'slug'. Editors treat unknown types as 'text'.
     * - children: models that can be created inside this one. Null or missing: any model. []: none.
     *
     * 'Page' => [
     *     'label' => 'Page',
     *     'fields' => [
     *         'title' => 'text',
     *         'slug' => 'slug',
     *         'body' => ['type' => 'textarea', 'label' => 'Main text', 'help' => 'Shown below the title'],
     *     ],
     *     'children' => ['Page'],
     * ],
     */
    'definitions' => [],

    /*
     * Fields for models without `fields` in their definition, in the same format.
     */
    'default_fields' => [
        'title' => 'text',
        'slug' => 'slug',
    ],
];
