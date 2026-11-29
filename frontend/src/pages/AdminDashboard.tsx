import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package, Percent, BookOpen, BarChart3, LogOut, ArrowRight, ShieldCheck } from 'lucide-react';
import { Header } from '@/components/Header';

interface AdminUser {
    id: string;
    name: string;
    email: string;
    accessLevel: string;
}

export function AdminDashboard() {
    const navigate = useNavigate();
    const [user, setUser] = useState<AdminUser | null>(null);

    useEffect(() => {
        const token = localStorage.getItem('@ColisaoCobblemon:token');
        const storedUser = localStorage.getItem('@ColisaoCobblemon:user');

        if (!token || !storedUser) {
            navigate('/admin/login');
            return;
        }

        try {
            setUser(JSON.parse(storedUser));
        } catch {
            navigate('/admin/login');
        }
    }, [navigate]);

    const handleLogout = () => {
        localStorage.removeItem('@ColisaoCobblemon:token');
        localStorage.removeItem('@ColisaoCobblemon:user');
        navigate('/admin/login');
    };

    const menuOptions = [
        {
            title: 'Produtos',
            description: 'Criar, editar, remover e gerenciar comandos e preços dos itens da loja.',
            icon: Package,
            path: '/admin/produtos',
            badge: 'Catálogo'
        },
        {
            title: 'Promoções',
            description: 'Ativar descontos temporários por categoria e acompanhar tempo restante.',
            icon: Percent,
            path: '/admin/promocoes',
            badge: 'Ofertas'
        },
        {
            title: 'Vendas',
            description: 'Acompanhar o faturamento dos últimos meses, top compradores e vendas por produto.',
            icon: BarChart3,
            path: '/admin/vendas',
            badge: 'Financeiro'
        },
        {
            title: 'Wiki',
            description: 'Editar guias, mecânicas do servidor, tutoriais e páginas informativas.',
            icon: BookOpen,
            path: '/admin/wiki',
            badge: 'Conteúdo'
        }
    ];

    if (!user) return null;

    return (
        <div className="py-12">
            <Header />
            <div className="min-h-[80vh] max-w-6xl mx-auto px-4 py-12">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-8 border-b border-secondary/20">
                    <div>
                        <div className="flex items-center gap-2 text-button text-sm font-bold mb-1">
                            <ShieldCheck className="w-4 h-4" />
                            <span>Área Administrativa</span>
                        </div>
                        <h1 className="text-3xl font-bold text-foreground">
                            Olá, {user.name}
                        </h1>
                        <p className="text-sm text-foreground/60 font-body mt-1">
                            Selecione um módulo abaixo para gerenciar o Colisão Cobblemon
                        </p>
                    </div>

                    <button
                        onClick={handleLogout}
                        className="self-start sm:self-auto px-4 py-2.5 rounded-lg border border-secondary/30 text-foreground/80 hover:text-red-500 hover:border-red-500/40 hover:bg-red-500/5 transition-colors flex items-center gap-2 text-sm font-bold cursor-pointer"
                    >
                        <LogOut className="w-4 h-4" />
                        Sair
                    </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-8">
                    {menuOptions.map((option) => {
                        const Icon = option.icon;
                        return (
                            <button
                                key={option.path}
                                onClick={() => navigate(option.path)}
                                className="group text-left bg-background border border-secondary/20 hover:border-button/60 rounded-xl p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between cursor-pointer"
                            >
                                <div>
                                    <div className="flex items-center justify-between mb-5">
                                        <div className="w-12 h-12 rounded-xl bg-button/15 flex items-center justify-center text-button group-hover:bg-button group-hover:text-white transition-colors">
                                            <Icon className="w-6 h-6" />
                                        </div>
                                        <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-secondary/10 text-foreground/70">
                                            {option.badge}
                                        </span>
                                    </div>

                                    <h2 className="text-xl font-bold text-foreground group-hover:text-button transition-colors">
                                        {option.title}
                                    </h2>
                                    <p className="text-sm text-foreground/60 font-body mt-2 leading-relaxed">
                                        {option.description}
                                    </p>
                                </div>

                                <div className="mt-6 pt-4 border-t border-secondary/10 flex items-center justify-between text-sm font-bold text-button">
                                    <span>Acessar módulo</span>
                                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                </div>
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}