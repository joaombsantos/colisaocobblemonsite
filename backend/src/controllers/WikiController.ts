import { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../config/prisma";
import { createWikiTopicSchema, updateWikiTopicSchema } from "../schemas/wikiSchema";
import fs from "fs";
import path from "path";
import { WIKI_UPLOADS_ROOT, resolveTopicSlugPath } from "../config/wikiUpload";

interface WikiTreeNode {
    id: string;
    title: string;
    slug: string;
    icon: string | null;
    order: number;
    isFolder: boolean;
    parentId: string | null;
    summary: string | null;
    published: boolean;
    children: WikiTreeNode[];
}

interface WikiMediaItem {
    name: string;
    folder: string;
    relativePath: string;
    url: string;
    sizeBytes: number;
    updatedAt: string;
}

function getParam(value: string | string[] | undefined): string | null {
    if (typeof value === "string" && value.trim().length > 0) {
        return value;
    }
    if (Array.isArray(value) && typeof value[0] === "string" && value[0].trim().length > 0) {
        return value[0];
    }
    return null;
}

function slugify(text: string): string {
    return text
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-");
}

function buildTree(
    items: Omit<WikiTreeNode, "children">[],
    parentId: string | null = null
): WikiTreeNode[] {
    return items
        .filter((item) => item.parentId === parentId)
        .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title))
        .map((item) => ({
            ...item,
            children: buildTree(items, item.id)
        }));
}

async function isDescendant(topicId: string, candidateParentId: string): Promise<boolean> {
    let currentId: string | null = candidateParentId;
    const visited = new Set<string>();

    while (currentId) {
        if (currentId === topicId) return true;
        if (visited.has(currentId)) return true;
        visited.add(currentId);

        const current: { parentId: string | null } | null = await prisma.wikiTopic.findUnique({
            where: { id: currentId },
            select: { parentId: true }
        });
        currentId = current?.parentId ?? null;
    }

    return false;
}

async function buildAutoSlug(title: string, parentId?: string | null): Promise<string> {
    const base = slugify(title);
    if (!parentId) return base;

    const parent: { slug: string } | null = await prisma.wikiTopic.findUnique({
        where: { id: parentId },
        select: { slug: true }
    });

    if (!parent) return base;
    return base.startsWith(`${parent.slug}-`) ? base : `${parent.slug}-${base}`;
}

function collectWikiImages(dir: string, acc: WikiMediaItem[] = []): WikiMediaItem[] {
    if (!fs.existsSync(dir)) return acc;

    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            collectWikiImages(fullPath, acc);
            continue;
        }

        if (!/\.(png|jpe?g|webp|gif)$/i.test(entry.name)) continue;

        const stat = fs.statSync(fullPath);
        const rel = path.relative(WIKI_UPLOADS_ROOT, fullPath).split(path.sep).join("/");
        const folder = path.posix.dirname(rel) === "." ? "" : path.posix.dirname(rel);

        acc.push({
            name: entry.name,
            folder,
            relativePath: rel,
            url: `/uploads/wiki/${rel}`,
            sizeBytes: stat.size,
            updatedAt: stat.mtime.toISOString()
        });
    }

    return acc;
}

export class WikiController {
    static async getTree(req: Request, res: Response) {
        try {
            const includeUnpublished = req.query.includeUnpublished === "true";

            const topics = await prisma.wikiTopic.findMany({
                where: includeUnpublished ? {} : { published: true },
                select: {
                    id: true,
                    title: true,
                    slug: true,
                    icon: true,
                    order: true,
                    isFolder: true,
                    parentId: true,
                    summary: true,
                    published: true
                },
                orderBy: [{ order: "asc" }, { title: "asc" }]
            });

            return res.status(200).json(buildTree(topics));
        } catch (error: any) {
            console.error("[WIKI] Erro em getTree:", error);
            return res.status(500).json({ message: error.message });
        }
    }

