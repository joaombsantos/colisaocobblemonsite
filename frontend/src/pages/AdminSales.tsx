import { useEffect, useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    ArrowLeft,
    Loader2,
    AlertTriangle,
    DollarSign,
    Trophy,
    Layers,
    Package,
    Calendar,
    X
} from 'lucide-react';
import { Header } from '@/components/Header';

interface MonthlyRevenue {
    monthKey: string;
    total: number;
}

interface TopBuyer {
    nick: string;
    totalSpent: number;
    ordersCount: number;
}

interface CategorySale {
    category: string;
    sells: number;
}

interface ProductSale {
    productId: string;
    productName: string;
    server?: string;
    sells: number;
}

export function AdminSales() {
    const navigate = useNavigate();
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3333';

    const now = new Date();
    const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth() + 1);
    const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
    const [selectedProductId, setSelectedProductId] = useState<string>('ALL');

    const [monthlyRevenue, setMonthlyRevenue] = useState<MonthlyRevenue[]>([]);
    const [topBuyers, setTopBuyers] = useState<TopBuyer[]>([]);
    const [categorySales, setCategorySales] = useState<CategorySale[]>([]);
    const [productSales, setProductSales] = useState<ProductSale[]>([]);

    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchDashboardData = useCallback(async (month: number, year: number) => {
        const token = localStorage.getItem('@ColisaoCobblemon:token');
        if (!token) {
            navigate('/admin/login');
            return;
        }

        setIsLoading(true);
        setError(null);

        const headers: HeadersInit = {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
        };

        try {
            const [revRes, buyersRes, catRes, prodRes] = await Promise.all([
                fetch(`${apiUrl}/api/orders/revenue`, { headers }),
                fetch(`${apiUrl}/api/orders/top-buyers?month=${month}&year=${year}&limit=5`, { headers }),
                fetch(`${apiUrl}/api/orders/category-sales?month=${month}&year=${year}`, { headers }),
                fetch(`${apiUrl}/api/orders/product-sales?month=${month}&year=${year}`, { headers })
            ]);

            if ([revRes, buyersRes, catRes, prodRes].some((r) => r.status === 401)) {
                navigate('/admin/login');
                return;
            }

            if (!revRes.ok || !buyersRes.ok || !catRes.ok || !prodRes.ok) {
                throw new Error('Erro ao carregar relatórios financeiros.');
            }

            const [revData, buyersData, catData, prodData] = await Promise.all([
                revRes.json(),
                buyersRes.json(),
                catRes.json(),
                prodRes.json()
            ]);

            const parsedRevenue: MonthlyRevenue[] = Object.entries(revData || {})
                .map(([monthKey, total]) => ({
                    monthKey,
                    total: Number(total || 0)
                }))
                .sort((a, b) => {
                    const [mA, yA] = a.monthKey.split('-').map(Number);
                    const [mB, yB] = b.monthKey.split('-').map(Number);
                    return yA !== yB ? yA - yB : mA - mB;
                });

            setMonthlyRevenue(parsedRevenue);
            setTopBuyers(Array.isArray(buyersData) ? buyersData : []);
            setCategorySales(Array.isArray(catData) ? catData : []);
            setProductSales(Array.isArray(prodData) ? prodData : []);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    }, [apiUrl, navigate]);

    useEffect(() => {
        fetchDashboardData(selectedMonth, selectedYear);
    }, [selectedMonth, selectedYear, fetchDashboardData]);

    const formatCurrency = (value: number | string) => {
        return Number(value || 0).toLocaleString('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        });
    };

    const formatMonthLabel = (monthKey: string) => {
        const [month, year] = monthKey.split('-').map(Number);
        if (!month || !year) return monthKey;
        const date = new Date(year, month - 1, 1);
        return date.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }).replace('.', '');
    };

    const summary = useMemo(() => {
        const totalRevenue = monthlyRevenue.reduce((acc, item) => acc + item.total, 0);
        const currentMonthKey = `${selectedMonth}-${selectedYear}`;
        const selectedMonthRevenue =
            monthlyRevenue.find((m) => m.monthKey === currentMonthKey)?.total || 0;
        const maxMonthly = Math.max(...monthlyRevenue.map((m) => m.total), 1);

        return { totalRevenue, selectedMonthRevenue, maxMonthly };
    }, [monthlyRevenue, selectedMonth, selectedYear]);

    const totalCategorySells = useMemo(
        () => Math.max(categorySales.reduce((acc, c) => acc + Number(c.sells || 0), 0), 1),
        [categorySales]
    );

    const displayedProducts = useMemo(() => {
        if (selectedProductId === 'ALL') return productSales;
        return productSales.filter((p) => p.productId === selectedProductId);
    }, [selectedProductId, productSales]);

    const monthsList = [
        { value: 1, label: 'Janeiro' },
        { value: 2, label: 'Fevereiro' },
        { value: 3, label: 'Março' },
        { value: 4, label: 'Abril' },
        { value: 5, label: 'Maio' },
        { value: 6, label: 'Junho' },
        { value: 7, label: 'Julho' },
        { value: 8, label: 'Agosto' },
        { value: 9, label: 'Setembro' },
        { value: 10, label: 'Outubro' },
        { value: 11, label: 'Novembro' },
        { value: 12, label: 'Dezembro' }
    ];

    const yearsList = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1];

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
                    <h1 className="text-3xl font-bold text-foreground">Relatório de Vendas</h1>
                    <p className="text-sm text-foreground/60 font-body mt-1">
                        Acompanhe o faturamento mensal, categorias mais vendidas e desempenho por produto
                    </p>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto bg-background border border-secondary/20 p-2 rounded-xl">
                    <Calendar className="w-4 h-4 text-button ml-1" />
                    <select
                        value={selectedMonth}
                        onChange={(e) => {
                            setSelectedMonth(Number(e.target.value));
                            setSelectedProductId('ALL');
                        }}
                        className="bg-background text-xs font-bold text-foreground px-2 py-1 rounded-lg border border-secondary/20 focus:outline-none focus:border-button cursor-pointer"
                    >
                        {monthsList.map((m) => (
                            <option key={m.value} value={m.value}>
                                {m.label}
                            </option>
                        ))}
                    </select>
                    <select
                        value={selectedYear}
                        onChange={(e) => {
                            setSelectedYear(Number(e.target.value));
                            setSelectedProductId('ALL');
                        }}
                        className="bg-background text-xs font-bold text-foreground px-2 py-1 rounded-lg border border-secondary/20 focus:outline-none focus:border-button cursor-pointer"
                    >
                        {yearsList.map((y) => (
                            <option key={y} value={y}>
                                {y}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {error && (
                <div className="mt-6 p-4 rounded-lg border bg-red-500/10 border-red-500/30 text-red-500 flex items-center justify-between text-sm font-body">
                    <div className="flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>{error}</span>
                    </div>
                    <button onClick={() => setError(null)} className="cursor-pointer">
                        <X className="w-4 h-4" />
                    </button>
                </div>
            )}

            {isLoading ? (
                <div className="flex items-center justify-center py-24 text-foreground/60 gap-2">
                    <Loader2 className="w-6 h-6 animate-spin text-button" />
                    <span>Carregando dados financeiros...</span>
                </div>
            ) : (
                <div className="mt-8 space-y-8">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div className="bg-background border border-secondary/20 rounded-xl p-6 shadow-sm">
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-bold text-foreground/60">
                                    Faturamento Total Histórico
                                </span>
                                <div className="w-10 h-10 rounded-lg bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
                                    <DollarSign className="w-5 h-5" />
                                </div>
                            </div>
                            <p className="text-2xl sm:text-3xl font-bold text-foreground mt-3">
                                {formatCurrency(summary.totalRevenue)}
                            </p>
                        </div>

                        <div className="bg-background border border-secondary/20 rounded-xl p-6 shadow-sm">
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-bold text-foreground/60">
                                    Faturamento ({monthsList.find((m) => m.value === selectedMonth)?.label}/{selectedYear})
                                </span>
                                <div className="w-10 h-10 rounded-lg bg-button/15 text-button flex items-center justify-center">
                                    <Calendar className="w-5 h-5" />
                                </div>
                            </div>
                            <p className="text-2xl sm:text-3xl font-bold text-foreground mt-3">
                                {formatCurrency(summary.selectedMonthRevenue)}
                            </p>
                        </div>
                    </div>

                    <div className="bg-background border border-secondary/20 rounded-xl p-6 shadow-sm">
                        <div className="mb-6">
                            <h2 className="text-lg font-bold text-foreground">
                                Faturamento Mensal
                            </h2>
                            <p className="text-xs text-foreground/60 font-body">
                                Evolução mensal de receita confirmada
                            </p>
                        </div>

                        {monthlyRevenue.length === 0 ? (
                            <p className="text-sm text-foreground/60 font-body py-10 text-center">
                                Nenhuma venda registrada ainda.
                            </p>
                        ) : (
                            <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-12 gap-3 items-end h-56 pt-6 border-b border-secondary/15">
                                {monthlyRevenue.map((item) => {
                                    const heightPercent = Math.max(
                                        Math.round((item.total / summary.maxMonthly) * 100),
                                        6
                                    );
                                    return (
                                        <div
                                            key={item.monthKey}
                                            className="flex flex-col items-center justify-end h-full group"
                                        >
                                            <span className="text-[11px] font-bold text-foreground/80 mb-1.5 opacity-90 group-hover:text-button transition-colors text-center">
                                                {formatCurrency(item.total)}
                                            </span>
                                            <div
                                                style={{ height: `${heightPercent}%` }}
                                                title={`${formatMonthLabel(item.monthKey)}: ${formatCurrency(item.total)}`}
                                                className="w-full max-w-10.5 rounded-t-lg bg-button/80 group-hover:bg-button transition-all"
                                            />
                                            <span className="text-xs font-bold text-foreground/60 mt-2 uppercase">
                                                {formatMonthLabel(item.monthKey)}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="bg-background border border-secondary/20 rounded-xl p-6 shadow-sm">
                            <div className="flex items-center gap-2 mb-5">
                                <Layers className="w-5 h-5 text-button" />
                                <h2 className="text-lg font-bold text-foreground">
                                    Vendas por Categoria ({monthsList.find((m) => m.value === selectedMonth)?.label})
                                </h2>
                            </div>

                            {categorySales.length === 0 ? (
                                <p className="text-sm text-foreground/60 font-body py-8 text-center">
                                    Sem vendas nesta data.
                                </p>
                            ) : (
                                <div className="space-y-4">
                                    {categorySales.map((cat) => {
                                        const pct = Math.round(
                                            (Number(cat.sells) / totalCategorySells) * 100
                                        );
                                        return (
                                            <div key={cat.category} className="space-y-1.5">
                                                <div className="flex items-center justify-between text-sm">
                                                    <span className="font-bold text-foreground">
                                                        {cat.category}
                                                    </span>
                                                    <span className="font-bold text-button">
                                                        {cat.sells} un. ({pct}%)
                                                    </span>
                                                </div>
                                                <div className="w-full h-2.5 rounded-full bg-secondary/15 overflow-hidden">
                                                    <div
                                                        style={{ width: `${pct}%` }}
                                                        className="h-full rounded-full bg-button transition-all"
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        <div className="bg-background border border-secondary/20 rounded-xl p-6 shadow-sm">
                            <div className="flex items-center gap-2 mb-5">
                                <Trophy className="w-5 h-5 text-button" />
                                <h2 className="text-lg font-bold text-foreground">Top Compradores</h2>
                            </div>

                            {topBuyers.length === 0 ? (
                                <p className="text-sm text-foreground/60 font-body py-8 text-center">
                                    Nenhum comprador registrado ainda.
                                </p>
                            ) : (
                                <div className="divide-y divide-secondary/15">
                                    {topBuyers.map((buyer, index) => (
                                        <div
                                            key={buyer.nick}
                                            className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                                        >
                                            <div className="flex items-center gap-3 min-w-0">
                                                <span
                                                    className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                                                        index === 0
                                                            ? 'bg-amber-500/20 text-amber-500'
                                                            : 'bg-secondary/15 text-foreground/70'
                                                    }`}
                                                >
                                                    #{index + 1}
                                                </span>
                                                <div className="truncate">
                                                    <p className="text-sm font-bold text-foreground truncate">
                                                        {buyer.nick}
                                                    </p>
                                                    <p className="text-xs text-foreground/60 font-body">
                                                        {buyer.ordersCount}{' '}
                                                        {buyer.ordersCount === 1 ? 'pedido' : 'pedidos'}
                                                    </p>
                                                </div>
                                            </div>

                                            <span className="text-sm font-bold text-emerald-500 shrink-0">
                                                {formatCurrency(buyer.totalSpent)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="bg-background border border-secondary/20 rounded-xl p-6 shadow-sm">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-secondary/15">
                            <div className="flex items-center gap-2">
                                <Package className="w-5 h-5 text-button" />
                                <div>
                                    <h2 className="text-lg font-bold text-foreground">
                                        Desempenho por Produto ({monthsList.find((m) => m.value === selectedMonth)?.label}/{selectedYear})
                                    </h2>
                                    <p className="text-xs text-foreground/60 font-body">
                                        Filtre um item específico ou veja o ranking do mês
                                    </p>
                                </div>
                            </div>

                            <select
                                value={selectedProductId}
                                onChange={(e) => setSelectedProductId(e.target.value)}
                                className="px-3.5 py-2 rounded-lg bg-background border border-secondary/30 text-sm text-foreground font-body focus:outline-none focus:border-button cursor-pointer"
                            >
                                <option value="ALL">Todos os produtos ({productSales.length})</option>
                                {productSales.map((prod) => (
                                    <option key={prod.productId} value={prod.productId}>
                                        {prod.productName} {prod.server ? `(${prod.server})` : ''}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {displayedProducts.length === 0 ? (
                            <p className="text-sm text-foreground/60 font-body py-10 text-center">
                                Nenhuma venda encontrada neste mês.
                            </p>
                        ) : (
                            <div className="overflow-x-auto mt-4">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="border-b border-secondary/20 text-xs font-bold text-foreground/60 uppercase">
                                            <th className="py-3 pr-4">Produto</th>
                                            <th className="py-3 px-4">Servidor</th>
                                            <th className="py-3 pl-4 text-right">Qtd. Vendida</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-secondary/15 text-sm font-body">
                                        {displayedProducts.map((item) => (
                                            <tr
                                                key={item.productId}
                                                className="hover:bg-secondary/5 transition-colors"
                                            >
                                                <td className="py-3.5 pr-4 font-bold text-foreground">
                                                    {item.productName}
                                                </td>
                                                <td className="py-3.5 px-4 text-foreground/75">
                                                    {item.server || '—'}
                                                </td>
                                                <td className="py-3.5 pl-4 text-right font-bold text-emerald-500">
                                                    {item.sells} un.
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}