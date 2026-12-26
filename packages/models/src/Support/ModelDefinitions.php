<?php

namespace KusikusiCMS\Models\Support;

use Illuminate\Support\Str;
use InvalidArgumentException;

/**
 * Reads the model definitions and languages of the `kusikusicms.models` config, filling in the defaults.
 *
 * Definitions live in config, not in model classes, because entities are often handled as the base Entity with
 * only a model name, and an application does not need a class per model.
 *
 * Usage:
 * ```php
 * $definitions = app(ModelDefinitions::class);
 * $definitions->for('Page')->fields; // FieldDefinition[], the default fields when Page is not defined
 * $definitions->languages();         // ['en', 'es'], the default language first
 * ```
 */
class ModelDefinitions
{
    /**
     * The models listed in the config, in that order.
     *
     * @return array<int, ModelDefinition>
     */
    public function all(): array
    {
        return array_map(
            fn (int|string $model) => $this->for((string) $model),
            array_keys((array) config('kusikusicms.models.definitions', [])),
        );
    }

    /**
     * The definition of a model. Models that are not in the config get a label from their name and the default fields.
     *
     * @throws InvalidArgumentException when the config of a field is not valid
     */
    public function for(string $model): ModelDefinition
    {
        // Read as an array key, not with dot notation, since model names may contain any character.
        $definition = (array) (((array) config('kusikusicms.models.definitions', []))[$model] ?? []);
        $children = $definition['children'] ?? null;

        return new ModelDefinition(
            $model,
            (string) ($definition['label'] ?? Str::headline($model)),
            isset($definition['fields']) ? $this->fields((array) $definition['fields']) : $this->defaultFields(),
            $children === null ? null : array_values(array_map('strval', (array) $children)),
        );
    }

    /**
     * The fields of models without their own.
     *
     * @return array<int, FieldDefinition>
     *
     * @throws InvalidArgumentException when the config of a field is not valid
     */
    public function defaultFields(): array
    {
        return $this->fields((array) config('kusikusicms.models.default_fields', []));
    }

    public function defaultLanguage(): string
    {
        return (string) config('kusikusicms.models.default_language', 'en');
    }

    /**
     * The content languages, without duplicates and always starting with the default one.
     *
     * @return array<int, string>
     */
    public function languages(): array
    {
        $languages = array_map('strval', (array) config('kusikusicms.models.languages'));

        return array_values(array_unique([$this->defaultLanguage(), ...$languages]));
    }

    /**
     * @param  array<int|string, mixed>  $fields
     * @return array<int, FieldDefinition>
     */
    protected function fields(array $fields): array
    {
        $result = [];

        foreach ($fields as $name => $options) {
            // Catches ['title', 'slug'] (a list without types) and names that contents cannot store.
            if (! is_string($name) || ! preg_match('/^[A-Za-z0-9_\-]{1,32}$/', $name)) {
                throw new InvalidArgumentException(sprintf(
                    'Invalid field name [%s] in the kusikusicms.models config: write fields as \'name\' => \'type\', with up to 32 letters, numbers, "_" or "-".',
                    $name,
                ));
            }

            $options = is_array($options) ? $options : ['type' => $options];

            $result[] = new FieldDefinition(
                $name,
                (string) ($options['type'] ?? 'text'),
                (string) ($options['label'] ?? Str::headline($name)),
                isset($options['help']) ? (string) $options['help'] : null,
            );
        }

        return $result;
    }
}
