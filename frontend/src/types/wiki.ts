export type WikiBlock =
    | {
          id: string;
          type: "heading";
          level: 2 | 3 | 4;
          text: string;
      }
    | {
          id: string;
          type: "paragraph";
          text: string;
      }
    | {
          id: string;
          type: "image";
          url: string;
          alt?: string;
          caption?: string;
          size: "small" | "medium" | "large" | "full";
          align: "left" | "center" | "right";
      };

export interface WikiTreeNode {
    id: string;
    title: string;
    slug: string;
    icon: string | null;
    order: number;
    isFolder: boolean;
    parentId: string | null;
    summary: string | null;
    published: boolean;
    children: WikiTreeNode[];
}

export interface WikiBreadcrumbItem {
    id: string;
    title: string;
    slug: string;
}

export interface WikiTopicDetail extends Omit<WikiTreeNode, "children"> {
    views?: number;
    content: WikiBlock[] | null;
    breadcrumb: WikiBreadcrumbItem[];
    children: Array<{
        id: string;
        title: string;
        slug: string;
        icon: string | null;
        order: number;
        isFolder: boolean;
        summary: string | null;
        views?: number;
    }>;
    updatedAt: string;
}

export interface WikiPopularArticle {
    id: string;
    title: string;
    slug: string;
    summary: string | null;
    views: number;
    parent: {
        title: string;
        slug: string;
    } | null;
}

export function resolveWikiImageUrl(url: string, apiUrl: string): string {
    if (/^https?:\/\//i.test(url)) return url;
    const base = apiUrl.replace(/\/+$/, "");
    const path = url.startsWith("/") ? url : `/${url}`;
    return `${base}${path}`;
}