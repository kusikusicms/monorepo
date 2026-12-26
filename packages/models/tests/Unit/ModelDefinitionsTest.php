<?php

namespace KusikusiCMS\Models\Tests\Unit;

use InvalidArgumentException;
use KusikusiCMS\Models\Support\FieldDefinition;
use KusikusiCMS\Models\Support\ModelDefinition;
use KusikusiCMS\Models\Support\ModelDefinitions;
use KusikusiCMS\Models\Tests\TestCase;

class ModelDefinitionsTest extends TestCase
{
    public function test_fields_accept_a_type_or_options_and_keep_their_order(): void
    {
        config(['kusikusicms.models.definitions' => ['Page' => [
            'fields' => [
                'title' => 'text',
                'main_text' => ['type' => 'textarea', 'label' => 'Body', 'help' => 'Plain text'],
                'summary' => [],
            ],
        ]]]);

        $this->assertEquals([
            new FieldDefinition('title', 'text', 'Title'),
            new FieldDefinition('main_text', 'textarea', 'Body', 'Plain text'),
            new FieldDefinition('summary', 'text', 'Summary'),
        ], $this->definitions()->for('Page')->fields);
    }

    public function test_all_lists_the_defined_models_with_defaults(): void
    {
        config(['kusikusicms.models.definitions' => [
            'BlogPost' => ['children' => []],
            'Page' => ['label' => 'Web page', 'children' => ['Page', 'BlogPost']],
        ]]);

        $models = $this->definitions()->all();

        $this->assertSame(['BlogPost', 'Page'], array_map(fn (ModelDefinition $m) => $m->name, $models));
        $this->assertSame(['Blog Post', 'Web page'], array_map(fn (ModelDefinition $m) => $m->label, $models));
        $this->assertSame([[], ['Page', 'BlogPost']], array_map(fn (ModelDefinition $m) => $m->children, $models));
        $this->assertEquals($this->definitions()->defaultFields(), $models[0]->fields);
    }

    public function test_an_undefined_model_gets_the_default_fields_and_any_children(): void
    {
        $model = $this->definitions()->for('Unknown');

        $this->assertSame(['title', 'slug'], array_map(fn (FieldDefinition $f) => $f->name, $model->fields));
        $this->assertNull($model->children);
        $this->assertSame([], $this->definitions()->all());
    }

    public function test_a_model_can_have_no_fields(): void
    {
        config(['kusikusicms.models.definitions' => ['Folder' => ['fields' => []]]]);

        $this->assertSame([], $this->definitions()->for('Folder')->fields);
    }

    public function test_an_invalid_field_name_is_reported(): void
    {
        config(['kusikusicms.models.definitions' => ['Page' => ['fields' => ['title', 'slug']]]]);

        $this->expectException(InvalidArgumentException::class);
        $this->expectExceptionMessage('Invalid field name [0]');

        $this->definitions()->for('Page');
    }

    public function test_languages_start_with_the_default_and_have_no_duplicates(): void
    {
        config(['kusikusicms.models.default_language' => 'es']);
        $this->assertSame(['es'], $this->definitions()->languages());

        config(['kusikusicms.models.languages' => ['en', 'es', 'fr']]);
        $this->assertSame(['es', 'en', 'fr'], $this->definitions()->languages());
    }

    private function definitions(): ModelDefinitions
    {
        return $this->app->make(ModelDefinitions::class);
    }
}
