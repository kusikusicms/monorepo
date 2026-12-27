<?php

return [
    'short_id_length' => 10,
    'short_id_max_attempts' => 5,
    'store_versions' => true,
    'default_language' => 'en',

    // The sample site is written in both languages (see database/seeders/SampleContentSeeder.php).
    'languages' => ['en', 'es'],

    // What the admin shows for each model. See packages/models/docs/configuration.md.
    'definitions' => [
        'Home' => [
            'fields' => [
                'title' => 'text',
                'slug' => ['type' => 'slug', 'help' => 'Leave it empty in the main language: Home is the "/" page.'],
                'welcome' => 'textarea',
            ],
            'children' => ['Section', 'Page'],
        ],
        'Section' => [
            'fields' => ['title' => 'text', 'slug' => 'slug', 'summary' => 'textarea'],
            'children' => ['Section', 'Page'],
        ],
        'Page' => [
            'fields' => [
                'title' => 'text',
                'slug' => 'slug',
                'summary' => 'textarea',
                'body' => ['type' => 'textarea', 'label' => 'Main text'],
            ],
            'children' => [],
        ],
        'Categories' => ['fields' => ['title' => 'text'], 'children' => ['Category']],
        'Category' => ['fields' => ['title' => 'text'], 'children' => []],
    ],

    'default_fields' => ['title' => 'text', 'slug' => 'slug'],
];
