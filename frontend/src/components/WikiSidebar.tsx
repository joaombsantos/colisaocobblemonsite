import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, ChevronRight, FileText, Folder, Search } from "lucide-react";
import { type WikiTreeNode } from "../types/wiki";

function hasSlugInBranch(node: WikiTreeNode, targetSlug?: string): boolean {
    if (!targetSlug) return false;
    if (node.slug === targetSlug) return true;
    return node.children.some((child) => hasSlugInBranch(child, targetSlug));
}

function filterTree(nodes: WikiTreeNode[], query: string): WikiTreeNode[] {
    if (!query) return nodes;
    const result: WikiTreeNode[] = [];

    for (const node of nodes) {
        const matchesSelf =
            node.title.toLowerCase().includes(query) ||
            (node.summary?.toLowerCase().includes(query) ?? false);
        const filteredChildren = filterTree(node.children, query);

        if (matchesSelf || filteredChildren.length > 0) {
            result.push({
                ...node,
                children: filteredChildren
            });
        }
    }

    return result;
}

interface TreeItemProps {
    node: WikiTreeNode;
    activeSlug?: string;
    depth: number;
    forceOpen: boolean;
    onNavigate?: () => void;
}

function WikiTreeItem({ node, activeSlug, depth, forceOpen, onNavigate }: TreeItemProps) {
    const isActive = node.slug === activeSlug;
    const containsActive = hasSlugInBranch(node, activeSlug);
    const [open, setOpen] = useState(depth === 0 || containsActive);

    useEffect(() => {
        if (containsActive || forceOpen) {
            setOpen(true);
        }
    }, [containsActive, forceOpen]);

    const hasChildren = node.children.length > 0;

    return (
        <li>
            <div
                className={`group flex items-center gap-1.5 rounded-xl px-3 py-2 font-body text-sm transition-all ${
                    isActive
                        ? "bg-button text-bright_text font-bold shadow-md"
                        : "text-foreground/75 hover:bg-secondary/20 hover:text-foreground"
                }`}
                style={{ paddingLeft: `${depth * 14 + 12}px` }}
            >
                {hasChildren ? (
                    <button
                        type="button"
                        onClick={() => setOpen((prev) => !prev)}
                        aria-label={open ? `Recolher ${node.title}` : `Expandir ${node.title}`}
                        className={`p-0.5 ${
                            isActive
                                ? "text-bright_text/80 hover:text-bright_text"
                                : "text-foreground/50 hover:text-foreground"
                        }`}
                    >
                        {open ? (
                            <ChevronDown className="h-3.5 w-3.5" />
                        ) : (
                            <ChevronRight className="h-3.5 w-3.5" />
                        )}
                    </button>
                ) : (
                    <span className="w-4 shrink-0" />
                )}

                {node.isFolder ? (
                    <Folder
                        className={`h-3.5 w-3.5 shrink-0 ${
                            isActive ? "text-bright_text" : "text-primary"
                        }`}
                    />
                ) : (
                    <FileText
                        className={`h-3.5 w-3.5 shrink-0 ${
                            isActive ? "text-bright_text" : "text-foreground/50"
                        }`}
                    />
                )}

                <Link
                    to={`/wiki/${node.slug}`}
                    onClick={onNavigate}
                    className="flex-1 truncate text-left"
                >
                    {node.title}
                </Link>
            </div>

            {hasChildren && open && (
                <ul className="mt-1 space-y-1">
                    {node.children.map((child) => (
                        <WikiTreeItem
                            key={child.id}
                            node={child}
                            activeSlug={activeSlug}
                            depth={depth + 1}
                            forceOpen={forceOpen}
                            onNavigate={onNavigate}
                        />
                    ))}
                </ul>
            )}
        </li>
    );
}

interface WikiSidebarProps {
    tree: WikiTreeNode[];
    activeSlug?: string;
    onNavigate?: () => void;
}

export function WikiSidebar({ tree, activeSlug, onNavigate }: WikiSidebarProps) {
    const [search, setSearch] = useState("");
    const normalized = search.trim().toLowerCase();
    const visibleTree = filterTree(tree, normalized);

    return (
        <div className="flex flex-col gap-3 w-full">
            <Link
                to="/wiki"
                onClick={onNavigate}
                className={`w-full px-4 py-3 rounded-xl font-body font-bold text-sm transition-all text-left ${
                    !activeSlug
                        ? "bg-button text-bright_text shadow-md"
                        : "hover:bg-secondary/20 text-foreground/75"
                }`}
            >
                Introdução da Wiki
            </Link>

            <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground/45" />
                <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar tópico ou artigo..."
                    className="w-full rounded-xl border border-secondary/30 bg-secondary/10 py-2 pl-9 pr-3 font-body text-sm text-foreground placeholder:text-foreground/45 focus:border-button focus:outline-none"
                />
            </div>

            <nav aria-label="Navegação da Wiki" className="pt-1">
                {visibleTree.length === 0 ? (
                    <p className="px-2 font-body text-xs text-foreground/50 italic">
                        Nenhum tópico encontrado.
                    </p>
                ) : (
                    <ul className="space-y-1">
                        {visibleTree.map((node) => (
                            <WikiTreeItem
                                key={node.id}
                                node={node}
                                activeSlug={activeSlug}
                                depth={0}
                                forceOpen={normalized.length > 0}
                                onNavigate={onNavigate}
                            />
                        ))}
                    </ul>
                )}
            </nav>
        </div>
    );
}