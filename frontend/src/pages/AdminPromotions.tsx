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
    Percent,
    Clock,
    Tag,
    Calendar
} from 'lucide-react';
import { Header } from '@/components/Header';

type PromotionCategory = 'ALL' | 'VIPS' | 'CAIXAS' | 'PASSES';

interface Promotion {
    id: string;
    category: string;
    discount: number | string;
    days: number;
    hours: number;
    minutes: number;
    expiresAt: string;
    isActive: boolean;
}

interface PromotionFormData {
    category: PromotionCategory;
    discount: string;
    expiresAtInput: string; // Formato "YYYY-MM-DDTHH:mm"
}

interface ConfirmAction {
    type: 'CREATE' | 'UPDATE' | 'DELETE';
    title: string;
    message: string;
    targetIdentifier?: string;
}

const CATEGORY_LABELS: Record<string, string> = {
    ALL: 'Toda a Loja (Geral)',
    VIPS: 'VIPs',
    CAIXAS: 'Caixas',
    PASSES: 'Passes'
};

// Converte um Date (ou ISO string) para o formato aceito pelo input datetime-local no fuso local
function toLocalDateTimeInput(dateInput: Date | string): string {
    const date = new Date(dateInput);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// Calcula a diferença entre a data escolhida e agora em { days, hours, minutes }
function calculateDurationFromDate(expiresAtInput: string) {
    const target = new Date(expiresAtInput).getTime();
    const now = Date.now();
    const diffMs = target - now;

    if (isNaN(target) || diffMs <= 0) {
        return { isValid: false, days: 0, hours: 0, minutes: 0 };
    }

    // Arredonda para cima no minuto para não perder 1 minuto durante o clique de confirmação
    const totalMinutes = Math.ceil(diffMs / (1000 * 60));
    const days = Math.floor(totalMinutes / (60 * 24));
    const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
    const minutes = totalMinutes % 60;

    return { isValid: true, days, hours, minutes };
}

export function AdminPromotions() {
    const navigate = useNavigate();
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3333';

    const [promotions, setPromotions] = useState<Promotion[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    const [isFormModalOpen, setIsFormModalOpen] = useState(false);
    const [editingPromotionId, setEditingPromotionId] = useState<string | null>(null);
    const [formData, setFormData] = useState<PromotionFormData>({
        category: 'ALL',
        discount: '',
        expiresAtInput: ''
    });

    const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);

    const getToken = () => localStorage.getItem('@ColisaoCobblemon:token');

    useEffect(() => {
        const token = getToken();
        if (!token) {
            navigate('/admin/login');
            return;
        }
        fetchPromotions();
    }, [navigate]);

    const fetchPromotions = async () => {
        setIsLoading(true);
        try {
            const response = await fetch(`${apiUrl}/api/promotions/active`);
            if (!response.ok) throw new Error('Erro ao carregar promoções ativas.');
            const data = await response.json();
            setPromotions(data);
        } catch (err: any) {
            setFeedback({ type: 'error', text: err.message });
        } finally {
            setIsLoading(false);
        }
    };

    // Pré-visualização em tempo real do cálculo de dias, horas e minutos
    const calculatedDuration = useMemo(
        () => calculateDurationFromDate(formData.expiresAtInput),
        [formData.expiresAtInput]
    );

    const handleOpenCreate = () => {
        setEditingPromotionId(null);
        // Sugere por padrão 24 horas a partir de agora
        const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
        setFormData({
            category: 'ALL',
            discount: '',
            expiresAtInput: toLocalDateTimeInput(tomorrow)
        });
        setIsFormModalOpen(true);
    };

    const handleOpenEdit = (promo: Promotion) => {
        setEditingPromotionId(promo.id);
        setFormData({
            category: (promo.category as PromotionCategory) || 'ALL',
            discount: String(promo.discount),
            expiresAtInput: toLocalDateTimeInput(promo.expiresAt)
        });
        setIsFormModalOpen(true);
    };

    const handleFormSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        const duration = calculateDurationFromDate(formData.expiresAtInput);
        if (!duration.isValid) {
            setFeedback({ type: 'error', text: 'Escolha uma data e hora futuras para o término da promoção.' });
            return;
        }

        const label = CATEGORY_LABELS[formData.category] || formData.category;
        const formattedEnd = formatExpiration(formData.expiresAtInput);

        if (editingPromotionId) {
            setConfirmAction({
                type: 'UPDATE',
                title: 'Confirmar Edição',
                message: `Tem certeza que deseja atualizar a promoção de ${formData.discount}% para "${label}" encerrando em ${formattedEnd}?`,
                targetIdentifier: editingPromotionId
            });
        } else {
            setConfirmAction({
                type: 'CREATE',
                title: 'Confirmar Criação',
                message: `Tem certeza que deseja ativar ${formData.discount}% de desconto para "${label}" até ${formattedEnd}?`
            });
        }
    };

    const handleRequestDelete = (promo: Promotion) => {
        const label = CATEGORY_LABELS[promo.category] || promo.category;
        setConfirmAction({
            type: 'DELETE',
            title: 'Confirmar Exclusão',
            message: `Tem certeza que deseja encerrar e remover a promoção de ${promo.discount}% em "${label}"?`,
            targetIdentifier: promo.id || promo.category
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

        try {
            if (confirmAction.type === 'CREATE' || confirmAction.type === 'UPDATE') {
                // Recalcula no momento exato do envio para máxima precisão
                const duration = calculateDurationFromDate(formData.expiresAtInput);
                if (!duration.isValid) {
                    throw new Error('A data escolhida já expirou. Selecione um horário futuro.');
                }

                const payload = {
                    category: formData.category.toLowerCase(),
                    discount: Number(formData.discount),
                    time_days: duration.days,
                    time_hours: duration.hours,
                    time_minutes: duration.minutes
                };

                const res = await fetch(`${apiUrl}/api/promotion`, {
                    method: 'POST',
                    headers,
                    body: JSON.stringify(payload)
                });
                if (!res.ok) {
                    const errData = await res.json();
                    throw new Error(errData.message || errData.error || 'Erro ao salvar promoção.');
                }
                setFeedback({
                    type: 'success',
                    text: confirmAction.type === 'UPDATE'
                        ? 'Promoção atualizada com sucesso!'
                        : 'Promoção ativada com sucesso!'
                });
                setIsFormModalOpen(false);
            }

            if (confirmAction.type === 'DELETE' && confirmAction.targetIdentifier) {
                const res = await fetch(`${apiUrl}/api/promotion/${confirmAction.targetIdentifier}`, {
                    method: 'DELETE',
                    headers
                });
                if (!res.ok) {
                    const errData = await res.json();
                    throw new Error(errData.message || errData.error || 'Erro ao remover promoção.');
                }
                setFeedback({ type: 'success', text: 'Promoção encerrada e removida com sucesso!' });
            }

            await fetchPromotions();
        } catch (err: any) {
            setFeedback({ type: 'error', text: err.message });
        } finally {
            setIsSubmitting(false);
            setConfirmAction(null);
        }
    };

    const formatExpiration = (isoDate: string) => {
        const date = new Date(isoDate);
        return date.toLocaleString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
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
                    <h1 className="text-3xl font-bold text-foreground">Gerenciar Promoções</h1>
                    <p className="text-sm text-foreground/60 font-body mt-1">
                        Crie, edite ou encerre descontos temporários por categoria
                    </p>
                </div>

                <button
                    onClick={handleOpenCreate}
                    className="self-start sm:self-auto px-5 py-2.5 rounded-lg bg-button text-white font-bold hover:opacity-90 transition-opacity flex items-center gap-2 cursor-pointer"
                >
                    <Plus className="w-5 h-5" />
                    Nova Promoção
                </button>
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
                    <span>Carregando promoções ativas...</span>
                </div>
            ) : promotions.length === 0 ? (
                <div className="mt-8 text-center py-16 border border-dashed border-secondary/30 rounded-xl">
                    <p className="text-foreground/60 font-body">Nenhuma promoção ativa no momento.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
                    {promotions.map((promo) => (
                        <div
                            key={promo.id}
                            className="bg-background border border-secondary/20 rounded-xl p-5 flex flex-col justify-between shadow-sm"
                        >
                            <div>
                                <div className="flex items-center justify-between gap-3">
                                    <span className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-md bg-button/15 text-button">
                                        <Tag className="w-3.5 h-3.5" />
                                        {CATEGORY_LABELS[promo.category] || promo.category}
                                    </span>

                                    <span className="inline-flex items-center gap-1 text-lg font-bold text-emerald-500">
                                        <Percent className="w-4 h-4" />
                                        {Number(promo.discount)}% OFF
                                    </span>
                                </div>

                                <div className="mt-4 space-y-2 text-sm text-foreground/75 font-body">
                                    <div className="flex items-center gap-2">
                                        <Clock className="w-4 h-4 text-button shrink-0" />
                                        <span>
                                            Expira em: <strong>{formatExpiration(promo.expiresAt)}</strong>
                                        </span>
                                    </div>
                                    <p className="text-xs text-foreground/60 pl-6">
                                        Duração total: {promo.days}d {promo.hours}h {promo.minutes}m
                                    </p>
                                </div>
                            </div>

                            <div className="mt-5 pt-4 border-t border-secondary/15 flex items-center gap-2">
                                <button
                                    onClick={() => handleOpenEdit(promo)}
                                    className="flex-1 py-2 px-3 rounded-lg border border-secondary/30 text-foreground hover:border-button hover:text-button font-bold text-sm transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                    <Pencil className="w-4 h-4" />
                                    Editar
                                </button>
                                <button
                                    onClick={() => handleRequestDelete(promo)}
                                    className="py-2 px-3 rounded-lg border border-red-500/30 text-red-500 hover:bg-red-500/10 font-bold text-sm transition-colors flex items-center justify-center cursor-pointer"
                                    title="Encerrar promoção"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Modal de Criação / Edição */}
            {isFormModalOpen && (
                <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
                    <div className="w-full max-w-lg bg-background border border-secondary/30 rounded-xl p-6 sm:p-8 shadow-2xl my-8">
                        <div className="flex items-center justify-between pb-4 border-b border-secondary/20">
                            <h2 className="text-xl font-bold text-foreground">
                                {editingPromotionId ? 'Editar Promoção' : 'Nova Promoção'}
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
                                    <label className="text-sm font-bold text-foreground">Categoria *</label>
                                    <select
                                        value={formData.category}
                                        disabled={Boolean(editingPromotionId)}
                                        onChange={(e) =>
                                            setFormData({ ...formData, category: e.target.value as PromotionCategory })
                                        }
                                        className="px-3.5 py-2 rounded-lg bg-background border border-secondary/30 text-foreground focus:outline-none focus:border-button font-body disabled:opacity-60"
                                    >
                                        <option value="ALL">Toda a Loja (ALL)</option>
                                        <option value="VIPS">VIPS</option>
                                        <option value="CAIXAS">CAIXAS</option>
                                        <option value="PASSES">PASSES</option>
                                    </select>
                                </div>

                                <div className="flex flex-col gap-1.5">
                                    <label className="text-sm font-bold text-foreground">Desconto (%) *</label>
                                    <input
                                        type="number"
                                        min="1"
                                        max="99"
                                        step="1"
                                        required
                                        value={formData.discount}
                                        onChange={(e) => setFormData({ ...formData, discount: e.target.value })}
                                        placeholder="Ex: 25"
                                        className="px-3.5 py-2 rounded-lg bg-transparent border border-secondary/30 text-foreground focus:outline-none focus:border-button font-body"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <label htmlFor="expires-at" className="text-sm font-bold text-foreground flex items-center gap-1.5">
                                    <Calendar className="w-4 h-4 text-button" />
                                    Data e Hora de Término *
                                </label>
                                <input
                                    id="expires-at"
                                    type="datetime-local"
                                    required
                                    min={toLocalDateTimeInput(new Date())}
                                    value={formData.expiresAtInput}
                                    onChange={(e) => setFormData({ ...formData, expiresAtInput: e.target.value })}
                                    className="px-3.5 py-2 rounded-lg bg-background border border-secondary/30 text-foreground focus:outline-none focus:border-button font-body"
                                />

                                {/* Prévia automática do cálculo */}
                                {formData.expiresAtInput && (
                                    <div className="mt-1 px-3 py-2 rounded-lg bg-secondary/10 text-xs font-body text-foreground/80">
                                        {calculatedDuration.isValid ? (
                                            <span>
                                                Duração calculada:{' '}
                                                <strong className="text-button">
                                                    {calculatedDuration.days} dias, {calculatedDuration.hours} horas e{' '}
                                                    {calculatedDuration.minutes} minutos
                                                </strong>
                                            </span>
                                        ) : (
                                            <span className="text-red-500 font-bold">
                                                A data/hora selecionada precisa estar no futuro.
                                            </span>
                                        )}
                                    </div>
                                )}
                            </div>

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
                                    disabled={!calculatedDuration.isValid}
                                    className="px-5 py-2.5 rounded-lg bg-button text-white font-bold text-sm hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
                                >
                                    {editingPromotionId ? 'Salvar Alterações' : 'Ativar Promoção'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal de Confirmação */}
            {confirmAction && (
                <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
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
        </div>
    );
}