    static async getBySlug(req: Request, res: Response) {
        try {
            const slug = getParam(req.params.slug);
            if (!slug) {
                return res.status(400).json({ message: "Slug inválido." });
            }

            const includeUnpublished = req.query.includeUnpublished === "true";

            const topic = await prisma.wikiTopic.findUnique({
                where: { slug },
                include: {
                    children: {
                        where: includeUnpublished ? {} : { published: true },
                        orderBy: [{ order: "asc" }, { title: "asc" }],
                        select: {
                            id: true,
                            title: true,
                            slug: true,
                            icon: true,
                            order: true,
                            isFolder: true,
                            summary: true,
                            views: true
                        }
                    }
                }
            });

            if (!topic || (!topic.published && !includeUnpublished)) {
                return res.status(404).json({ message: "Tópico não encontrado." });
            }

            const breadcrumb: { id: string; title: string; slug: string }[] = [
                { id: topic.id, title: topic.title, slug: topic.slug }
            ];

            let currentParentId = topic.parentId;
            while (currentParentId) {
                const parent: { id: string; title: string; slug: string; parentId: string | null } | null =
                    await prisma.wikiTopic.findUnique({
                        where: { id: currentParentId },
                        select: { id: true, title: true, slug: true, parentId: true }
                    });
                if (!parent) break;
                breadcrumb.unshift({ id: parent.id, title: parent.title, slug: parent.slug });
                currentParentId = parent.parentId;
            }

            let views = topic.views;
            if (!includeUnpublished) {
                const updated = await prisma.wikiTopic.update({
                    where: { id: topic.id },
                    data: { views: { increment: 1 } },
                    select: { views: true }
                });
                views = updated.views;
            }

            return res.status(200).json({ ...topic, views, breadcrumb });
        } catch (error: any) {
            console.error("[WIKI] Erro em getBySlug:", error);
            return res.status(500).json({ message: error.message });
        }
    }

    static async getMostViewed(req: Request, res: Response) {
        try {
            const parsedLimit = Number(req.query.limit);
            const take =
                Number.isInteger(parsedLimit) && parsedLimit > 0 && parsedLimit <= 20
                    ? parsedLimit
                    : 6;

            const articles = await prisma.wikiTopic.findMany({
                where: {
                    published: true,
                    isFolder: false
                },
                orderBy: [{ views: "desc" }, { title: "asc" }],
                take,
                select: {
                    id: true,
                    title: true,
                    slug: true,
                    summary: true,
                    views: true,
                    parent: {
                        select: {
                            title: true,
                            slug: true
                        }
                    }
                }
            });

            return res.status(200).json(articles);
        } catch (error: any) {
            console.error("[WIKI] Erro em getMostViewed:", error);
            return res.status(500).json({ message: error.message });
        }
    }

    static async create(req: Request, res: Response) {
        try {
            const parsed = createWikiTopicSchema.safeParse(req.body);
            if (!parsed.success) {
                return res.status(400).json({
                    message: "Dados inválidos.",
                    errors: parsed.error.flatten()
                });
            }

            const data = parsed.data;
            const slug = data.slug || (await buildAutoSlug(data.title, data.parentId));

            if (data.parentId) {
                const parentExists = await prisma.wikiTopic.findUnique({
                    where: { id: data.parentId },
                    select: { id: true }
                });
                if (!parentExists) {
                    return res.status(404).json({ message: "Tópico pai não encontrado." });
                }
            }

            const created = await prisma.wikiTopic.create({
                data: {
                    title: data.title,
                    slug,
                    icon: data.icon ?? null,
                    order: data.order,
                    isFolder: data.isFolder,
                    parentId: data.parentId ?? null,
                    summary: data.summary ?? null,
                    content: data.content === null || data.content === undefined
                        ? Prisma.JsonNull
                        : data.content,
                    published: data.published
                }
            });

            return res.status(201).json(created);
        } catch (error: any) {
            if (error?.code === "P2002") {
                return res.status(409).json({ message: "Já existe um tópico com esse slug." });
            }
            console.error("[WIKI] Erro em create:", error);
            return res.status(500).json({ message: error.message });
        }
    }

