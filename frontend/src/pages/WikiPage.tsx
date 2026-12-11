import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { BookOpen, ChevronRight, FileText, Folder, Menu, X } from "lucide-react";
import { Header } from "../components/Header";
import { Box } from "../components/Box";
import { Button } from "../components/Button";
import { WikiBlockRenderer } from "../components/WikiBlockRenderer";
import { WikiSidebar } from "../components/WikiSidebar";
import { type WikiPopularArticle, type WikiTopicDetail, type WikiTreeNode } from "../types/wiki";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3333";

function countDescendants(node: WikiTreeNode): number {
    return node.children.reduce((acc, child) => acc + 1 + countDescendants(child), 0);
}

export function WikiPage() {
    const { slug } = useParams<{ slug?: string }>();
    const [tree, setTree] = useState<WikiTreeNode[]>([]);
    const [article, setArticle] = useState<WikiTopicDetail | null>(null);
    const [loadingTree, setLoadingTree] = useState(true);
    const [loadingArticle, setLoadingArticle] = useState(false);
    const [notFound, setNotFound] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [mostViewed, setMostViewed] = useState<WikiPopularArticle[]>([]);

    const lastFetchedSlugRef = useRef<string | null>(null);

    useEffect(() => {
        let active = true;
        setLoadingTree(true);

        fetch(`${API_URL}/api/wiki/tree`)
            .then((res) => (res.ok ? res.json() : Promise.reject(res)))
            .then((data: WikiTreeNode[]) => {
                if (active) setTree(data);
            })
            .catch(() => {
                if (active) setTree([]);
            })
            .finally(() => {
                if (active) setLoadingTree(false);
            });

        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        if (slug) return;
        lastFetchedSlugRef.current = null;

        let active = true;
        fetch(`${API_URL}/api/wiki/most-viewed?limit=6`)
            .then((res) => (res.ok ? res.json() : Promise.reject(res)))
            .then((data: WikiPopularArticle[]) => {
                if (active) setMostViewed(data);
            })
            .catch(() => {
                if (active) setMostViewed([]);
            });

        return () => {
            active = false;
        };
    }, [slug]);

    useEffect(() => {
        if (!slug) {
            setArticle(null);
            setNotFound(false);
            return;
        }

        if (lastFetchedSlugRef.current === slug) return;
        lastFetchedSlugRef.current = slug;

        let active = true;
        setLoadingArticle(true);
        setNotFound(false);

        fetch(`${API_URL}/api/wiki/${encodeURIComponent(slug)}`)
            .then((res) => {
                if (res.status === 404) {
                    if (active) {
                        setArticle(null);
                        setNotFound(true);
                    }
                    return null;
                }
                return res.ok ? res.json() : Promise.reject(res);
            })
            .then((data: WikiTopicDetail | null) => {
                if (active && data) setArticle(data);
            })
            .catch(() => {
                if (active) setNotFound(true);
            })
            .finally(() => {
                if (active) setLoadingArticle(false);
            });

        return () => {
            active = false;
        };
    }, [slug]);

    return (
        <div
            className="min-h-screen flex flex-col text-foreground transition-colors duration-300 bg-background/50"
        >
            <Header />

            <div className="w-5/6 flex-1 mx-auto pt-32 pb-20">
                <div className="mb-4 md:hidden">
                    <Box color="bg-background/95 shadow-xl" className="p-4!">
                        <div className="w-full flex items-center justify-between">
                            <span className="flex items-center gap-2 font-title text-base text-primary">
                                <BookOpen className="h-4 w-4" />
                                Wiki Colisão
                            </span>
                            <button
                                type="button"
                                onClick={() => setMobileMenuOpen((prev) => !prev)}
                                className="rounded-lg border border-secondary/30 p-1.5 text-foreground/80 hover:bg-secondary/20"
                                aria-label="Alternar menu da Wiki"
                            >
                                {mobileMenuOpen ? (
                                    <X className="h-4 w-4" />
                                ) : (
                                    <Menu className="h-4 w-4" />
                                )}
                            </button>
                        </div>
                    </Box>
                </div>

                <div className="w-full grid grid-cols-1 md:grid-cols-4 gap-6 animate-in fade-in duration-700">
                    <aside
                        className={`${mobileMenuOpen ? "block" : "hidden"
                            } md:block md:col-span-1 flex flex-col gap-4`}
                    >
                        <Box color="bg-background/95 shadow-xl" className="p-4! md:p-6!">
                            {loadingTree ? (
                                <p className="font-body text-xs text-foreground/60 animate-pulse">
                                    Carregando tópicos...
                                </p>
                            ) : (
                                <WikiSidebar
                                    tree={tree}
                                    activeSlug={slug}
                                    onNavigate={() => setMobileMenuOpen(false)}
                                />
                            )}
                        </Box>
                    </aside>

                    <main className="md:col-span-3">
                        <Box color="bg-background/95 shadow-xl" className="text-left! h-full">
                            {!slug ? (
                                <div className="w-full space-y-8">
                                    <header className="space-y-3 border-b border-secondary/20 pb-6">
                                        <span className="inline-flex items-center gap-2 font-body text-xs font-bold uppercase tracking-wider text-primary">
                                            <BookOpen className="h-4 w-4" />
                                            Guia Oficial do Servidor
                                        </span>
                                        <h1 className="font-body font-bold text-3xl md:text-4xl text-primary">
                                            Wiki Colisão Cobblemon
                                        </h1>
                                        <p className="font-body text-base md:text-lg text-foreground/80 leading-relaxed max-w-3xl">
                                            Encontre guias completos sobre os sistemas do
                                            servidor, progressão em Kanto, Kanto+ e Survival, além de
                                            receitas e mecânicas do mod.
                                        </p>
                                    </header>

                                    <section className="space-y-4">
                                        <h2 className="font-body font-bold text-2xl text-primary">
                                            Tópicos principais
                                        </h2>
                                        {tree.length === 0 && !loadingTree ? (
                                            <p className="font-body text-sm text-foreground/60 italic">
                                                Nenhum tópico publicado ainda.
                                            </p>
                                        ) : (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                                {tree.map((topic) => {
                                                    const totalChildren = countDescendants(topic);
                                                    return (
                                                        <Link
                                                            key={topic.id}
                                                            to={`/wiki/${topic.slug}`}
                                                            className="group rounded-xl border border-secondary/30 bg-secondary/10 p-5 transition-all hover:border-button hover:bg-secondary/20 shadow-sm"
                                                        >
                                                            <div className="flex items-center justify-between gap-2">
                                                                <span className="flex items-center gap-2 font-body font-bold text-m md:text-xl text-foreground group-hover:text-primary">
                                                                    <Folder className="h-5 w-5 shrink-0 text-primary" />
                                                                    {topic.title}
                                                                </span>
                                                                <span className="shrink-0 font-body text-xs text-foreground/55">
                                                                    {totalChildren}{" "}
                                                                    {totalChildren === 1
                                                                        ? "item"
                                                                        : "itens"}
                                                                </span>
                                                            </div>
                                                            {topic.summary && (
                                                                <p className="mt-2 font-body text-sm text-foreground/70 line-clamp-2">
                                                                    {topic.summary}
                                                                </p>
                                                            )}
                                                        </Link>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </section>

                                    {mostViewed.length > 0 && (
                                        <section className="space-y-4">
                                            <h2 className="font-body font-bold text-2xl text-primary">
                                                Mais acessados
                                            </h2>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                                {mostViewed.map((item) => (
                                                    <Link
                                                        key={item.id}
                                                        to={`/wiki/${item.slug}`}
                                                        className="group rounded-xl border border-secondary/30 bg-secondary/10 p-5 transition-all hover:border-button hover:bg-secondary/20 shadow-sm"
                                                    >
                                                        <div className="flex items-center justify-between gap-2">
                                                            {item.parent ? (
                                                                <span className="font-body text-xs font-bold uppercase tracking-wider text-primary/80">
                                                                    {item.parent.title}
                                                                </span>
                                                            ) : (
                                                                <span />
                                                            )}
                                                            <span className="shrink-0 font-body text-xs text-foreground/55">
                                                                {item.views} {item.views === 1 ? "acesso" : "acessos"}
                                                            </span>
                                                        </div>
                                                        <h3 className="mt-1.5 flex items-center gap-2 font-body font-bold text-m md:text-xl text-foreground group-hover:text-primary">
                                                            <FileText className="h-5 w-5 shrink-0 text-foreground/50 group-hover:text-primary" />
                                                            {item.title}
                                                        </h3>
                                                        {item.summary && (
                                                            <p className="mt-2 font-body text-sm text-foreground/70 line-clamp-2">
                                                                {item.summary}
                                                            </p>
                                                        )}
                                                    </Link>
                                                ))}
                                            </div>
                                        </section>
                                    )}

                                    <div className="p-4 bg-button/10 border-l-4 border-button rounded-r-lg font-body text-sm text-foreground/80">
                                        Use o menu lateral para navegar entre categorias, subtópicos
                                        e páginas ou pesquisar um assunto específico.
                                    </div>
                                </div>
                            ) : loadingArticle ? (
                                <div className="flex justify-center items-center h-32">
                                    <p className="text-foreground/70 font-body animate-pulse">
                                        Carregando artigo...
                                    </p>
                                </div>
                            ) : notFound || !article ? (
                                <div className="w-full space-y-4 py-10 text-center flex flex-col items-center">
                                    <h1 className="font-title text-2xl text-primary">
                                        Artigo não encontrado
                                    </h1>
                                    <p className="font-body text-sm text-foreground/70">
                                        Esse tópico não existe ou ainda não foi publicado.
                                    </p>
                                    <Button
                                        label="Voltar para a Wiki"
                                        destination="/wiki"
                                        color="button"
                                    />
                                </div>
                            ) : (
                                <article className="w-full space-y-6">
                                    <nav
                                        aria-label="Breadcrumb"
                                        className="flex flex-wrap items-center gap-1.5 font-body text-xs text-foreground/60"
                                    >
                                        <Link to="/wiki" className="hover:text-primary">
                                            Wiki
                                        </Link>
                                        {article.breadcrumb.map((crumb, index) => {
                                            const isLast =
                                                index === article.breadcrumb.length - 1;
                                            return (
                                                <span
                                                    key={crumb.id}
                                                    className="flex items-center gap-1.5"
                                                >
                                                    <ChevronRight className="h-3.5 w-3.5 text-foreground/40" />
                                                    {isLast ? (
                                                        <span className="font-bold text-primary">
                                                            {crumb.title}
                                                        </span>
                                                    ) : (
                                                        <Link
                                                            to={`/wiki/${crumb.slug}`}
                                                            className="hover:text-primary"
                                                        >
                                                            {crumb.title}
                                                        </Link>
                                                    )}
                                                </span>
                                            );
                                        })}
                                    </nav>

                                    <header className="space-y-2 border-b border-secondary/20 pb-5">
                                        <h1 className="font-title text-2xl md:text-3xl text-primary">
                                            {article.title}
                                        </h1>
                                        {article.summary && (
                                            <p className="font-body text-base text-foreground/75">
                                                {article.summary}
                                            </p>
                                        )}
                                        <p className="font-body text-xs text-foreground/50">
                                            Atualizado em{" "}
                                            {new Date(article.updatedAt).toLocaleDateString(
                                                "pt-BR"
                                            )}
                                        </p>
                                    </header>

                                    {Array.isArray(article.content) &&
                                        article.content.length > 0 && (
                                            <WikiBlockRenderer
                                                blocks={article.content}
                                                apiUrl={API_URL}
                                            />
                                        )}

                                    {article.children.length > 0 && (
                                        <section className="clear-both space-y-3 border-t border-secondary/20 pt-6">
                                            <h2 className="font-title text-base text-primary">
                                                Subtópicos em {article.title}
                                            </h2>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                {article.children.map((child) => (
                                                    <Link
                                                        key={child.id}
                                                        to={`/wiki/${child.slug}`}
                                                        className="group rounded-xl border border-secondary/30 bg-secondary/10 p-4 transition-all hover:border-button hover:bg-secondary/20"
                                                    >
                                                        <div className="flex items-center gap-2 font-body font-bold text-foreground group-hover:text-primary">
                                                            {child.isFolder ? (
                                                                <Folder className="h-4 w-4 text-primary" />
                                                            ) : (
                                                                <FileText className="h-4 w-4 text-foreground/50" />
                                                            )}
                                                            {child.title}
                                                        </div>
                                                        {child.summary && (
                                                            <p className="mt-1.5 font-body text-xs text-foreground/70 line-clamp-2">
                                                                {child.summary}
                                                            </p>
                                                        )}
                                                    </Link>
                                                ))}
                                            </div>
                                        </section>
                                    )}
                                </article>
                            )}
                        </Box>
                    </main>
                </div>
            </div>
        </div>
    );
}