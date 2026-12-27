<?php

namespace KusikusiCMS\Api\Tests\Feature;

use KusikusiCMS\Api\Tests\Fixtures\User;
use KusikusiCMS\Api\Tests\TestCase;
use Laravel\Sanctum\Sanctum;

class ModelsEndpointTest extends TestCase
{
    public function test_it_requires_authentication(): void
    {
        $this->getJson('/api/v1/models')->assertUnauthorized();
    }

    public function test_it_describes_the_models_and_languages(): void
    {
        config([
            'kusikusicms.models.languages' => ['en', 'es'],
            'kusikusicms.models.definitions' => ['Page' => ['fields' => ['title' => 'text'], 'children' => ['Page']]],
        ]);
        $this->signIn();

        $this->getJson('/api/v1/models')->assertOk()->assertExactJson([
            'data' => [[
                'name' => 'Page',
                'label' => 'Page',
                'fields' => [['name' => 'title', 'type' => 'text', 'label' => 'Title', 'help' => null]],
                'children' => ['Page'],
            ]],
            'meta' => [
                'languages' => ['en', 'es'],
                'default_language' => 'en',
                'default_fields' => [
                    ['name' => 'title', 'type' => 'text', 'label' => 'Title', 'help' => null],
                    ['name' => 'slug', 'type' => 'slug', 'label' => 'Slug', 'help' => null],
                ],
            ],
        ]);
    }

    public function test_it_works_without_definitions(): void
    {
        $this->signIn();

        $this->getJson('/api/v1/models')->assertOk()
            ->assertJsonPath('data', [])
            ->assertJsonPath('meta.languages', ['en']);
    }

    private function signIn(): void
    {
        Sanctum::actingAs(User::query()->create(['name' => 'A', 'email' => 'a@example.com', 'password' => 'x']));
    }
}
