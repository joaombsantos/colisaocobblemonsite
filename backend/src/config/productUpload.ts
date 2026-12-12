import fs from "fs";
import path from "path";
import multer from "multer";

export const PRODUCT_UPLOADS_ROOT = path.resolve(process.cwd(), "uploads", "products");

function sanitizeFileBase(name: string): string {
    return name
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9-_]+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "");
}

const allowedMimeTypes = new Set([
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/gif"
]);

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
        fs.mkdirSync(PRODUCT_UPLOADS_ROOT, { recursive: true });
        cb(null, PRODUCT_UPLOADS_ROOT);
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase() || ".png";
        const customRaw =
            typeof req.body?.imageName === "string" ? req.body.imageName : "";
        const base =
            sanitizeFileBase(customRaw) ||
            sanitizeFileBase(path.basename(file.originalname, ext)) ||
            `produto-${Date.now()}`;

        const candidate = `${base}${ext}`;
        const fullPath = path.join(PRODUCT_UPLOADS_ROOT, candidate);

        if (fs.existsSync(fullPath)) {
            cb(null, `${base}-${Date.now()}${ext}`);
            return;
        }

        cb(null, candidate);
    }
});

export const productImageUpload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
        if (!allowedMimeTypes.has(file.mimetype)) {
            cb(new Error("Formato inválido. Envie PNG, JPG, WEBP ou GIF."));
            return;
        }
        cb(null, true);
    }
});