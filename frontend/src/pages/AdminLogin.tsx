import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail, AlertCircle, Loader2 } from 'lucide-react';
import { Header } from '@/components/Header';

export function AdminLogin() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const navigate = useNavigate();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        try {
            const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3333';
            const response = await fetch(`${apiUrl}/api/users/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email, password }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Falha ao realizar login.');
            }

            localStorage.setItem('@ColisaoCobblemon:token', data.token);
            localStorage.setItem('@ColisaoCobblemon:user', JSON.stringify(data.user));

            navigate('/admin');
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="py-12">
            <Header />

            <div className="min-h-[80vh] flex items-center justify-center px-4">
                <div className="w-full max-w-md bg-background border border-secondary/20 rounded-xl p-8 shadow-lg">
                    <div className="flex flex-col items-center text-center mb-8">
                        <div className="w-12 h-12 rounded-full bg-button/15 flex items-center justify-center text-button mb-4">
                            <Lock className="w-6 h-6" />
                        </div>
                        <h1 className="text-2xl font-bold text-foreground">
                            Painel Administrativo
                        </h1>
                        <p className="text-sm text-foreground/60 font-body mt-1">
                            Acesso restrito à equipe Colisão Cobblemon
                        </p>
                    </div>

                    {error && (
                        <div className="mb-6 p-3 rounded-lg bg-red-500/10 border border-red-500/30 flex items-center gap-2 text-red-500 text-sm font-body">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    <form onSubmit={handleLogin} className="flex flex-col gap-5">
                        <div className="flex flex-col gap-1.5">
                            <label htmlFor="email" className="text-sm font-bold text-foreground">
                                E-mail
                            </label>
                            <div className="relative">
                                <Mail className="w-4 h-4 text-foreground/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                <input
                                    id="email"
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="admin@colisaocobblemon.com.br"
                                    className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-transparent border border-secondary/30 text-foreground placeholder:text-foreground/40 focus:outline-none focus:border-button transition-colors font-body"
                                />
                            </div>
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <label htmlFor="password" className="text-sm font-bold text-foreground">
                                Senha
                            </label>
                            <div className="relative">
                                <Lock className="w-4 h-4 text-foreground/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                <input
                                    id="password"
                                    type="password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="••••••••"
                                    className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-transparent border border-secondary/30 text-foreground placeholder:text-foreground/40 focus:outline-none focus:border-button transition-colors font-body"
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="mt-2 w-full py-3 px-4 rounded-lg bg-button text-white font-bold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                    Entrando...
                                </>
                            ) : (
                                'Entrar no Painel'
                            )}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}