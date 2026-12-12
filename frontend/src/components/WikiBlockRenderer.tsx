import { resolveWikiImageUrl, type WikiBlock } from "../types/wiki";

const IMAGE_SIZE_CLASSES: Record<"small" | "medium" | "large" | "full", string> = {
    small: "w-full md:w-56",
    medium: "w-full md:w-96",
    large: "w-full md:w-3/4",
    full: "w-full"
};

const IMAGE_ALIGN_CLASSES: Record<"left" | "center" | "right", string> = {
    left: "md:float-left md:mr-6 md:mb-4 my-4",
    center: "mx-auto my-6 clear-both",
    right: "md:float-right md:ml-6 md:mb-4 my-4"
};

interface WikiBlockRendererProps {
    blocks: WikiBlock[];
    apiUrl: string;
}

export function WikiBlockRenderer({ blocks, apiUrl }: WikiBlockRendererProps) {
    if (blocks.length === 0) {
        return (
            <p className="font-body text-sm text-foreground/60 italic">
                Este artigo ainda não possui conteúdo publicado.
            </p>
        );
    }

    return (
        <div className="flow-root space-y-4 font-body text-foreground/85 leading-relaxed">
            {blocks.map((block) => {
                if (block.type === "heading") {
                    if (block.level === 2) {
                        return (
                            <h2
                                key={block.id}
                                className="clear-both pt-6 pb-2 font-body font-bold text-2xl md:text-3xl text-primary border-b border-secondary/25"
                            >
                                {block.text}
                            </h2>
                        );
                    }
                    if (block.level === 3) {
                        return (
                            <h3
                                key={block.id}
                                className="clear-both font-body pt-4 text-lg text-foreground"
                            >
                                {block.text}
                            </h3>
                        );
                    }
                    return (
                        <h4
                            key={block.id}
                            className="clear-both pt-3 font-body text-sm font-bold uppercase tracking-wider text-foreground/75"
                        >
                            {block.text}
                        </h4>
                    );
                }

                if (block.type === "paragraph") {
                    return (
                        <p key={block.id} className="whitespace-pre-line text-foreground/85">
                            {block.text}
                        </p>
                    );
                }

                const sizeClass = IMAGE_SIZE_CLASSES[block.size] ?? IMAGE_SIZE_CLASSES.medium;
                const alignClass = IMAGE_ALIGN_CLASSES[block.align] ?? IMAGE_ALIGN_CLASSES.center;

                return (
                    <figure
                        key={block.id}
                        className={`${sizeClass} ${alignClass} overflow-hidden rounded-xl border-2 border-secondary/30 bg-secondary/10 shadow-md`}
                    >
                        <img
                            src={resolveWikiImageUrl(block.url, apiUrl)}
                            alt={block.alt || block.caption || "Imagem da Wiki"}
                            loading="lazy"
                            className="w-full h-auto object-cover"
                        />
                        {block.caption && (
                            <figcaption className="px-3 py-2 text-xs font-body text-foreground/70 border-t border-secondary/20 bg-background/80">
                                {block.caption}
                            </figcaption>
                        )}
                    </figure>
                );
            })}
        </div>
    );
}