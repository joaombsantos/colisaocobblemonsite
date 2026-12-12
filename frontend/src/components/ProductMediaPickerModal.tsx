import { useEffect, useState } from "react";
import { AlertTriangle, Image as ImageIcon, Loader2, Search, Upload, X } from "lucide-react";

interface ProductMediaItem {
    name: string;
    url: string;
    sizeBytes: number;
    updatedAt?: string;
}

interface ProductMediaPickerModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (url: string) => void;
    onUnauthorized: () => void;
    apiUrl: string;
    getAuthHeaders: () => Record<string, string>;
}

function resolveProductMediaUrl(url: string, apiUrl: string): string {
    if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) {
        return url;
    }
    return `${apiUrl}${url.startsWith("/") ? "" : "/"}${url}`;
}

export function ProductMediaPickerModal({
    isOpen,
    onClose,
    onSelect,
    onUnauthorized,
    apiUrl,
    getAuthHeaders
}: ProductMediaPickerModalProps) {
    const [tab, setTab] = useState<"library" | "upload">("library");
    const [items, setItems] = useState<ProductMediaItem[]>([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(false);

    const [file, setFile] = useState<File | null>(null);
    const [imageName, setImageName] = useState("");
    const [uploading, setUploading] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const loadMedia = async (query = "") => {
        setLoading(true);
        setErrorMsg(null);
        try {
            const qs = query.trim() ? `?search=${encodeURIComponent(query.trim())}` : "";
            const res = await fetch(`${apiUrl}/api/products/media${qs}`, {
                headers: getAuthHeaders()
            });
            if (res.status === 401) {
                onUnauthorized();
                return;
            }
            if (!res.ok) throw new Error("Falha ao listar imagens de produtos.");
            const data: ProductMediaItem[] = await res.json();
            setItems(Array.isArray(data) ? data : []);
        } catch (err: any) {
            setErrorMsg(err?.message || "Erro ao carregar galeria.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!isOpen) return;
        loadMedia(search);
    }, [isOpen]);

    if (!isOpen) return null;

    const handleUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!file) {
            setErrorMsg("Selecione um arquivo de imagem.");
            return;
        }

        setUploading(true);
        setErrorMsg(null);

        try {
            const formData = new FormData();
            if (imageName.trim()) {
                formData.append("imageName", imageName.trim());
            }
            formData.append("image", file);

            const res = await fetch(`${apiUrl}/api/products/media`, {
                method: "POST",
                headers: getAuthHeaders(),
                body: formData
            });

            if (res.status === 401) {
                onUnauthorized();
                return;
            }

            const data = await res.json();
            if (!res.ok) {
                throw new Error(data?.message || "Erro ao enviar imagem.");
            }

            setFile(null);
            setImageName("");
            onSelect(data.url);
            onClose();
        } catch (err: any) {
            setErrorMsg(err?.message || "Falha no upload.");
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
            <div className="w-full max-w-3xl max-h-[85vh] flex flex-col rounded-xl border border-secondary/20 bg-background text-foreground shadow-2xl overflow-hidden">
                <div className="flex items-center justify-between border-b border-secondary/20 px-6 py-4">
                    <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                        <ImageIcon className="h-5 w-5 text-button" />
                        Imagens de Produtos
                    </h3>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-1.5 text-foreground/60 hover:bg-secondary/15 hover:text-foreground cursor-pointer"
                        aria-label="Fechar modal de imagens"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="flex gap-2 border-b border-secondary/20 px-6 py-3">
                    <button
                        type="button"
                        onClick={() => setTab("library")}
                        className={`rounded-lg px-4 py-2 font-body text-xs font-bold transition-colors cursor-pointer ${
                            tab === "library"
                                ? "bg-button text-bright_text"
                                : "text-foreground/70 hover:bg-secondary/15"
                        }`}
                    >
                        Reaproveitar existente
                    </button>
                    <button
                        type="button"
                        onClick={() => setTab("upload")}
                        className={`rounded-lg px-4 py-2 font-body text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${
                            tab === "upload"
                                ? "bg-button text-bright_text"
                                : "text-foreground/70 hover:bg-secondary/15"
                        }`}
                    >
                        <Upload className="h-3.5 w-3.5" />
                        Fazer upload
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                    {errorMsg && (
                        <div className="p-3 rounded-lg border bg-red-500/10 border-red-500/30 text-red-500 flex items-center justify-between text-xs font-body">
                            <div className="flex items-center gap-2">
                                <AlertTriangle className="w-4 h-4 shrink-0" />
                                <span>{errorMsg}</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => setErrorMsg(null)}
                                className="cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    )}

                    {tab === "library" ? (
                        <>
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    loadMedia(search);
                                }}
                                className="flex gap-2"
                            >
                                <div className="relative flex-1">
                                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground/50" />
                                    <input
                                        type="search"
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        placeholder="Filtrar por nome do arquivo..."
                                        className="w-full rounded-lg border border-secondary/30 bg-background py-2 pl-9 pr-3 font-body text-sm text-foreground focus:border-button focus:outline-none"
                                    />
                                </div>
                                <button
                                    type="submit"
                                    className="rounded-lg bg-button px-4 py-2 font-body text-xs font-bold text-bright_text cursor-pointer"
                                >
                                    Buscar
                                </button>
                            </form>

                            {loading ? (
                                <div className="flex items-center justify-center py-12 text-sm text-foreground/60 gap-2">
                                    <Loader2 className="w-5 h-5 animate-spin text-button" />
                                    <span>Carregando imagens...</span>
                                </div>
                            ) : items.length === 0 ? (
                                <p className="font-body text-sm text-foreground/60 py-10 text-center">
                                    Nenhuma imagem encontrada em uploads/products.
                                </p>
                            ) : (
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                    {items.map((item) => (
                                        <button
                                            key={item.name}
                                            type="button"
                                            onClick={() => {
                                                onSelect(item.url);
                                                onClose();
                                            }}
                                            className="group overflow-hidden rounded-lg border border-secondary/20 bg-background text-left transition-colors hover:border-button cursor-pointer"
                                        >
                                            <div className="aspect-video w-full overflow-hidden bg-secondary/10">
                                                <img
                                                    src={resolveProductMediaUrl(item.url, apiUrl)}
                                                    alt={item.name}
                                                    className="h-full w-full object-contain p-1 transition-transform group-hover:scale-105"
                                                />
                                            </div>
                                            <div className="p-2.5">
                                                <p className="truncate font-body text-xs font-bold text-foreground">
                                                    {item.name}
                                                </p>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </>
                    ) : (
                        <form onSubmit={handleUpload} className="space-y-4">
                            <div className="space-y-1.5">
                                <label className="block font-body text-xs font-bold text-foreground/70">
                                    Arquivo (PNG, JPG, WEBP ou GIF — máx. 5 MB)
                                </label>
                                <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp,image/gif"
                                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                                    className="w-full rounded-lg border border-secondary/30 bg-background px-3 py-2 font-body text-sm"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="block font-body text-xs font-bold text-foreground/70">
                                    Nome do arquivo (opcional, sem extensão)
                                </label>
                                <input
                                    type="text"
                                    value={imageName}
                                    onChange={(e) => setImageName(e.target.value)}
                                    placeholder="Ex: vip-campeao"
                                    className="w-full rounded-lg border border-secondary/30 bg-background px-3 py-2 font-body text-sm text-foreground focus:border-button focus:outline-none"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={uploading || !file}
                                className="rounded-lg bg-button px-5 py-2.5 font-body text-xs font-bold text-bright_text disabled:opacity-50 cursor-pointer"
                            >
                                {uploading ? "Enviando..." : "Enviar e usar imagem"}
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}