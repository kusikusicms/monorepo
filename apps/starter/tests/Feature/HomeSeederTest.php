<?php

namespace Tests\Feature;

use Database\Seeders\DatabaseSeeder;
use Database\Seeders\HomeSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use KusikusiCMS\Models\Entity;
use KusikusiCMS\Routes\EntityRoute;
use Tests\TestCase;

class HomeSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_the_default_seeder_creates_the_home_entity(): void
    {
        $this->seed(DatabaseSeeder::class);

        $home = Entity::query()->withContents()->findOrFail('home');

        $this->assertSame('Home', $home->model);
        $this->assertSame('home', $home->getAttribute('view'));
        $this->assertSame('live', $home->status);
        $this->assertSame('Home', $home->contentsSupport->firstWhere('field', 'title')?->text);
        $this->assertSame('home', EntityRoute::findByPath('/')?->entity_id);
    }

    public function test_an_existing_home_is_not_changed(): void
    {
        $home = Entity::query()->create(['id' => 'home', 'model' => 'Home', 'view' => 'custom']);
        $home->createContents(['title' => 'My site']);

        $this->seed(HomeSeeder::class);

        $home = Entity::query()->withContents()->findOrFail('home');
        $this->assertSame('custom', $home->getAttribute('view'));
        $this->assertSame('My site', $home->contentsSupport->firstWhere('field', 'title')?->text);
    }

    public function test_a_deleted_home_is_not_created_again(): void
    {
        Entity::query()->create(['id' => 'home', 'model' => 'Home'])->delete();

        $this->seed(HomeSeeder::class);

        $this->assertNull(Entity::query()->find('home'));
    }
}
