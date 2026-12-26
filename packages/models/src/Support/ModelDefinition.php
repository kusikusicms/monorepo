<?php

namespace KusikusiCMS\Models\Support;

/**
 * How editors should present an entity model: its label, content fields and allowed children.
 */
final readonly class ModelDefinition
{
    /**
     * @param  string  $name  The value of the entities' `model` column
     * @param  array<int, FieldDefinition>  $fields
     * @param  array<int, string>|null  $children  Models that can be created inside this one; null means any
     */
    public function __construct(
        public string $name,
        public string $label,
        public array $fields,
        public ?array $children = null,
    ) {}

    /**
     * @return array{name: string, label: string, fields: array<int, array{name: string, type: string, label: string, help: string|null}>, children: array<int, string>|null}
     */
    public function toArray(): array
    {
        return [
            'name' => $this->name,
            'label' => $this->label,
            'fields' => array_map(fn (FieldDefinition $field) => $field->toArray(), $this->fields),
            'children' => $this->children,
        ];
    }
}
