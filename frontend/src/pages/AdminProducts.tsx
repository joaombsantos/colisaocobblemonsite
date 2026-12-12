import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Plus,
    Pencil,
    Trash2,
    ArrowLeft,
    Loader2,
    AlertTriangle,
    CheckCircle2,
    X,
    Server,
    Tag,
    Terminal,
    Filter,
    ImageOff
} from 'lucide-react';
import { Header } from '@/components/Header';
import { ProductMediaPickerModal } from '../components/ProductMediaPickerModal';

type ServerType = 'KANTO' | 'KANTO_PLUS' | 'SURVIVAL';
type ProductCategory = 'VIPS' | 'CAIXAS' | 'PASSES';

interface Product {
    id: string;
    productName: string;
    photoUrl: string;
    price: number | string;
    server: ServerType;
    category: ProductCategory;
    description?: string | null;
    descriptionImage: string;
    command?: string | null;
    requireOnline: boolean;
}

interface ProductFormData {
    productName: string;
    photoUrl: string;
    price: string;
    server: ServerType;
    category: ProductCategory;
    description: string;
    descriptionImage: string;
    command: string;
    requireOnline: boolean;
}

interface ConfirmAction {
    type: 'CREATE' | 'UPDATE' | 'DELETE';
    title: string;
    message: string;
    targetId?: string;
}

const INITIAL_FORM: ProductFormData = {
    productName: '',
    photoUrl: '',
    price: '',
    server: 'KANTO',
    category: 'VIPS',
    description: '',
    descriptionImage: '',
    command: '',
    requireOnline: false
};

function ProductImageField({
    label,
    required,
    value,
    onChange,
    apiUrl,
    getAuthHeaders,
    onUnauthorized,
    resolveImageUrl
}: {
    label: string;
    required?: boolean;
    value: string;
    onChange: (url: string) => void;
    apiUrl: string;
    getAuthHeaders: () => Record<string, string>;
    onUnauthorized: () => void;
    resolveImageUrl: (url?: string) => string;
}) {
    const [mode, setMode] = useState<'existing' | 'upload'>('existing');
    const [items, setItems] = useState<{ name: string; url: string }[]>([]);
    const [loadingList, setLoadingList] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [imageName, setImageName] = useState('');
    const [uploading, setUploading] = useState(false);
    const [fieldError, setFieldError] = useState<string | null>(null);

    const fetchExisting = async () => {
        setLoadingList(true);
        setFieldError(null);
        try {
            const res = await fetch(`${apiUrl}/api/products/media`, {
                headers: getAuthHeaders()
            });
            if (res.status === 401) {
                onUnauthorized();
                return;
            }
            if (!res.ok) throw new Error('Falha ao listar imagens de uploads/products.');
            const data = await res.json();
            setItems(Array.isArray(data) ? data : []);
        } catch (err: any) {
            setFieldError(err?.message || 'Erro ao carregar imagens.');
        } finally {
            setLoadingList(false);
        }
    };

    useEffect(() => {
        if (mode === 'existing') {
            fetchExisting();
        }
    }, [mode]);

    const handleUploadFile = async () => {
        if (!file) {
            setFieldError('Selecione um arquivo de imagem.');
            return;
        }
        setUploading(true);
        setFieldError(null);
        try {
            const fd = new FormData();
            if (imageName.trim()) fd.append('imageName', imageName.trim());
            fd.append('image', file);

            const res = await fetch(`${apiUrl}/api/products/media`, {
                method: 'POST',
                headers: getAuthHeaders(),
                body: fd
            });
            if (res.status === 401) {
                onUnauthorized();
                return;
            }
            const data = await res.json();
            if (!res.ok) throw new Error(data?.message || 'Erro ao enviar imagem.');

            onChange(data.url);
            setFile(null);
            setImageName('');
            setMode('existing');
        } catch (err: any) {
            setFieldError(err?.message || 'Falha no upload.');
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="flex flex-col gap-2 rounded-lg border border-secondary/25 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-sm font-bold text-foreground">
                    {label} {required ? '*' : ''}
                </label>
                <div className="flex gap-1">
                    <button
                        type="button"
                        onClick={() => setMode('existing')}
                        className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer ${mode === 'existing'
                                ? 'bg-button text-bright_text'
                                : 'border border-secondary/30 text-foreground/75'
                            }`}
                    >
                        Imagem existente
                    </button>
                    <button
                        type="button"
                        onClick={() => setMode('upload')}
                        className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer ${mode === 'upload'
                                ? 'bg-button text-bright_text'
                                : 'border border-secondary/30 text-foreground/75'
                            }`}
                    >
                        Fazer upload
                    </button>
                </div>
            </div>

            {mode === 'existing' ? (
                <select
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    required={required}
                    className="w-full px-3 py-2 rounded-lg bg-background border border-secondary/30 text-sm text-foreground font-body focus:outline-none focus:border-button cursor-pointer"
                >
                    <option value="">
                        {loadingList
                            ? 'Carregando uploads/products...'
                            : items.length === 0
                                ? 'Nenhuma imagem em uploads/products'
                                : 'Selecione uma imagem...'}
                    </option>
                    {value && !items.some((i) => i.url === value) && (
                        <option value={value}>{value}</option>
                    )}
                    {items.map((item) => (
                        <option key={item.name} value={item.url}>
                            {item.name}
                        </option>
                    ))}
                </select>
            ) : (
                <div className="flex flex-col gap-2">
                    <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                        className="w-full px-3 py-1.5 rounded-lg border border-secondary/30 text-xs text-foreground"
                    />
                    <input
                        type="text"
                        value={imageName}
                        onChange={(e) => setImageName(e.target.value)}
                        placeholder="Nome do arquivo (opcional, sem extensão)"
                        className="w-full px-3 py-1.5 rounded-lg bg-transparent border border-secondary/30 text-xs text-foreground focus:outline-none focus:border-button"
                    />
                    <button
                        type="button"
                        disabled={uploading || !file}
                        onClick={handleUploadFile}
                        className="self-start px-3.5 py-1.5 rounded-lg bg-button text-bright_text text-xs font-bold disabled:opacity-50 cursor-pointer"
                    >
                        {uploading ? 'Enviando...' : 'Enviar para uploads/products'}
                    </button>
                </div>
            )}

            {fieldError && <span className="text-xs text-red-500 font-body">{fieldError}</span>}

            {value && (
                <img
                    src={resolveImageUrl(value)}
                    alt={`Prévia de ${label}`}
                    className="mt-1 max-h-28 rounded-lg border border-secondary/20 object-contain p-1 bg-secondary/5"
                />
            )}
        </div>
    );
}

