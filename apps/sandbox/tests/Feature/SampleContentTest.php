<?php

namespace Tests\Feature;

use Database\Seeders\SampleContentSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use KusikusiCMS\Models\Entity;
use KusikusiCMS\Models\Support\ModelDefinitions;
use KusikusiCMS\Routes\EntityRoute;
use Tests\TestCase;

class SampleContentTest extends TestCase
{
    use RefreshDatabase;

    public function test_the_sample_site_has_routes_in_both_languages(): void
    {
        $this->seed(SampleContentSeeder::class);

        $this->assertSame('home', EntityRoute::findByPath('/')?->entity_id);
        $this->assertSame('home', EntityRoute::findByPath('/es')?->entity_id);
        $this->assertSame('post-01', EntityRoute::findByPath('/blog/post-01')?->entity_id);
        $this->assertSame('post-01', EntityRoute::findByPath('/es/bitacora/entrada-01')?->entity_id);
        $this->get('/blog')->assertOk()->assertSee('Post 01');
    }

    public function test_categories_are_a_separate_root_without_routes(): void
    {
        $this->seed(SampleContentSeeder::class);

        $this->assertSame(['categories', 'home'], Entity::query()->whereNull('parent_entity_id')->orderBy('id')->pluck('id')->all());
        $this->assertFalse(EntityRoute::query()->where('entity_id', 'news')->exists());
    }

    public function test_every_sample_model_is_defined_and_seeding_twice_is_safe(): void
    {
        $this->seed(SampleContentSeeder::class);
        $count = Entity::query()->count();
        $this->seed(SampleContentSeeder::class);

        $this->assertSame($count, Entity::query()->count());

        $defined = array_map(fn ($model) => $model->name, app(ModelDefinitions::class)->all());
        $this->assertSame([], Entity::query()->distinct()->pluck('model')->diff($defined)->values()->all());
    }
}
