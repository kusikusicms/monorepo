<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use KusikusiCMS\Models\Entity;

/**
 * Creates the root of the website: an entity of model "Home" with the id "home".
 *
 * The admin's Content section starts at this entity and shows an error without it. It is safe to run again: an
 * existing "home", even a deleted one, is left as it is.
 *
 * Do not add WithoutModelEvents here or in a seeder that calls this one: the entity's defaults (view, publish
 * date) and its "/" route are set by model events.
 *
 *     php artisan db:seed --class=HomeSeeder
 */
class HomeSeeder extends Seeder
{
    public function run(): void
    {
        if (Entity::withTrashed()->whereKey('home')->exists()) {
            return;
        }

        Entity::query()
            ->create(['id' => 'home', 'model' => 'Home'])
            ->createContents(['title' => 'Home']);
    }
}