    static async update(req: Request, res: Response) {
        try {
            const id = getParam(req.params.id);
            if (!id) {
                return res.status(400).json({ message: "ID inválido." });
            }

            const parsed = updateWikiTopicSchema.safeParse(req.body);
            if (!parsed.success) {
                return res.status(400).json({
                    message: "Dados inválidos.",
                    errors: parsed.error.flatten()
                });
            }

            const existing = await prisma.wikiTopic.findUnique({ where: { id } });
            if (!existing) {
                return res.status(404).json({ message: "Tópico não encontrado." });
            }

            const data = parsed.data;

            if (data.parentId !== undefined && data.parentId !== null) {
                if (data.parentId === id || (await isDescendant(id, data.parentId))) {
                    return res.status(400).json({
                        message: "Um tópico não pode ser movido para dentro de si mesmo ou de um subtópico."
                    });
                }

                const parentExists = await prisma.wikiTopic.findUnique({
                    where: { id: data.parentId },
                    select: { id: true }
                });
                if (!parentExists) {
                    return res.status(404).json({ message: "Tópico pai não encontrado." });
                }
            }

            const updated = await prisma.wikiTopic.update({
                where: { id },
                data: {
                    ...(data.title !== undefined && { title: data.title }),
                    ...(data.slug !== undefined && { slug: data.slug }),
                    ...(data.icon !== undefined && { icon: data.icon }),
                    ...(data.order !== undefined && { order: data.order }),
                    ...(data.isFolder !== undefined && { isFolder: data.isFolder }),
                    ...(data.parentId !== undefined && { parentId: data.parentId }),
                    ...(data.summary !== undefined && { summary: data.summary }),
                    ...(data.published !== undefined && { published: data.published }),
                    ...(data.content !== undefined && {
                        content: data.content === null ? Prisma.JsonNull : data.content
                    })
                }
            });

            return res.status(200).json(updated);
        } catch (error: any) {
            if (error?.code === "P2002") {
                return res.status(409).json({ message: "Já existe um tópico com esse slug." });
            }
            console.error("[WIKI] Erro em update:", error);
            return res.status(500).json({ message: error.message });
        }
    }

    static async remove(req: Request, res: Response) {
        try {
            const id = getParam(req.params.id);
            if (!id) {
                return res.status(400).json({ message: "ID inválido." });
            }

            const existing = await prisma.wikiTopic.findUnique({ where: { id } });
            if (!existing) {
                return res.status(404).json({ message: "Tópico não encontrado." });
            }

            await prisma.wikiTopic.delete({ where: { id } });
            return res.status(204).send();
        } catch (error: any) {
            console.error("[WIKI] Erro em remove:", error);
            return res.status(500).json({ message: error.message });
        }
    }

    static async uploadMedia(req: Request, res: Response) {
        try {
            if (!req.file) {
                return res.status(400).json({ message: "Nenhuma imagem enviada." });
            }

            const segments =
                (req as Request & { wikiFolderSegments?: string[] }).wikiFolderSegments ?? [];
            const relativePath = [...segments, req.file.filename].join("/");

            return res.status(201).json({
                name: req.file.filename,
                folder: segments.join("/"),
                relativePath,
                url: `/uploads/wiki/${relativePath}`,
                sizeBytes: req.file.size
            });
        } catch (error: any) {
            console.error("[WIKI] Erro em uploadMedia:", error);
            return res.status(500).json({ message: error.message });
        }
    }

    static async listMedia(req: Request, res: Response) {
        try {
            const topicId = getParam(
                typeof req.query.topicId === "string" ? req.query.topicId : undefined
            );
            const search =
                typeof req.query.search === "string" ? req.query.search.trim().toLowerCase() : "";

            let baseDir = WIKI_UPLOADS_ROOT;
            if (topicId) {
                const segments = await resolveTopicSlugPath(topicId);
                if (!segments) {
                    return res.status(404).json({ message: "Tópico não encontrado." });
                }
                baseDir = path.resolve(WIKI_UPLOADS_ROOT, ...segments);
            }

            const items = collectWikiImages(baseDir)
                .filter((item) =>
                    search.length === 0
                        ? true
                        : item.name.toLowerCase().includes(search) ||
                        item.relativePath.toLowerCase().includes(search)
                )
                .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

            return res.status(200).json(items);
        } catch (error: any) {
            console.error("[WIKI] Erro em listMedia:", error);
            return res.status(500).json({ message: error.message });
        }
    }
}