import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    AlertTriangle,
    ArrowDown,
    ArrowLeft,
    ArrowUp,
    CheckCircle2,
    FileText,
    Folder,
    Heading2,
    Image as ImageIcon,
    Loader2,
    Plus,
    Save,
    Text,
    Trash2,
    X
} from "lucide-react";
import { Header } from "@/components/Header";
import { Box } from "@/components/Box";
import { WikiMediaPickerModal } from "../components/WikiMediaPickerModal";
import {
    resolveWikiImageUrl,
    type WikiBlock,
    type WikiTopicDetail,
    type WikiTreeNode
} from "../types/wiki";

interface FlatTopicOption {
    id: string;
    title: string;
    slug: string;
    depth: number;
    isFolder: boolean;
    published: boolean;
}

function FieldHelp({ text }: { text: string }) {
    return (
        <span className="relative inline-flex items-center group align-middle">
            <span
                tabIndex={0}
                aria-label={text}
                className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-secondary/40 bg-secondary/15 text-[10px] font-bold leading-none text-foreground/75 transition-colors hover:border-button hover:text-button focus:border-button focus:text-button focus:outline-none cursor-help select-none normal-case"
            >
                ?
            </span>
            <span
                role="tooltip"
                className="pointer-events-none invisible opacity-0 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 transition-opacity duration-150 absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-40 w-64 rounded-lg border border-secondary/30 bg-background p-2.5 text-left font-body text-[11px] font-normal leading-relaxed text-foreground shadow-xl normal-case"
            >
                {text}
            </span>
        </span>
    );
}

function flattenTree(
    nodes: WikiTreeNode[],
    depth = 0,
    acc: FlatTopicOption[] = []
): FlatTopicOption[] {
    for (const node of nodes) {
        acc.push({
            id: node.id,
            title: node.title,
            slug: node.slug,
            depth,
            isFolder: node.isFolder,
            published: node.published
        });
        if (node.children.length > 0) {
            flattenTree(node.children, depth + 1, acc);
        }
    }
    return acc;
}

function AutoResizeTextarea({
    value,
    onChange,
    placeholder,
    className
}: {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    className?: string;
}) {
    const textareaRef = useRef<HTMLTextAreaElement | null>(null);

    useLayoutEffect(() => {
        const el = textareaRef.current;
        if (!el) return;
        el.style.height = "auto";
        el.style.height = `${el.scrollHeight}px`;
    }, [value]);

    return (
        <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className={`overflow-hidden resize-none min-h-24 ${className ?? ""}`}
        />
    );
}

