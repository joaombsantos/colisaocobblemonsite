import { z } from "zod";

const headingBlockSchema = z.object({
    id: z.string().min(1),
    type: z.literal("heading"),
    level: z.union([z.literal(2), z.literal(3), z.literal(4)]).default(2),
    text: z.string().min(1, "O título do bloco não pode ser vazio.")
});

const paragraphBlockSchema = z.object({
    id: z.string().min(1),
    type: z.literal("paragraph"),
    text: z.string().min(1, "O parágrafo não pode ser vazio.")
});

const imageBlockSchema = z.object({
    id: z.string().min(1),
    type: z.literal("image"),
    url: z.string().min(1, "URL da imagem obrigatória."),
    alt: z.string().optional().default(""),
    caption: z.string().optional(),
    size: z.enum(["small", "medium", "large", "full"]).default("medium"),
    align: z.enum(["left", "center", "right"]).default("center")
});

export const wikiBlockSchema = z.discriminatedUnion("type", [
    headingBlockSchema,
    paragraphBlockSchema,
    imageBlockSchema
]);

export const createWikiTopicSchema = z.object({
    title: z.string().min(2, "O título deve ter pelo menos 2 caracteres.").max(120),
    slug: z
        .string()
        .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug deve conter apenas letras minúsculas, números e hífens.")
        .optional(),
    icon: z.string().max(60).nullable().optional(),
    order: z.number().int().min(0).default(0),
    isFolder: z.boolean().default(true),
    parentId: z.string().uuid("parentId inválido.").nullable().optional(),
    summary: z.string().max(1000).nullable().optional(),
    content: z.array(wikiBlockSchema).nullable().optional(),
    published: z.boolean().default(true)
});

export const updateWikiTopicSchema = createWikiTopicSchema.partial();

export type WikiBlock = z.infer<typeof wikiBlockSchema>;
export type CreateWikiTopicInput = z.infer<typeof createWikiTopicSchema>;
export type UpdateWikiTopicInput = z.infer<typeof updateWikiTopicSchema>;