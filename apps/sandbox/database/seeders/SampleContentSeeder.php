<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use KusikusiCMS\Models\Entity;

/**
 * A small site in English and Spanish to try the packages with:
 *
 * home > about, blog (30 posts, so lists have more than one page), contact (draft)
 * categories > news, events: a second root, outside the website and the admin's Content section.
 *
 * Entities that already exist are left as they are. Model events must stay on (no WithoutModelEvents): they set the
 * entities' defaults, ancestors and routes.
 */
class SampleContentSeeder extends Seeder
{
    public function run(): void
    {
        // The default language of home needs no slug; "es" makes the Spanish site start at /es.
        $this->entity('home', 'Home', null, ['title' => 'Home', 'welcome' => 'Welcome to the sandbox'], ['title' => 'Inicio', 'slug' => 'es']);

        $this->entity('about', 'Page', 'home', ['title' => 'About us', 'slug' => 'about', 'body' => 'Who we are'], ['title' => 'Nosotros', 'slug' => 'nosotros']);
        $this->entity('blog', 'Section', 'home', ['title' => 'Blog', 'slug' => 'blog'], ['title' => 'Bitácora', 'slug' => 'bitacora']);
        $this->entity('contact', 'Page', 'home', ['title' => 'Contact', 'slug' => 'contact'], [], ['published' => false]);

        foreach (range(1, 30) as $i) {
            $number = str_pad((string) $i, 2, '0', STR_PAD_LEFT);
            $this->entity("post-$number", 'Page', 'blog',
                ['title' => "Post $number", 'slug' => "post-$number"],
                ['title' => "Entrada $number", 'slug' => "entrada-$number"],
            );
        }

        $this->entity('categories', 'Categories', null, ['title' => 'Categories'], ['title' => 'Categorías']);
        $this->entity('news', 'Category', 'categories', ['title' => 'News'], ['title' => 'Noticias']);
        $this->entity('events', 'Category', 'categories', ['title' => 'Events'], ['title' => 'Eventos']);
    }

    /**
     * @param  array<string, string>  $en
     * @param  array<string, string>  $es
     * @param  array<string, mixed>  $attributes
     */
    private function entity(string $id, string $model, ?string $parent, array $en, array $es, array $attributes = []): void
    {
        if (Entity::withTrashed()->whereKey($id)->exists()) {
            return;
        }

        $entity = Entity::query()->create(['id' => $id, 'model' => $model, 'parent_entity_id' => $parent, ...$attributes]);
        $entity->createContents($en, 'en');
        $entity->createContents($es, 'es');
    }
}