function createBlockId(): string {
    return typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function AdminWiki() {
    const navigate = useNavigate();
    const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:3333";

    const [tree, setTree] = useState<WikiTreeNode[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const [editingId, setEditingId] = useState<string | null>(null);
    const [title, setTitle] = useState("");
    const [slug, setSlug] = useState("");
    const [parentId, setParentId] = useState<string>("");
    const [order, setOrder] = useState<number>(0);
    const [isFolder, setIsFolder] = useState(false);
    const [published, setPublished] = useState(true);
    const [summary, setSummary] = useState("");
    const [blocks, setBlocks] = useState<WikiBlock[]>([]);

    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);

    const [mediaTargetBlockId, setMediaTargetBlockId] = useState<string | null>(null);

    const getAuthHeaders = useCallback((): Record<string, string> => {
        const token = localStorage.getItem("@ColisaoCobblemon:token");
        return token ? { Authorization: `Bearer ${token}` } : {};
    }, []);

    const flatTopics = useMemo(() => flattenTree(tree), [tree]);

    const loadTree = useCallback(async () => {
        const token = localStorage.getItem("@ColisaoCobblemon:token");
        if (!token) {
            navigate("/admin/login");
            return;
        }

        setIsLoading(true);
        setError(null);
        try {
            const res = await fetch(`${apiUrl}/api/wiki/tree?includeUnpublished=true`, {
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                }
            });

            if (res.status === 401) {
                navigate("/admin/login");
                return;
            }
            if (!res.ok) {
                throw new Error("Erro ao carregar árvore da Wiki.");
            }

            const data: WikiTreeNode[] = await res.json();
            setTree(Array.isArray(data) ? data : []);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    }, [apiUrl, navigate]);

    useEffect(() => {
        loadTree();
    }, [loadTree]);

    const resetForm = (defaultParentId = "") => {
        setEditingId(null);
        setTitle("");
        setSlug("");
        setParentId(defaultParentId);
        setOrder(0);
        setIsFolder(false);
        setPublished(true);
        setSummary("");
        setBlocks([]);
        setError(null);
        setSuccessMsg(null);
    };

    const selectTopic = async (topicSlug: string) => {
        setError(null);
        setSuccessMsg(null);
        try {
            const res = await fetch(
                `${apiUrl}/api/wiki/${encodeURIComponent(topicSlug)}?includeUnpublished=true`,
                { headers: getAuthHeaders() }
            );
            if (res.status === 401) {
                navigate("/admin/login");
                return;
            }
            if (!res.ok) throw new Error("Não foi possível carregar este tópico.");
            const data: WikiTopicDetail = await res.json();

            setEditingId(data.id);
            setTitle(data.title);
            setSlug(data.slug);
            setParentId(data.parentId ?? "");
            setOrder(data.order);
            setIsFolder(data.isFolder);
            setPublished(data.published);
            setSummary(data.summary ?? "");
            setBlocks(Array.isArray(data.content) ? data.content : []);
        } catch (err: any) {
            setError(err?.message || "Erro ao abrir tópico.");
        }
    };

    const addBlock = (type: WikiBlock["type"]) => {
        const id = createBlockId();
        if (type === "heading") {
            setBlocks((prev) => [...prev, { id, type: "heading", level: 2, text: "" }]);
            return;
        }
        if (type === "paragraph") {
            setBlocks((prev) => [...prev, { id, type: "paragraph", text: "" }]);
            return;
        }
        setBlocks((prev) => [
            ...prev,
            { id, type: "image", url: "", alt: "", caption: "", size: "medium", align: "center" }
        ]);
    };

    const updateBlock = (id: string, patch: Partial<WikiBlock>) => {
        setBlocks((prev) =>
            prev.map((block) => (block.id === id ? ({ ...block, ...patch } as WikiBlock) : block))
        );
    };

    const moveBlock = (index: number, direction: -1 | 1) => {
        const target = index + direction;
        if (target < 0 || target >= blocks.length) return;
        setBlocks((prev) => {
            const copy = [...prev];
            const [moved] = copy.splice(index, 1);
            copy.splice(target, 0, moved);
            return copy;
        });
    };

    const removeBlock = (id: string) => {
        setBlocks((prev) => prev.filter((block) => block.id !== id));
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim()) {
            setError("Informe um título.");
            return;
        }

        setSaving(true);
        setError(null);
        setSuccessMsg(null);

        const payload = {
            title: title.trim(),
            ...(slug.trim() ? { slug: slug.trim() } : {}),
            parentId: parentId || null,
            order: Number.isFinite(Number(order)) ? Number(order) : 0,
            isFolder,
            published,
            summary: summary.trim() ? summary.trim() : null,
            content: blocks.length > 0 ? blocks : null
        };

        try {
            const url = editingId ? `${apiUrl}/api/wiki/${editingId}` : `${apiUrl}/api/wiki`;
            const method = editingId ? "PATCH" : "POST";

            const res = await fetch(url, {
                method,
                headers: {
                    "Content-Type": "application/json",
                    ...getAuthHeaders()
                },
                body: JSON.stringify(payload)
            });

            if (res.status === 401) {
                navigate("/admin/login");
                return;
            }

            const data = await res.json();
            if (!res.ok) {
                throw new Error(data?.message || "Erro ao salvar tópico.");
            }

            setEditingId(data.id);
            setSlug(data.slug);
            await loadTree();
            setSuccessMsg(editingId ? "Alterações salvas." : `Criado com slug "${data.slug}".`);
        } catch (err: any) {
            setError(err?.message || "Falha ao salvar.");
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!editingId) return;
        const confirmed = window.confirm(
            `Excluir "${title}" permanentemente? Subtópicos vinculados também podem ser afetados.`
        );
        if (!confirmed) return;

        setDeleting(true);
        setError(null);
        setSuccessMsg(null);
        try {
            const res = await fetch(`${apiUrl}/api/wiki/${editingId}`, {
                method: "DELETE",
                headers: getAuthHeaders()
            });
            if (res.status === 401) {
                navigate("/admin/login");
                return;
            }
            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data?.message || "Erro ao excluir tópico.");
            }

            resetForm();
            await loadTree();
            setSuccessMsg("Tópico excluído.");
        } catch (err: any) {
            setError(err?.message || "Falha ao excluir.");
        } finally {
            setDeleting(false);
        }
    };

    return (
        <div className="min-h-[80vh] max-w-6xl mx-auto px-4 py-24">
            <Header />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-secondary/20">
                <div>
                    <button
                        type="button"
                        onClick={() => navigate("/admin")}
                        className="inline-flex items-center gap-1.5 text-sm font-bold text-foreground/60 hover:text-button transition-colors mb-2 cursor-pointer"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Voltar ao Painel
                    </button>
                    <h1 className="text-3xl font-bold text-foreground">Gerenciar Wiki</h1>
                    <p className="text-sm text-foreground/60 font-body mt-1">
                        Crie, edite e exclua tópicos, subtópicos e artigos da Wiki do servidor
                    </p>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                    {editingId && (
                        <button
                            type="button"
                            onClick={() => resetForm(editingId)}
                            className="inline-flex items-center gap-1.5 bg-background border border-secondary/30 hover:border-button text-xs font-bold text-foreground px-3.5 py-2.5 rounded-xl transition-colors cursor-pointer"
                        >
                            <Plus className="w-4 h-4 text-button" />
                            Subtópico em "{title}"
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => resetForm()}
                        className="inline-flex items-center gap-1.5 bg-button text-bright_text text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm cursor-pointer"
                    >
                        <Plus className="w-4 h-4" />
                        Novo Tópico
                    </button>
                </div>
            </div>

            {error && (
                <div className="mt-6 p-4 rounded-lg border bg-red-500/10 border-red-500/30 text-red-500 flex items-center justify-between text-sm font-body">
                    <div className="flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>{error}</span>
                    </div>
                    <button type="button" onClick={() => setError(null)} className="cursor-pointer">
                        <X className="w-4 h-4" />
                    </button>
                </div>
            )}

            {successMsg && (
                <div className="mt-6 p-4 rounded-lg border bg-emerald-500/10 border-emerald-500/30 text-emerald-500 flex items-center justify-between text-sm font-body">
                    <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{successMsg}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setSuccessMsg(null)}
                        className="cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            )}

            {isLoading ? (
                <div className="flex items-center justify-center py-24 text-foreground/60 gap-2">
                    <Loader2 className="w-6 h-6 animate-spin text-button" />
                    <span>Carregando estrutura da Wiki...</span>
                </div>
            ) : (
                <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                    <Box
                        color="bg-background"
                        className="lg:col-span-1 border border-secondary/20 rounded-xl p-6! shadow-sm text-left!"
                    >
                        <div className="w-full space-y-4">
                            <div className="flex items-center justify-between pb-3 border-b border-secondary/15">
                                <h2 className="text-lg font-bold text-foreground">Tópicos</h2>
                                <span className="text-xs font-bold text-foreground/60">
                                    {flatTopics.length}
                                </span>
                            </div>

                            {flatTopics.length === 0 ? (
                                <p className="text-sm text-foreground/60 font-body py-8 text-center">
                                    Nenhum tópico cadastrado ainda.
                                </p>
                            ) : (
                                <div className="space-y-1 max-h-[65vh] overflow-y-auto pr-1">
                                    {flatTopics.map((item) => {
                                        const active = item.id === editingId;
                                        return (
                                            <button
                                                key={item.id}
                                                type="button"
                                                onClick={() => selectTopic(item.slug)}
                                                style={{ paddingLeft: `${item.depth * 14 + 10}px` }}
                                                className={`w-full flex items-center gap-2 rounded-lg pr-3 py-2 text-left font-body text-sm transition-colors cursor-pointer ${active
                                                    ? "bg-button text-bright_text font-bold"
                                                    : "text-foreground/80 hover:bg-secondary/10"
                                                    }`}
                                            >
                                                {item.isFolder ? (
                                                    <Folder className="w-4 h-4 shrink-0" />
                                                ) : (
                                                    <FileText className="w-4 h-4 shrink-0" />
                                                )}
                                                <span className="flex-1 truncate">{item.title}</span>
                                                {!item.published && (
                                                    <span className="text-[10px] font-bold opacity-75">
                                                        rascunho
                                                    </span>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </Box>

                    <Box
                        color="bg-background"
                        className="lg:col-span-2 border border-secondary/20 rounded-xl p-6! shadow-sm text-left!"
                    >
                        <form onSubmit={handleSave} className="w-full space-y-6">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-secondary/15">
                                <div>
                                    <h2 className="text-lg font-bold text-foreground">
                                        {editingId ? `Editando: ${title}` : "Novo Tópico / Artigo"}
                                    </h2>
                                    <p className="text-xs text-foreground/60 font-body">
                                        Deixe o slug vazio ao criar para gerar automaticamente com o prefixo do pai (ex: kanto-breed)
                                    </p>
                                </div>

                                {editingId && (
                                    <button
                                        type="button"
                                        onClick={handleDelete}
                                        disabled={deleting}
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs font-bold text-red-500 hover:bg-red-500/20 disabled:opacity-50 self-start sm:self-auto cursor-pointer"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                        {deleting ? "Excluindo..." : "Excluir"}
                                    </button>
                                )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground/60 uppercase">
                                        Título
                                        <FieldHelp text="Nome visível no menu lateral, nos cards, no breadcrumb e no título principal da página da Wiki. Campo obrigatório." />
                                    </label>
                                    <input
                                        type="text"
                                        value={title}
                                        onChange={(e) => setTitle(e.target.value)}
                                        placeholder="Ex: Breed"
                                        className="w-full px-3.5 py-2 rounded-lg bg-background border border-secondary/30 text-sm text-foreground font-body focus:outline-none focus:border-button"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground/60 uppercase">
                                        Slug (opcional na criação)
                                        <FieldHelp text="Identificador único usado na URL /wiki/:slug. Se ficar vazio na criação, é gerado automaticamente com o prefixo do tópico pai (ex: kanto-breed). Na edição, alterá-lo muda o link público." />
                                    </label>
                                    <input
                                        type="text"
                                        value={slug}
                                        onChange={(e) => setSlug(e.target.value)}
                                        placeholder="Ex: kanto-breed"
                                        className="w-full px-3.5 py-2 rounded-lg bg-background border border-secondary/30 text-sm text-foreground font-mono focus:outline-none focus:border-button"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground/60 uppercase">
                                        Tópico Pai
                                        <FieldHelp text="Define a posição na hierarquia. Deixe em Raiz para exibir em Tópicos principais na entrada da Wiki, ou escolha outro item para aninhar como subtópico." />
                                    </label>
                                    <select
                                        value={parentId}
                                        onChange={(e) => setParentId(e.target.value)}
                                        className="w-full px-3.5 py-2 rounded-lg bg-background border border-secondary/30 text-sm text-foreground font-body focus:outline-none focus:border-button cursor-pointer"
                                    >
                                        <option value="">Raiz (Tópico principal)</option>
                                        {flatTopics
                                            .filter((opt) => opt.id !== editingId)
                                            .map((opt) => (
                                                <option key={opt.id} value={opt.id}>
                                                    {"— ".repeat(opt.depth)}
                                                    {opt.title} ({opt.slug})
                                                </option>
                                            ))}
                                    </select>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground/60 uppercase">
                                        Ordem
                                        <FieldHelp text="Número inteiro que ordena itens no mesmo nível (menores vêm primeiro, com desempate alfabético pelo título). Usar passos como 0, 10 e 20 facilita inserir novos itens no meio." />
                                    </label>
                                    <input
                                        type="number"
                                        value={order}
                                        onChange={(e) => setOrder(Number(e.target.value))}
                                        className="w-full px-3.5 py-2 rounded-lg bg-background border border-secondary/30 text-sm text-foreground font-body focus:outline-none focus:border-button"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-wrap gap-6 text-sm font-body text-foreground/80">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={isFolder}
                                        onChange={(e) => setIsFolder(e.target.checked)}
                                    />
                                    <span>É pasta de categoria</span>
                                    <FieldHelp text="Marca o item como agrupador estrutural (ícone de pasta). Continua aceitando resumo, blocos e subtópicos, mas fica fora do ranking Mais acessados." />
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={published}
                                        onChange={(e) => setPublished(e.target.checked)}
                                    />
                                    <span>Publicado</span>
                                    <FieldHelp text="Quando marcado, o item fica visível na Wiki pública. Desmarcado, permanece salvo como rascunho apenas neste painel." />
                                </label>
                            </div>

                            <div className="space-y-1.5">
                                <label className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground/60 uppercase">
                                    Resumo
                                    <FieldHelp text="Descrição curta opcional exibida nos cards de Tópicos principais, Mais acessados, Subtópicos e logo abaixo do título do artigo." />
                                </label>
                                <textarea
                                    rows={2}
                                    value={summary}
                                    onChange={(e) => setSummary(e.target.value)}
                                    placeholder="Descrição curta exibida nos cards e abaixo do título..."
                                    className="w-full px-3.5 py-2 rounded-lg bg-background border border-secondary/30 text-sm text-foreground font-body focus:outline-none focus:border-button"
                                />
                            </div>

                            <div className="space-y-4 pt-5 border-t border-secondary/15">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <h3 className="inline-flex items-center gap-1.5 text-base font-bold text-foreground">
                                        Conteúdo em Blocos
                                        <FieldHelp text="Lista ordenada de subtítulos, parágrafos e imagens renderizados no corpo do artigo. Use as setas para reordenar e a lixeira para remover cada bloco." />
                                    </h3>
                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            onClick={() => addBlock("heading")}
                                            className="inline-flex items-center gap-1.5 rounded-lg border border-secondary/30 bg-background px-3 py-1.5 text-xs font-bold text-foreground hover:border-button cursor-pointer"
                                        >
                                            <Heading2 className="w-3.5 h-3.5 text-button" />
                                            Subtítulo
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => addBlock("paragraph")}
                                            className="inline-flex items-center gap-1.5 rounded-lg border border-secondary/30 bg-background px-3 py-1.5 text-xs font-bold text-foreground hover:border-button cursor-pointer"
                                        >
                                            <Text className="w-3.5 h-3.5 text-button" />
                                            Parágrafo
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => addBlock("image")}
                                            className="inline-flex items-center gap-1.5 rounded-lg border border-secondary/30 bg-background px-3 py-1.5 text-xs font-bold text-foreground hover:border-button cursor-pointer"
                                        >
                                            <ImageIcon className="w-3.5 h-3.5 text-button" />
                                            Imagem
                                        </button>
                                    </div>
                                </div>

                                {blocks.length === 0 ? (
                                    <p className="text-sm text-foreground/60 font-body py-6 text-center">
                                        Nenhum bloco adicionado.
                                    </p>
                                ) : (
                                    <div className="space-y-3">
                                        {blocks.map((block, index) => (
                                            <div
                                                key={block.id}
                                                className="rounded-xl border border-secondary/20 bg-secondary/5 p-4 space-y-3"
                                            >
                                                <div className="flex items-center justify-between">
                                                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-button">
                                                        {block.type === "heading"
                                                            ? "Subtítulo"
                                                            : block.type === "paragraph"
                                                                ? "Parágrafo"
                                                                : "Imagem"}
                                                        <FieldHelp
                                                            text={
                                                                block.type === "heading"
                                                                    ? "Escolha o nível hierárquico (H2 para seções principais, H3/H4 para subseções) e o texto do título."
                                                                    : block.type === "paragraph"
                                                                        ? "Bloco de texto corrido exibido no corpo do artigo na posição atual."
                                                                        : "Informe o caminho em /uploads/wiki/... ou use Escolher / Enviar (disponível para upload após salvar o tópico). Ajuste tamanho, alinhamento e legenda opcional."
                                                            }
                                                        />
                                                    </span>
                                                    <div className="flex items-center gap-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => moveBlock(index, -1)}
                                                            disabled={index === 0}
                                                            className="rounded-lg p-1 text-foreground/70 hover:bg-secondary/15 disabled:opacity-30 cursor-pointer"
                                                            aria-label="Mover bloco para cima"
                                                        >
                                                            <ArrowUp className="w-3.5 h-3.5" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => moveBlock(index, 1)}
                                                            disabled={index === blocks.length - 1}
                                                            className="rounded-lg p-1 text-foreground/70 hover:bg-secondary/15 disabled:opacity-30 cursor-pointer"
                                                            aria-label="Mover bloco para baixo"
                                                        >
                                                            <ArrowDown className="w-3.5 h-3.5" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => removeBlock(block.id)}
                                                            className="rounded-lg p-1 text-red-500 hover:bg-red-500/15 cursor-pointer"
                                                            aria-label="Remover bloco"
                                                        >
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                </div>

                                                {block.type === "heading" && (
                                                    <div className="flex flex-col sm:flex-row gap-2">
                                                        <select
                                                            value={block.level}
                                                            onChange={(e) =>
                                                                updateBlock(block.id, {
                                                                    level: Number(e.target.value) as
                                                                        | 2
                                                                        | 3
                                                                        | 4
                                                                })
                                                            }
                                                            className="rounded-lg border border-secondary/30 bg-background px-3 py-2 font-body text-sm focus:outline-none focus:border-button cursor-pointer"
                                                        >
                                                            <option value={2}>H2</option>
                                                            <option value={3}>H3</option>
                                                            <option value={4}>H4</option>
                                                        </select>
                                                        <input
                                                            type="text"
                                                            value={block.text}
                                                            onChange={(e) =>
                                                                updateBlock(block.id, {
                                                                    text: e.target.value
                                                                })
                                                            }
                                                            placeholder="Texto do subtítulo..."
                                                            className="flex-1 rounded-lg border border-secondary/30 bg-background px-3 py-2 font-body text-sm focus:outline-none focus:border-button"
                                                        />
                                                    </div>
                                                )}

                                                {block.type === "paragraph" && (
                                                    <AutoResizeTextarea
                                                        value={block.text}
                                                        onChange={(nextText) =>
                                                            updateBlock(block.id, {
                                                                text: nextText
                                                            })
                                                        }
                                                        placeholder="Escreva o conteúdo do parágrafo..."
                                                        className="w-full rounded-lg border border-secondary/30 bg-background px-3 py-2 font-body text-sm focus:outline-none focus:border-button"
                                                    />
                                                )}

                                                {block.type === "image" && (
                                                    <div className="space-y-3">
                                                        <div className="flex flex-wrap gap-2">
                                                            <input
                                                                type="text"
                                                                value={block.url}
                                                                onChange={(e) =>
                                                                    updateBlock(block.id, {
                                                                        url: e.target.value
                                                                    })
                                                                }
                                                                placeholder="/uploads/wiki/topico/subtopico/imagem.png"
                                                                className="flex-1 min-w-52 rounded-lg border border-secondary/30 bg-background px-3 py-2 text-xs font-mono focus:outline-none focus:border-button"
                                                            />
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setMediaTargetBlockId(block.id)
                                                                }
                                                                className="rounded-lg bg-button px-3.5 py-2 font-body text-xs font-bold text-bright_text cursor-pointer"
                                                            >
                                                                Escolher / Enviar
                                                            </button>
                                                        </div>

                                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                                            <select
                                                                value={block.size}
                                                                onChange={(e) =>
                                                                    updateBlock(block.id, {
                                                                        size: e.target.value as
                                                                            | "small"
                                                                            | "medium"
                                                                            | "large"
                                                                            | "full"
                                                                    })
                                                                }
                                                                className="rounded-lg border border-secondary/30 bg-background px-3 py-2 font-body text-xs focus:outline-none focus:border-button cursor-pointer"
                                                            >
                                                                <option value="small">Pequena</option>
                                                                <option value="medium">Média</option>
                                                                <option value="large">Grande</option>
                                                                <option value="full">
                                                                    Largura total
                                                                </option>
                                                            </select>

                                                            <select
                                                                value={block.align}
                                                                onChange={(e) =>
                                                                    updateBlock(block.id, {
                                                                        align: e.target.value as
                                                                            | "left"
                                                                            | "center"
                                                                            | "right"
                                                                    })
                                                                }
                                                                className="rounded-lg border border-secondary/30 bg-background px-3 py-2 font-body text-xs focus:outline-none focus:border-button cursor-pointer"
                                                            >
                                                                <option value="left">Esquerda</option>
                                                                <option value="center">
                                                                    Centralizada
                                                                </option>
                                                                <option value="right">Direita</option>
                                                            </select>

                                                            <input
                                                                type="text"
                                                                value={block.caption ?? ""}
                                                                onChange={(e) =>
                                                                    updateBlock(block.id, {
                                                                        caption: e.target.value
                                                                    })
                                                                }
                                                                placeholder="Legenda (opcional)"
                                                                className="rounded-lg border border-secondary/30 bg-background px-3 py-2 font-body text-xs focus:outline-none focus:border-button"
                                                            />
                                                        </div>

                                                        {block.url && (
                                                            <img
                                                                src={resolveWikiImageUrl(
                                                                    block.url,
                                                                    apiUrl
                                                                )}
                                                                alt={
                                                                    block.alt ||
                                                                    block.caption ||
                                                                    "Prévia"
                                                                }
                                                                className="max-h-40 rounded-lg border border-secondary/20 object-contain"
                                                            />
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="flex justify-end pt-4 border-t border-secondary/15">
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="inline-flex items-center gap-2 rounded-xl bg-button px-6 py-2.5 text-sm font-bold text-bright_text shadow-sm disabled:opacity-50 cursor-pointer"
                                >
                                    <Save className="w-4 h-4" />
                                    {saving
                                        ? "Salvando..."
                                        : editingId
                                            ? "Salvar Alterações"
                                            : "Criar Tópico"}
                                </button>
                            </div>
                        </form>
                    </Box>
                </div>
            )}

            <WikiMediaPickerModal
                isOpen={mediaTargetBlockId !== null}
                onClose={() => setMediaTargetBlockId(null)}
                onSelect={(url) => {
                    if (mediaTargetBlockId) {
                        updateBlock(mediaTargetBlockId, { url });
                    }
                }}
                onUnauthorized={() => navigate("/admin/login")}
                apiUrl={apiUrl}
                topicId={editingId}
                getAuthHeaders={getAuthHeaders}
            />
        </div>
    );
}