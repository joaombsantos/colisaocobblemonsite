import fs from "fs";
import path from "path";
import multer from "multer";
import { Request } from "express";
import { prisma } from "./prisma";

export const WIKI_UPLOADS_ROOT = path.resolve(process.cwd(), "uploads", "wiki");

const ALLOWED_MIME_TYPES = new Set([
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/gif"
]);

function sanitizeSegment(value: string): string {
    return value
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9-_]/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "");
}

function getParam(value: string | string[] | undefined): string | null {
    if (typeof value === "string" && value.trim().length > 0) return value;
    if (Array.isArray(value) && typeof value[0] === "string" && value[0].trim().length > 0) {
        return value[0];
    }
    return null;
}

export async function resolveTopicSlugPath(topicId: string): Promise<string[] | null> {
    const segments: string[] = [];
    const visited = new Set<string>();
    let currentId: string | null = topicId;

    while (currentId) {
        if (visited.has(currentId)) break;
        visited.add(currentId);

        const node: { slug: string; parentId: string | null } | null =
            await prisma.wikiTopic.findUnique({
                where: { id: currentId },
                select: { slug: true, parentId: true }
            });

        if (!node) {
            return segments.length > 0 ? segments : null;
        }

        segments.unshift(sanitizeSegment(node.slug));
        currentId = node.parentId;
    }

    return segments.length > 0 ? segments : null;
}

function resolveSafeWikiDir(segments: string[]): string {
    const targetDir = path.resolve(WIKI_UPLOADS_ROOT, ...segments);
    if (!targetDir.startsWith(WIKI_UPLOADS_ROOT + path.sep) && targetDir !== WIKI_UPLOADS_ROOT) {
        throw new Error("Caminho de upload inválido.");
    }
    return targetDir;
}

const storage = multer.diskStorage({
    destination: async (req: Request, _file, cb) => {
        try {
            const topicId = getParam(req.params.topicId);
            if (!topicId) {
                return cb(new Error("topicId é obrigatório para upload."), "");
            }

            const segments = await resolveTopicSlugPath(topicId);
            if (!segments) {
                return cb(new Error("Tópico não encontrado."), "");
            }

            const targetDir = resolveSafeWikiDir(segments);
            fs.mkdirSync(targetDir, { recursive: true });

            (req as Request & { wikiFolderSegments?: string[] }).wikiFolderSegments = segments;
            return cb(null, targetDir);
        } catch (error) {
            return cb(error as Error, "");
        }
    },
    filename: (req: Request, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase() || ".png";
        const rawBase = path.basename(file.originalname, path.extname(file.originalname));
        const customName =
            typeof req.body?.imageName === "string" && req.body.imageName.trim().length > 0
                ? req.body.imageName
                : rawBase;

        const safeBase = sanitizeSegment(customName) || "imagem";
        const segments =
            (req as Request & { wikiFolderSegments?: string[] }).wikiFolderSegments ?? [];
        const targetDir = resolveSafeWikiDir(segments);

        // Evita sobrescrever silenciosamente uma imagem existente com o mesmo nome
        let finalName = `${safeBase}${ext}`;
        let counter = 1;
        while (fs.existsSync(path.join(targetDir, finalName))) {
            finalName = `${safeBase}-${counter}${ext}`;
            counter += 1;
        }

        return cb(null, finalName);
    }
});

export const wikiImageUpload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
        if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
            return cb(new Error("Formato inválido. Envie PNG, JPG, WEBP ou GIF."));
        }
        return cb(null, true);
    }
});