export function AdminProducts() {
    const navigate = useNavigate();
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3333';

    const [products, setProducts] = useState<Product[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    const [selectedServer, setSelectedServer] = useState<ServerType | 'ALL'>('ALL');
    const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'ALL'>('ALL');

    const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

    const [isFormModalOpen, setIsFormModalOpen] = useState(false);
    const [editingProductId, setEditingProductId] = useState<string | null>(null);
    const [formData, setFormData] = useState<ProductFormData>(INITIAL_FORM);
    const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);

    const [mediaTargetField, setMediaTargetField] = useState<'photoUrl' | 'descriptionImage' | null>(null);

    const getToken = () => localStorage.getItem('@ColisaoCobblemon:token');
    const getAuthHeaders = (): Record<string, string> => {
        const token = getToken();
        return token ? { Authorization: `Bearer ${token}` } : {};
    };

    useEffect(() => {
        const token = getToken();
        if (!token) {
            navigate('/admin/login');
            return;
        }
        fetchProducts();
    }, [navigate]);

    const fetchProducts = async () => {
        setIsLoading(true);
        try {
            const response = await fetch(`${apiUrl}/api/products`);
            if (!response.ok) throw new Error('Erro ao carregar produtos.');
            const data = await response.json();
            setProducts(data);
            setBrokenImages({});
        } catch (err: any) {
            setFeedback({ type: 'error', text: err.message });
        } finally {
            setIsLoading(false);
        }
    };

    const resolveImageUrl = (url?: string) => {
        if (!url) return '';
        if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
            return url;
        }
        return `${apiUrl}${url.startsWith('/') ? '' : '/'}${url}`;
    };

    const filteredProducts = useMemo(() => {
        return products.filter((product) => {
            const matchesServer = selectedServer === 'ALL' || product.server === selectedServer;
            const matchesCategory = selectedCategory === 'ALL' || product.category === selectedCategory;
            return matchesServer && matchesCategory;
        });
    }, [products, selectedServer, selectedCategory]);

    const handleOpenCreate = () => {
        setEditingProductId(null);
        setFormData(INITIAL_FORM);
        setIsFormModalOpen(true);
    };

    const handleOpenEdit = (product: Product) => {
        setEditingProductId(product.id);
        setFormData({
            productName: product.productName,
            photoUrl: product.photoUrl,
            price: String(product.price),
            server: product.server,
            category: product.category,
            description: product.description || '',
            descriptionImage: product.descriptionImage,
            command: product.command || '',
            requireOnline: product.requireOnline
        });
        setIsFormModalOpen(true);
    };

    const handleFormSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingProductId) {
            setConfirmAction({
                type: 'UPDATE',
                title: 'Confirmar Edição',
                message: `Tem certeza que deseja salvar as alterações no produto "${formData.productName}"?`,
                targetId: editingProductId
            });
        } else {
            setConfirmAction({
                type: 'CREATE',
                title: 'Confirmar Criação',
                message: `Tem certeza que deseja cadastrar o produto "${formData.productName}" na loja?`
            });
        }
    };

    const handleRequestDelete = (product: Product) => {
        setConfirmAction({
            type: 'DELETE',
            title: 'Confirmar Exclusão',
            message: `Tem certeza que deseja remover permanentemente o produto "${product.productName}" (${product.server})? Esta ação não pode ser desfeita.`,
            targetId: product.id
        });
    };

    const executeConfirmedAction = async () => {
        if (!confirmAction) return;
        setIsSubmitting(true);
        setFeedback(null);

        const token = getToken();
        const headers: HeadersInit = {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
        };

        const payload = {
            productName: formData.productName.trim(),
            photoUrl: formData.photoUrl.trim(),
            price: Number(formData.price),
            server: formData.server,
            category: formData.category,
            description: formData.description.trim() || null,
            descriptionImage: formData.descriptionImage.trim(),
            command: formData.command.trim() || null,
            requireOnline: formData.requireOnline
        };

        try {
            if (confirmAction.type === 'CREATE') {
                const res = await fetch(`${apiUrl}/api/products`, {
                    method: 'POST',
                    headers,
                    body: JSON.stringify(payload)
                });
                if (!res.ok) {
                    const errData = await res.json();
                    throw new Error(errData.message || errData.error || 'Erro ao criar produto.');
                }
                setFeedback({ type: 'success', text: 'Produto criado com sucesso!' });
                setIsFormModalOpen(false);
            }

            if (confirmAction.type === 'UPDATE' && confirmAction.targetId) {
                const res = await fetch(`${apiUrl}/api/products/${confirmAction.targetId}`, {
                    method: 'PUT',
                    headers,
                    body: JSON.stringify(payload)
                });
                if (!res.ok) {
                    const errData = await res.json();
                    throw new Error(errData.message || errData.error || 'Erro ao atualizar produto.');
                }
                setFeedback({ type: 'success', text: 'Produto atualizado com sucesso!' });
                setIsFormModalOpen(false);
            }

            if (confirmAction.type === 'DELETE' && confirmAction.targetId) {
                const res = await fetch(`${apiUrl}/api/products/${confirmAction.targetId}`, {
                    method: 'DELETE',
                    headers
                });
                if (!res.ok) {
                    const errData = await res.json();
                    throw new Error(errData.message || errData.error || 'Erro ao excluir produto.');
                }
                setFeedback({ type: 'success', text: 'Produto removido com sucesso!' });
            }

            await fetchProducts();
        } catch (err: any) {
            setFeedback({ type: 'error', text: err.message });
        } finally {
            setIsSubmitting(false);
            setConfirmAction(null);
        }
    };

    const formatCurrency = (value: number | string) => {
        return Number(value).toLocaleString('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        });
    };

    return (
        <div className="min-h-[80vh] max-w-6xl mx-auto px-4 py-24">
            <Header />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-secondary/20">
                <div>
                    <button
                        onClick={() => navigate('/admin')}
                        className="inline-flex items-center gap-1.5 text-sm font-bold text-foreground/60 hover:text-button transition-colors mb-2 cursor-pointer"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Voltar ao Painel
                    </button>
                    <h1 className="text-3xl font-bold text-foreground">Gerenciar Produtos</h1>
                    <p className="text-sm text-foreground/60 font-body mt-1">
                        Cadastre, edite ou remova itens disponíveis na loja
                    </p>
                </div>

                <button
                    onClick={handleOpenCreate}
                    className="self-start sm:self-auto px-5 py-2.5 rounded-lg bg-button text-white font-bold hover:opacity-90 transition-opacity flex items-center gap-2 cursor-pointer"
                >
                    <Plus className="w-5 h-5" />
                    Novo Produto
                </button>
            </div>

            <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-background border border-secondary/20">
                <div className="flex items-center gap-2 text-sm font-bold text-foreground/80">
                    <Filter className="w-4 h-4 text-button" />
                    <span>Filtrar catálogo:</span>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2">
                        <label htmlFor="filter-server" className="text-xs font-bold text-foreground/60">
                            Servidor:
                        </label>
                        <select
                            id="filter-server"
                            value={selectedServer}
                            onChange={(e) => setSelectedServer(e.target.value as ServerType | 'ALL')}
                            className="px-3 py-1.5 rounded-lg bg-background border border-secondary/30 text-sm text-foreground font-body focus:outline-none focus:border-button cursor-pointer"
                        >
                            <option value="ALL">Todos os servidores</option>
                            <option value="KANTO">KANTO</option>
                            <option value="KANTO_PLUS">KANTO_PLUS</option>
                            <option value="SURVIVAL">SURVIVAL</option>
                        </select>
                    </div>

                    <div className="flex items-center gap-2">
                        <label htmlFor="filter-category" className="text-xs font-bold text-foreground/60">
                            Tipo:
                        </label>
                        <select
                            id="filter-category"
                            value={selectedCategory}
                            onChange={(e) => setSelectedCategory(e.target.value as ProductCategory | 'ALL')}
                            className="px-3 py-1.5 rounded-lg bg-background border border-secondary/30 text-sm text-foreground font-body focus:outline-none focus:border-button cursor-pointer"
                        >
                            <option value="ALL">Todos os tipos</option>
                            <option value="VIPS">VIPS</option>
                            <option value="CAIXAS">CAIXAS</option>
                            <option value="PASSES">PASSES</option>
                        </select>
                    </div>

                    {(selectedServer !== 'ALL' || selectedCategory !== 'ALL') && (
                        <button
                            onClick={() => {
                                setSelectedServer('ALL');
                                setSelectedCategory('ALL');
                            }}
                            className="text-xs font-bold text-button hover:underline cursor-pointer"
                        >
                            Limpar filtros
                        </button>
                    )}
                </div>
            </div>

            {feedback && (
                <div
                    className={`mt-6 p-4 rounded-lg border flex items-center justify-between text-sm font-body ${feedback.type === 'success'
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500'
                        : 'bg-red-500/10 border-red-500/30 text-red-500'
                        }`}
                >
                    <div className="flex items-center gap-2">
                        {feedback.type === 'success' ? (
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                        ) : (
                            <AlertTriangle className="w-4 h-4 shrink-0" />
                        )}
                        <span>{feedback.text}</span>
                    </div>
                    <button onClick={() => setFeedback(null)} className="cursor-pointer">
                        <X className="w-4 h-4" />
                    </button>
                </div>
            )}

            {isLoading ? (
                <div className="flex items-center justify-center py-20 text-foreground/60 gap-2">
                    <Loader2 className="w-6 h-6 animate-spin text-button" />
                    <span>Carregando catálogo...</span>
                </div>
            ) : filteredProducts.length === 0 ? (
                <div className="mt-8 text-center py-16 border border-dashed border-secondary/30 rounded-xl">
                    <p className="text-foreground/60 font-body">
                        {products.length === 0
                            ? 'Nenhum produto cadastrado ainda.'
                            : 'Nenhum produto encontrado com os filtros selecionados.'}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
                    {filteredProducts.map((product) => {
                        const imageSrc = resolveImageUrl(product.photoUrl);
                        const hasImageError = !imageSrc || brokenImages[product.id];

                        return (
                            <div
                                key={product.id}
                                className="bg-background border border-secondary/20 rounded-xl p-5 flex flex-col justify-between shadow-sm"
                            >
                                <div>
                                    <div className="flex items-start gap-4">
                                        {hasImageError ? (
                                            <div className="w-16 h-16 rounded-lg border border-secondary/20 bg-secondary/10 flex items-center justify-center text-foreground/40 shrink-0">
                                                <ImageOff className="w-6 h-6" />
                                            </div>
                                        ) : (
                                            <img
                                                src={imageSrc}
                                                alt={product.productName}
                                                onError={() =>
                                                    setBrokenImages((prev) => ({ ...prev, [product.id]: true }))
                                                }
                                                className="w-16 h-16 rounded-lg object-contain p-1 border border-secondary/20 bg-secondary/5 shrink-0"
                                            />
                                        )}
                                        <div className="min-w-0 flex-1">
                                            <h3 className="text-lg font-bold text-foreground truncate">
                                                {product.productName}
                                            </h3>
                                            <p className="text-button font-bold text-base mt-0.5">
                                                {formatCurrency(product.price)}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap gap-2 mt-4">
                                        <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-md bg-secondary/10 text-foreground/80">
                                            <Server className="w-3 h-3 text-button" />
                                            {product.server}
                                        </span>
                                        <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-md bg-secondary/10 text-foreground/80">
                                            <Tag className="w-3 h-3 text-button" />
                                            {product.category}
                                        </span>
                                        {product.requireOnline && (
                                            <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-amber-500/15 text-amber-500">
                                                Requer Online
                                            </span>
                                        )}
                                    </div>

                                    {product.command && (
                                        <div className="mt-3 p-2 rounded bg-secondary/10 text-xs font-mono text-foreground/70 flex items-center gap-1.5 truncate">
                                            <Terminal className="w-3.5 h-3.5 shrink-0 text-button" />
                                            <span className="truncate">{product.command}</span>
                                        </div>
                                    )}
                                </div>

                                <div className="mt-5 pt-4 border-t border-secondary/15 flex items-center gap-2">
                                    <button
                                        onClick={() => handleOpenEdit(product)}
                                        className="flex-1 py-2 px-3 rounded-lg border border-secondary/30 text-foreground hover:border-button hover:text-button font-bold text-sm transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                                    >
                                        <Pencil className="w-4 h-4" />
                                        Editar
                                    </button>
                                    <button
                                        onClick={() => handleRequestDelete(product)}
                                        className="py-2 px-3 rounded-lg border border-red-500/30 text-red-500 hover:bg-red-500/10 font-bold text-sm transition-colors flex items-center justify-center cursor-pointer"
                                        title="Remover produto"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {isFormModalOpen && (
                <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
                    <div className="w-full max-w-2xl bg-background border border-secondary/30 rounded-xl p-6 sm:p-8 shadow-2xl my-8">
                        <div className="flex items-center justify-between pb-4 border-b border-secondary/20">
                            <h2 className="text-xl font-bold text-foreground">
                                {editingProductId ? 'Editar Produto' : 'Cadastrar Novo Produto'}
                            </h2>
                            <button
                                onClick={() => setIsFormModalOpen(false)}
                                className="text-foreground/60 hover:text-foreground cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleFormSubmit} className="mt-5 flex flex-col gap-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="flex flex-col gap-1.5">
                                    <label className="text-sm font-bold text-foreground">Nome do Produto *</label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.productName}
                                        onChange={(e) => setFormData({ ...formData, productName: e.target.value })}
                                        placeholder="Ex: VIP Campeão"
                                        className="px-3.5 py-2 rounded-lg bg-transparent border border-secondary/30 text-foreground focus:outline-none focus:border-button font-body"
                                    />
                                </div>

                                <div className="flex flex-col gap-1.5">
                                    <label className="text-sm font-bold text-foreground">Preço (R$) *</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0.01"
                                        required
                                        value={formData.price}
                                        onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                                        placeholder="29.90"
                                        className="px-3.5 py-2 rounded-lg bg-transparent border border-secondary/30 text-foreground focus:outline-none focus:border-button font-body"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="flex flex-col gap-1.5">
                                    <label className="text-sm font-bold text-foreground">Servidor *</label>
                                    <select
                                        value={formData.server}
                                        onChange={(e) => setFormData({ ...formData, server: e.target.value as ServerType })}
                                        className="px-3.5 py-2 rounded-lg bg-background border border-secondary/30 text-foreground focus:outline-none focus:border-button font-body"
                                    >
                                        <option value="KANTO">KANTO</option>
                                        <option value="KANTO_PLUS">KANTO_PLUS</option>
                                        <option value="SURVIVAL">SURVIVAL</option>
                                    </select>
                                </div>

                                <div className="flex flex-col gap-1.5">
                                    <label className="text-sm font-bold text-foreground">Categoria *</label>
                                    <select
                                        value={formData.category}
                                        onChange={(e) => setFormData({ ...formData, category: e.target.value as ProductCategory })}
                                        className="px-3.5 py-2 rounded-lg bg-background border border-secondary/30 text-foreground focus:outline-none focus:border-button font-body"
                                    >
                                        <option value="VIPS">VIPS</option>
                                        <option value="CAIXAS">CAIXAS</option>
                                        <option value="PASSES">PASSES</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <ProductImageField
                                    label="Foto (Card)"
                                    required
                                    value={formData.photoUrl}
                                    onChange={(url) => setFormData((prev) => ({ ...prev, photoUrl: url }))}
                                    apiUrl={apiUrl}
                                    getAuthHeaders={getAuthHeaders}
                                    onUnauthorized={() => navigate('/admin/login')}
                                    resolveImageUrl={resolveImageUrl}
                                />

                                <ProductImageField
                                    label="Imagem de Descrição"
                                    value={formData.descriptionImage}
                                    onChange={(url) => setFormData((prev) => ({ ...prev, descriptionImage: url }))}
                                    apiUrl={apiUrl}
                                    getAuthHeaders={getAuthHeaders}
                                    onUnauthorized={() => navigate('/admin/login')}
                                    resolveImageUrl={resolveImageUrl}
                                />
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <label className="text-sm font-bold text-foreground">Comando de Entrega (RCON / Fila)</label>
                                <input
                                    type="text"
                                    value={formData.command}
                                    onChange={(e) => setFormData({ ...formData, command: e.target.value })}
                                    placeholder="Ex: lp user {nick} parent addtemp vip 30d"
                                    className="px-3.5 py-2 rounded-lg bg-transparent border border-secondary/30 text-foreground font-mono text-sm focus:outline-none focus:border-button"
                                />
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <label className="text-sm font-bold text-foreground">Descrição</label>
                                <textarea
                                    rows={3}
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    placeholder="Detalhes e benefícios do item..."
                                    className="px-3.5 py-2 rounded-lg bg-transparent border border-secondary/30 text-foreground focus:outline-none focus:border-button font-body"
                                />
                            </div>

                            <label className="flex items-center gap-2.5 cursor-pointer select-none mt-1">
                                <input
                                    type="checkbox"
                                    checked={formData.requireOnline}
                                    onChange={(e) => setFormData({ ...formData, requireOnline: e.target.checked })}
                                    className="w-4 h-4 accent-button cursor-pointer"
                                />
                                <span className="text-sm font-bold text-foreground">
                                    Exigir que o jogador esteja online para receber
                                </span>
                            </label>

                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-secondary/20 mt-2">
                                <button
                                    type="button"
                                    onClick={() => setIsFormModalOpen(false)}
                                    className="px-4 py-2.5 rounded-lg border border-secondary/30 text-foreground font-bold text-sm hover:bg-secondary/10 transition-colors cursor-pointer"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    className="px-5 py-2.5 rounded-lg bg-button text-white font-bold text-sm hover:opacity-90 transition-opacity cursor-pointer"
                                >
                                    {editingProductId ? 'Salvar Alterações' : 'Cadastrar Produto'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {confirmAction && (
                <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
                    <div className="w-full max-w-md bg-background border border-secondary/30 rounded-xl p-6 shadow-2xl">
                        <div className="flex items-center gap-3 mb-3">
                            <div
                                className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${confirmAction.type === 'DELETE'
                                    ? 'bg-red-500/15 text-red-500'
                                    : 'bg-button/15 text-button'
                                    }`}
                            >
                                <AlertTriangle className="w-5 h-5" />
                            </div>
                            <h3 className="text-lg font-bold text-foreground">{confirmAction.title}</h3>
                        </div>

                        <p className="text-sm text-foreground/75 font-body leading-relaxed">
                            {confirmAction.message}
                        </p>

                        <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-secondary/15">
                            <button
                                type="button"
                                disabled={isSubmitting}
                                onClick={() => setConfirmAction(null)}
                                className="px-4 py-2 rounded-lg border border-secondary/30 text-foreground font-bold text-sm hover:bg-secondary/10 transition-colors cursor-pointer disabled:opacity-50"
                            >
                                Voltar
                            </button>
                            <button
                                type="button"
                                disabled={isSubmitting}
                                onClick={executeConfirmedAction}
                                className={`px-5 py-2 rounded-lg text-white font-bold text-sm transition-opacity flex items-center gap-2 cursor-pointer disabled:opacity-50 ${confirmAction.type === 'DELETE'
                                    ? 'bg-red-600 hover:bg-red-700'
                                    : 'bg-button hover:opacity-90'
                                    }`}
                            >
                                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                                Sim, tenho certeza
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <ProductMediaPickerModal
                isOpen={mediaTargetField !== null}
                onClose={() => setMediaTargetField(null)}
                onSelect={(url) => {
                    if (mediaTargetField) {
                        setFormData((prev) => ({ ...prev, [mediaTargetField]: url }));
                    }
                }}
                onUnauthorized={() => navigate('/admin/login')}
                apiUrl={apiUrl}
                getAuthHeaders={getAuthHeaders}
            />
        </div>
    );
}