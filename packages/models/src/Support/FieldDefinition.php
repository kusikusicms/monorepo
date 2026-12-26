<?php

namespace KusikusiCMS\Models\Support;

/**
 * One content field of a model, as described in the `kusikusicms.models` config.
 */
final readonly class FieldDefinition
{
    /**
     * @param  string  $name  The EntityContent field
     * @param  string  $type  'text', 'textarea', 'slug' or a type of the application's own editor
     */
    public function __construct(
        public string $name,
        public string $type,
        public string $label,
        public ?string $help = null,
    ) {}

    /**
     * @return array{name: string, type: string, label: string, help: string|null}
     */
    public function toArray(): array
    {
        return ['name' => $this->name, 'type' => $this->type, 'label' => $this->label, 'help' => $this->help];
    }
}
