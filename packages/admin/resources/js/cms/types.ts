/** Shapes of the kusikusicms/api responses the CMS screens use (see packages/api/docs/endpoints.md). */

export interface EntityPermissions {
    view: boolean
    update: boolean
    delete: boolean
    create_child: boolean
}

export interface Entity {
    id: string
    model: string
    parent_entity_id: string | null
    published: boolean
    publish_at: string | null
    unpublish_at: string | null
    status: string
    /** Contents of one language, on lists. */
    contents?: Record<string, string | null>
    /** Contents of every language, with `include=contents`. */
    contents_by_lang?: ContentsByLang
    /** Public path, when kusikusicms/routes is installed. */
    route?: string | null
    /** What the user may do, when kusikusicms/acl contributes to the API. */
    can?: EntityPermissions
}

/** `{ en: { title: 'About' } }` */
export type ContentsByLang = Record<string, Record<string, string | null>>

export interface FieldDefinition {
    name: string
    /** 'text', 'textarea', 'slug', or a type of the application's own (shown as text). */
    type: string
    label: string
    help: string | null
}

export interface ModelDefinition {
    name: string
    label: string
    fields: FieldDefinition[]
    /** Models that can be created inside; null means any. */
    children: string[] | null
}

export interface ModelsResponse {
    data: ModelDefinition[]
    meta: { languages: string[]; default_language: string; default_fields: FieldDefinition[] }
}

export interface Page<T> {
    data: T[]
    meta: { current_page: number; last_page: number; per_page: number; total: number }
}
