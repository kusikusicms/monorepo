<?php

namespace KusikusiCMS\Api\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Routing\Controller;
use KusikusiCMS\Models\Support\FieldDefinition;
use KusikusiCMS\Models\Support\ModelDefinition;
use KusikusiCMS\Models\Support\ModelDefinitions;

class ModelsController extends Controller
{
    /**
     * What an editor needs to build its forms: the defined models with their fields, and the content languages.
     * `meta.default_fields` are the fields for entities whose model is not in the list.
     */
    public function __invoke(ModelDefinitions $definitions): JsonResponse
    {
        return response()->json([
            'data' => array_map(fn (ModelDefinition $model) => $model->toArray(), $definitions->all()),
            'meta' => [
                'languages' => $definitions->languages(),
                'default_language' => $definitions->defaultLanguage(),
                'default_fields' => array_map(fn (FieldDefinition $field) => $field->toArray(), $definitions->defaultFields()),
            ],
        ]);
    }
}
