import { Header } from "../components/Header";
import { Box } from "../components/Box";
import { Input } from "../components/Input";
import React, { useState, useEffect } from "react";
import { Button } from "../components/Button";
import { Dropdown } from "../components/Dropdown";
import { Card } from "../components/Card";

import storeBg from "../assets/store_background.webp";
import { FaShoppingCart, FaCrown } from "react-icons/fa";

interface TopDonor {
    nick: string;
    totalSpent: number;
    ordersCount: number;
}

function CountdownTimer({ expiresAt }: { expiresAt: string }) {
    const [timeLeft, setTimeLeft] = useState("");

    useEffect(() => {
        const updateTimer = () => {
            const diff = new Date(expiresAt).getTime() - new Date().getTime();
            if (diff <= 0) {
                setTimeLeft("Expirado");
                return;
            }

            const days = Math.floor(diff / (1000 * 60 * 60 * 24));
            const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
            const minutes = Math.floor((diff / 1000 / 60) % 60);

            if (days > 0) {
                setTimeLeft(`${days}d ${hours}h`);
            } else {
                setTimeLeft(`${hours}h ${minutes}m`);
            }
        };

        updateTimer();
        const interval = setInterval(updateTimer, 60000);
        return () => clearInterval(interval);
    }, [expiresAt]);

    return <span>{timeLeft}</span>;
}

function ScrollingNick({ nick }: { nick: string }) {
    const containerRef = React.useRef<HTMLDivElement>(null);
    const textRef = React.useRef<HTMLSpanElement>(null);
    const [overflowPx, setOverflowPx] = useState(0);

    useEffect(() => {
        const measure = () => {
            if (containerRef.current && textRef.current) {
                const diff = textRef.current.scrollWidth - containerRef.current.clientWidth;
                setOverflowPx(diff > 0 ? diff : 0);
            }
        };

        measure();
        window.addEventListener("resize", measure);
        return () => window.removeEventListener("resize", measure);
    }, [nick]);

    return (
        <div
            ref={containerRef}
            title={nick}
            className="w-full overflow-hidden whitespace-nowrap px-0.5 mb-1.5"
        >
            <span
                ref={textRef}
                style={
                    overflowPx > 0
                        ? ({
                            "--container-width": `${containerRef.current?.clientWidth || 70}px`
                        } as React.CSSProperties)
                        : undefined
                }
                className={`font-title text-[10px] lg:text-xs text-foreground font-bold inline-block ${overflowPx > 0 ? "animate-nick-marquee" : "w-full text-center"
                    }`}
            >
                {nick}
            </span>
        </div>
    );
}

function TopDonorsPodium({ donors }: { donors: TopDonor[] }) {
    if (!donors || donors.length === 0) return null;

    const podiumSlots = [
        {
            donor: donors[1],
            rank: 2,
            medalColor: "border-slate-300",
            badgeBg: "bg-slate-400 text-slate-950",
            pedestalHeight: "h-11",
            avatarSize: "w-10 h-10"
        },
        {
            donor: donors[0],
            rank: 1,
            medalColor: "border-amber-400",
            badgeBg: "bg-amber-400 text-amber-950",
            pedestalHeight: "h-16",
            avatarSize: "w-12 h-12"
        },
        {
            donor: donors[2],
            rank: 3,
            medalColor: "border-amber-700",
            badgeBg: "bg-amber-700 text-white",
            pedestalHeight: "h-8",
            avatarSize: "w-10 h-10"
        }
    ];

    return (
        <div className="w-full pt-6 border-t border-secondary/20 animate-in fade-in duration-500">
            <div className="flex flex-col items-center text-center">
                <div className="flex items-center justify-center gap-1.5 text-amber-400 mb-1">
                    <FaCrown className="w-4 h-4 shrink-0" />
                    <span className="font-title text-base lg:text-lg text-primary whitespace-nowrap">
                        Top Doadores
                    </span>
                </div>
                <p className="text-[11px] font-body text-foreground/60 mb-4 leading-tight">
                    Maiores apoiadores do servidor
                </p>

                <div className="w-full grid grid-cols-3 items-end gap-1.5 pt-2">
                    {podiumSlots.map(({ donor, rank, medalColor, badgeBg, pedestalHeight, avatarSize }) => {
                        if (!donor) {
                            return <div key={rank} className="flex flex-col items-center opacity-0 pointer-events-none" />;
                        }

                        return (
                            <div key={donor.nick} className="min-w-0 flex flex-col items-center">
                                <div className="relative mb-1.5 flex flex-col items-center">
                                    {rank === 1 && (
                                        <FaCrown className="w-3.5 h-3.5 text-amber-400 mb-1 animate-bounce" />
                                    )}
                                    <img
                                        src={`https://mineskin.eu/helm/${donor.nick}/100.png`}
                                        alt={`Skin de ${donor.nick}`}
                                        className={`${avatarSize} aspect-square shrink-0 object-cover rounded-lg shadow-md border-2 ${medalColor} p-0.5 bg-white/10 transition-transform hover:scale-105`}
                                    />
                                    <span
                                        className={`-mt-2 px-1.5 py-0.2 rounded-full text-[9px] font-bold shadow leading-tight ${badgeBg}`}
                                    >
                                        #{rank}
                                    </span>
                                </div>

                                <ScrollingNick nick={donor.nick} />

                                <div
                                    className={`w-full ${pedestalHeight} rounded-t-lg border-t-2 border-x border-secondary/30 bg-linear-to-b from-button/25 to-secondary/10 flex items-center justify-center`}
                                >
                                    <span className="font-title text-xs lg:text-sm font-bold text-foreground/80">
                                        {rank}º
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

export function Store() {
    const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3333";

    const [nick, setNick] = useState("");
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [promotions, setPromotions] = useState<any[]>([]);
    const [topDonors, setTopDonors] = useState<TopDonor[]>([]);

    useEffect(() => {
        const nickSalvo = localStorage.getItem("@colisao:nick");
        if (nickSalvo) {
            setNick(nickSalvo);
            setIsSubmitted(true);
        }
    }, []);

    useEffect(() => {
        const fetchTopDonors = async () => {
            try {
                const response = await fetch(`${API_URL}/api/orders/top-buyers?limit=3`);
                if (response.ok) {
                    const data = await response.json();
                    setTopDonors(Array.isArray(data) ? data : []);
                }
            } catch (err) {
                console.error("Erro ao buscar top doadores:", err);
            }
        };

        fetchTopDonors();

    }, [API_URL]);

    useEffect(() => {
        const fetchPromotions = async () => {
            try {
                const response = await fetch(`${API_URL}/api/promotions/active`);
                if (response.ok) {
                    const data = await response.json();
                    setPromotions(data);
                }
            } catch (err) {
                console.error("Erro ao buscar promoções:", err);
            }
        };

        fetchPromotions();
        const interval = setInterval(fetchPromotions, 30000);
        return () => clearInterval(interval);
    }, [API_URL]);

    const [errorMsg, setErrorMsg] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg("");
        if (nick.trim() === "") return;

        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/api/users/verify`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ nick: nick.trim() })
            });

            const contentType = response.headers.get("content-type");
            if (!contentType || !contentType.includes("application/json")) {
                setErrorMsg("Erro interno no servidor.");
                return;
            }

            const data = await response.json();

            if (response.ok && data.success) {
                setNick(data.nick);
                setIsSubmitted(true);
                localStorage.setItem("@colisao:nick", data.nick);
            } else {
                setErrorMsg(data.error || "Nick não encontrado.");
            }
        } catch (err) {
            setErrorMsg("Erro ao conectar com o servidor.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleAddToCart = async (productId: string) => {
        try {
            const response = await fetch(`${API_URL}/api/cart/add`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    nick: nick,
                    productId: productId,
                    quantity: 1
                })
            });

            if (!response.ok) {
                const data = await response.json();
                alert(`Erro: ${data.error || "Falha ao adicionar"}`);
            }
        } catch (error) {
            alert("Erro de conexão ao adicionar produto.");
        }
    };

    const categories = ["VIPs", "Caixas", "Passes", "Informações", "Termos de Serviço"];

    const [activeCategories, setActiveCategories] = useState("VIPs");
    const [selectedServer, setSelectedServer] = useState("Survival");

    const [storeProducts, setStoreProducts] = useState<any[]>([]);
    const [isLoadingProducts, setIsLoadingProducts] = useState(false);

    const serverMap: Record<string, string> = {
        "Kanto": "KANTO",
        "Kanto+": "KANTO_PLUS",
        "Survival": "SURVIVAL"
    };

    const categoryMap: Record<string, string> = {
        "VIPs": "VIPS",
        "Caixas": "CAIXAS",
        "Passes": "PASSES"
    };

    useEffect(() => {
        if (
            !isSubmitted ||
            activeCategories === "Informações" ||
            activeCategories === "Termos de Serviço"
        ) {
            return;
        }

        const fetchProducts = async () => {
            setIsLoadingProducts(true);
            try {
                const backendCategory = categoryMap[activeCategories];
                const backendServer = serverMap[selectedServer];

                const url = `${API_URL}/api/products/category/${backendCategory}?server=${backendServer}`;

                const response = await fetch(url);
                const data = await response.json();

                if (response.ok) {
                    setStoreProducts(data);
                } else {
                    setStoreProducts([]);
                }
            } catch (error) {
                setStoreProducts([]);
            } finally {
                setIsLoadingProducts(false);
            }
        };

        fetchProducts();
    }, [activeCategories, selectedServer, isSubmitted]);

    return (
        <div
            className="min-h-screen text-foreground transition-colors duration-300 bg-cover bg-center bg-no-repeat bg-fixed bg-blend-overlay bg-black/50"
            style={{ backgroundImage: `url(${storeBg})` }}
        >
            <Header />

            <div className="w-full max-w-4xl mx-auto pt-32 pb-12 px-6 flex flex-col items-center gap-8">
                <Box color="bg-background/95 shadow-xl" className="transition-all duration-500">
                    {!isSubmitted ? (
                        <div className="w-full flex flex-col items-center animate-in fade-in zoom-in duration-300">
                            <h2 className="font-title text-xl md:text-2xl mb-6 text-primary">
                                Insira seu Nick para continuar
                            </h2>
                            <form
                                onSubmit={handleSubmit}
                                className="w-full max-w-xs flex flex-col gap-6 justify-center items-center"
                            >
                                <Input
                                    label="Seu Nick"
                                    placeholder="Digite seu nick no servidor"
                                    value={nick}
                                    onChange={setNick}
                                />

                                {errorMsg && (
                                    <p className="text-red-500 text-sm font-semibold text-center animate-in fade-in">
                                        {errorMsg}
                                    </p>
                                )}

                                <Button
                                    label={isLoading ? "Verificando..." : "Entrar na Loja"}
                                    type="submit"
                                />
                            </form>
                        </div>
                    ) : (
                        <div className="w-full flex flex-col items-center gap-4 animate-in slide-in-from-bottom-4 duration-500">
                            <div className="relative group">
                                <img
                                    src={`https://mineskin.eu/helm/${nick}/100.png`}
                                    alt={`Skin de ${nick}`}
                                    className="w-24 h-24 md:w-32 md:h-32 rounded-lg shadow-xl border-4 border-button p-1 bg-white/10"
                                />
                                <div className="absolute -bottom-2 -right-2 bg-green-500 w-6 h-6 rounded-full border-4 border-secondary animate-pulse" />
                            </div>

                            <div className="flex flex-col items-center">
                                <h2 className="font-title text-2xl md:text-3xl text-primary">
                                    Bem-vindo(a), {nick}!
                                </h2>
                                <button
                                    onClick={() => {
                                        setIsSubmitted(false);
                                        setNick("");
                                        localStorage.removeItem("@colisao:nick");
                                    }}
                                    className="text-xs font-body opacity-60 hover:opacity-100 underline mt-2 transition-opacity"
                                >
                                    Não é você? Clique aqui para trocar.
                                </button>
                            </div>
                        </div>
                    )}
                </Box>



                {isSubmitted && (
                    <div className="w-full flex justify-center md:justify-center animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <Button
                            label="Ver Meu Carrinho"
                            destination="/carrinho"
                            icon={FaShoppingCart}
                            color="button"
                            className="w-full md:w-auto text-lg py-3 px-8 shadow-lg hover:scale-105 transition-transform"
                        />
                    </div>
                )}
            </div>

            <div className="w-5/6 mx-auto pb-20">
                {isSubmitted && (
                    <div className="w-full grid grid-cols-1 md:grid-cols-4 gap-6 mt-8 animate-in fade-in duration-700">

                        <aside className="md:col-span-1 flex flex-col gap-4">
                            <Box color="bg-background/95 shadow-xl" className="p-4! md:p-6!">
                                <Dropdown
                                    label="Servidor"
                                    options={["Kanto", "Kanto+", "Survival"]}
                                    value={selectedServer}
                                    onChange={(e) => setSelectedServer(e.target.value)}
                                />

                                <nav className="flex flex-col gap-2 w-full mt-4 pb-8">
                                    {categories.map((cat) => {
                                        const catKey = categoryMap[cat];

                                        const activePromo = promotions.find(p => {
                                            if (!p.isActive) return false;
                                            const promoCat = p.category?.toLowerCase();
                                            return promoCat === 'all' || promoCat === catKey?.toLowerCase();
                                        });

                                        return (
                                            <button
                                                key={cat}
                                                onClick={() => setActiveCategories(cat)}
                                                className={`
                                                w-full px-4 py-3 rounded-xl font-body font-bold transition-all flex items-center justify-between gap-2
                                                ${activeCategories === cat
                                                        ? "bg-button text-bright_text shadow-md"
                                                        : "hover:bg-secondary/20 text-foreground/75"}
                                            `}
                                            >
                                                <span className="text-left">{cat}</span>
                                                {activePromo && (
                                                    <span className="shrink-0 flex items-center gap-1 text-[10px] md:text-xs font-semibold bg-red-500/15 text-red-600 px-2 py-0.5 rounded-md">
                                                        <span>-{activePromo.discount}%</span>
                                                        <span className="opacity-75">|</span>
                                                        <CountdownTimer expiresAt={activePromo.expiresAt} />
                                                    </span>
                                                )}
                                            </button>
                                        );
                                    })}
                                </nav>

                                <TopDonorsPodium donors={topDonors} />
                            </Box>
                        </aside>

                        <main className="md:col-span-3">
                            <Box color="bg-background/95 shadow-xl" className="text-left! h-full">
                                <h2 className="font-title text-2xl mb-6 text-primary">{activeCategories}</h2>
                                
                                {activeCategories === "Informações" ? (
                                    <div className="font-body space-y-4 text-foreground/80">
                                        <h3 className="text-xl font-bold text-foreground">Como comprar no Colisão Cobblemon?</h3>
                                        <p>1. Certifique-se de estar logado com seu nick correto.</p>
                                        <p>2. Escolha o servidor desejado no menu lateral.</p>
                                        <p>3. Selecione seus itens e clique em "Ver Meu Carrinho" para ser redirecionado ao checkout.</p>
                                        <p>4. Após o pagamento você receberá seus itens em até 1 minuto online no servidor.</p>
                                        <div className="p-4 bg-button/10 border-l-4 border-button rounded-r-lg mt-6">
                                            <p className="text-sm italic">A entrega dos produtos é feita após a confirmação do pagamento.</p>
                                        </div>
                                    </div>
                                ) : activeCategories === "Termos de Serviço" ? (
                                    <div className="font-body space-y-6 text-sm leading-relaxed text-foreground/85 max-h-[70vh] overflow-y-auto pr-2">
                                        <div className="border-b border-secondary/20 pb-4 space-y-2">
                                            <h3 className="text-xl font-bold text-foreground">
                                                Termos de Serviço — Colisão Cobblemon
                                            </h3>
                                            <p className="text-xs text-foreground/60">
                                                Última atualização: 12/12/2026
                                            </p>
                                            <p>
                                                Bem-vindo(a) ao Colisão Cobblemon, um servidor independente e comunitário dedicado a proporcionar uma experiência personalizada reunindo Minecraft e o mod Cobblemon.
                                            </p>
                                            <p>
                                                Estes Termos de Serviço foram produzidos por Colisão Cobblemon, contactável via e-mail oficial{" "}
                                                <a href="mailto:colisaocobblemon@gmail.com" className="text-button underline">
                                                    colisaocobblemon@gmail.com
                                                </a>{" "}
                                                e servidor oficial no Discord{" "}
                                                <a
                                                    href="https://discord.gg/pCQEge6hUv"
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="text-button underline"
                                                >
                                                    discord.gg/pCQEge6hUv
                                                </a>
                                                .
                                            </p>
                                            <p>
                                                Ao acessar nosso site, utilizar nossos serviços, adquirir licenças digitais ou participar das nossas comunidades, você declara que leu e concorda com estes Termos.
                                            </p>
                                        </div>

                                        <section className="space-y-2">
                                            <h4 className="text-base font-bold text-primary">1. Pais e Responsáveis Legais</h4>
                                            <p>
                                                Entendemos a preocupação de pais e responsáveis quando menores de idade interagem e realizam compras online:
                                            </p>
                                            <ul className="list-disc pl-5 space-y-1.5">
                                                <li>
                                                    Nosso site utiliza conexão criptografada (HTTPS) e métodos de pagamento processados por plataformas terceirizadas (como o MercadoPago).
                                                </li>
                                                <li>
                                                    Não armazenamos números completos de cartão, códigos de segurança ou senhas bancárias em nossos servidores.
                                                </li>
                                                <li>
                                                    Dúvidas sobre itens, benefícios, prazos ou histórico de compras de menores podem ser enviadas a qualquer momento pelo Discord (discord.gg/pCQEge6hUv) ou pelo e-mail colisaocobblemon@gmail.com.
                                                </li>
                                            </ul>
                                        </section>

                                        <section className="space-y-2">
                                            <h4 className="text-base font-bold text-primary">2. Usuários Menores de Idade</h4>
                                            <p>
                                                Se você tiver menos de 18 anos, é obrigatório obter autorização prévia dos seus pais ou responsáveis legais antes de realizar qualquer compra na loja:
                                            </p>
                                            <ul className="list-disc pl-5 space-y-1.5">
                                                <li>Nunca utilize cartões, contas bancárias ou chaves Pix sem permissão expressa do titular.</li>
                                                <li>Nunca utilize meios de pagamento clonados, roubados ou obtidos de forma ilícita.</li>
                                                <li>Nunca tente fraudar, manipular ou burlar o sistema de checkout ou de entrega.</li>
                                            </ul>
                                            <p>
                                                O descumprimento dessas regras poderá resultar na suspensão ou no encerramento permanente da conta vinculada à infração, sem prejuízo das medidas legais cabíveis.
                                            </p>
                                        </section>

                                        <section className="space-y-2">
                                            <h4 className="text-base font-bold text-primary">3. Compras, Licenças Digitais e Entrega</h4>
                                            <p>Ao adquirir qualquer produto na loja do Colisão Cobblemon:</p>
                                            <ul className="list-disc pl-5 space-y-1.5">
                                                <li>
                                                    Você adquire uma licença digital pessoal, limitada e não transferível para uso dentro do servidor, vinculada à sua conta e ao seu UUID do Minecraft.
                                                </li>
                                                <li>
                                                    Os itens e benefícios são virtuais, não constituem bens físicos, não rendem juros e não podem ser convertidos em dinheiro real junto ao servidor.
                                                </li>
                                                <li>
                                                    A entrega ocorre automaticamente após a confirmação do pagamento pela plataforma processadora. Em caso de instabilidade técnica, a equipe verificará o pedido em até 48 horas úteis após abertura de chamado nos canais oficiais.
                                                </li>
                                                <li>
                                                    Caso o item não seja entregue corretamente ou você tenha preenchido o nick de forma equivocada antes do resgate, entre em contato imediatamente pelo Discord ou e-mail informando o comprovante da transação.
                                                </li>
                                                <li>
                                                    Caso o servidor encerre suas atividades de forma definitiva, comunicaremos a comunidade com antecedência mínima de 30 dias corridos, sempre que tecnicamente viável, e aplicaremos regra de reembolso proporcional ao período não utilizado em assinaturas ou benefícios temporários ativos.
                                                </li>
                                            </ul>
                                        </section>

                                        <section className="space-y-3">
                                            <h4 className="text-base font-bold text-primary">
                                                4. Política de Reembolso, Arrependimento e Contestações
                                            </h4>

                                            <div className="space-y-1.5">
                                                <h5 className="font-bold text-foreground">4.1 Direito de arrependimento (CDC)</h5>
                                                <p>
                                                    Nos termos do art. 49 do Código de Defesa do Consumidor, o comprador residente no Brasil pode solicitar o cancelamento e o reembolso integral em até 7 dias corridos a partir da compra ou entrega, desde que o item, pacote ou benefício ainda não tenha sido resgatado, aberto, consumido ou usufruído dentro do servidor. No momento do checkout, será exibido aviso claro informando quando um item for de ativação ou consumo imediato.
                                                </p>
                                            </div>

                                            <div className="space-y-1.5">
                                                <h5 className="font-bold text-foreground">4.2 Produto não entregue ou com defeito técnico</h5>
                                                <p>
                                                    Caso o produto adquirido não seja entregue no prazo de 48 horas úteis após a confirmação do pagamento, ou apresente falha técnica imputável ao servidor que impeça seu uso sem solução em prazo razoável, o comprador terá direito ao reembolso integral ou à reentrega equivalente, mediante solicitação pelos canais oficiais.
                                                </p>
                                            </div>

                                            <div className="space-y-1.5">
                                                <h5 className="font-bold text-foreground">4.3 Hipóteses sem reembolso</h5>
                                                <p>Observados os direitos legais aplicáveis, não há reembolso nos seguintes casos:</p>
                                                <ul className="list-disc pl-5 space-y-1.5">
                                                    <li>Itens consumíveis, caixas, chaves ou pacotes já resgatados, abertos ou integralmente utilizados pelo jogador.</li>
                                                    <li>Perda de acesso ou itens decorrente de banimento aplicado por violação comprovada destes Termos de Serviço.</li>
                                                    <li>Trocas, descartes ou perdas voluntárias realizadas pelo próprio jogador dentro da jogabilidade normal.</li>
                                                </ul>
                                            </div>

                                            <div className="space-y-1.5">
                                                <h5 className="font-bold text-foreground">4.4 Disputas e chargebacks</h5>
                                                <p>
                                                    Recomendamos que qualquer problema de entrega ou cobrança seja reportado primeiro ao nosso suporte para solução rápida, sem qualquer prejuízo ao direito do consumidor de acionar sua instituição financeira ou órgãos de defesa do consumidor.
                                                </p>
                                                <p>
                                                    Em caso de abertura de disputa ou chargeback indevido referente a item já entregue e usufruído, o servidor poderá suspender preventivamente a conta e o UUID associados à transação até a apuração do ocorrido, podendo aplicar bloqueio definitivo caso confirmada fraude. Eventuais medidas administrativas serão direcionadas à conta e aos identificadores da transação, evitando bloqueios genéricos por endereço IP compartilhado.
                                                </p>
                                            </div>
                                        </section>

                                        <section className="space-y-2">
                                            <h4 className="text-base font-bold text-primary">5. Regras de Uso Dentro do Servidor</h4>
                                            <p>Ao ingressar no Colisão Cobblemon, você concorda em:</p>
                                            <ul className="list-disc pl-5 space-y-1.5">
                                                <li>
                                                    Respeitar jogadores, equipe e demais membros da comunidade, evitando assédio, discurso de ódio, ameaças e divulgação de dados pessoais de terceiros (doxxing).
                                                </li>
                                                <li>Não utilizar cheats, exploits, duplicações, macros abusivas, scripts ou modificações não autorizadas.</li>
                                                <li>Não burlar sistemas de economia, trocas ou mecânicas protegidas.</li>
                                                <li>
                                                    Não praticar venda, compra ou troca de itens, moedas, contas, serviços ou Pokémon por dinheiro real ou bens externos (RMT).
                                                </li>
                                                <li>
                                                    Não manipular resultados de batalhas, torneios ou filas ranqueadas (win-trading), nem praticar golpes em trocas (scam).
                                                </li>
                                                <li>
                                                    Não utilizar contas alternativas (alts) para contornar punições ou burlar limites de eventos, recompensas, capturas ou recursos do servidor.
                                                </li>
                                            </ul>
                                            <p>
                                                As punições serão aplicadas de forma proporcional à gravidade e à reincidência da infração (advertência, silenciamento, suspensão temporária ou banimento permanente). Em caso de perda comprovada de Pokémon ou itens por falha interna do servidor ou do mod, a equipe avaliará a restauração conforme disponibilidade de logs técnicos, não havendo garantia de recuperação quando inexistir registro verificável.
                                            </p>
                                        </section>

                                        <section className="space-y-2">
                                            <h4 className="text-base font-bold text-primary">6. Propriedade Intelectual e Aviso de Não Afiliação</h4>
                                            <p>
                                                Os textos originais, logotipos próprios, plugins exclusivos, configurações personalizadas, artes autorais, eventos e identidade visual criados especificamente pela equipe do Colisão Cobblemon são protegidos pela legislação de direitos autorais, sendo proibida sua cópia, redistribuição ou uso comercial sem autorização prévia.
                                            </p>
                                            <p>
                                                O Colisão Cobblemon é um projeto independente e não é afiliado, patrocinado, endossado ou aprovado pela Mojang AB, Microsoft Corporation, Nintendo, Creatures Inc., Game Freak Inc., The Pokémon Company ou pelos desenvolvedores do mod Cobblemon. Minecraft, Pokémon e todos os nomes, marcas, personagens e recursos associados pertencem aos seus respectivos titulares. Mods, texturas e bibliotecas de terceiros permanecem regidos por suas respectivas licenças.
                                            </p>
                                        </section>

                                        <section className="space-y-2">
                                            <h4 className="text-base font-bold text-primary">7. Privacidade e Proteção de Dados (LGPD)</h4>
                                            <p>
                                                O tratamento de dados pessoais segue a Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018 — LGPD) e é detalhado em nossa Política de Privacidade complementar:
                                            </p>
                                            <ul className="list-disc pl-5 space-y-1.5">
                                                <li>
                                                    <strong>Dados coletados:</strong> nick, UUID do Minecraft, endereço IP, registros de conexão e chat para segurança e moderação, e-mail de contato e identificadores de pedido fornecidos pela plataforma de pagamento.
                                                </li>
                                                <li>
                                                    <strong>Finalidades e bases legais:</strong> execução do contrato e entrega dos serviços, prevenção a fraudes, moderação da comunidade e cumprimento de obrigações legais.
                                                </li>
                                                <li>
                                                    <strong>Crianças e adolescentes:</strong> o tratamento de dados de menores observa o art. 14 da LGPD, priorizando seu melhor interesse e o suporte aos responsáveis legais.
                                                </li>
                                                <li>
                                                    <strong>Compartilhamento e retenção:</strong> não vendemos dados pessoais. O compartilhamento limita-se a provedores essenciais (hospedagem, proteção de rede e processamento de pagamentos), mantendo-se os registros apenas pelo tempo necessário às finalidades informadas ou obrigações legais.
                                                </li>
                                                <li>
                                                    <strong>Direitos do titular:</strong> solicitações de acesso, correção, informação ou exclusão de dados podem ser enviadas para colisaocobblemon@gmail.com.
                                                </li>
                                            </ul>
                                        </section>

                                        <section className="space-y-2">
                                            <h4 className="text-base font-bold text-primary">8. Suspensão e Encerramento de Contas</h4>
                                            <p>
                                                A administração pode suspender ou encerrar contas que violem estes Termos de Serviço, remover conteúdos ofensivos ou ilegais e restringir acessos que comprometam a segurança da rede. Sempre que cabível, o jogador poderá solicitar revisão da punição via ticket no Discord ou por e-mail.
                                            </p>
                                            <p>
                                                O jogador é responsável pela guarda de suas credenciais de acesso. O compartilhamento voluntário de conta ocorre por risco do titular.
                                            </p>
                                        </section>

                                        <section className="space-y-2">
                                            <h4 className="text-base font-bold text-primary">9. Alterações nos Termos de Serviço</h4>
                                            <p>
                                                Estes Termos de Serviço podem ser atualizados periodicamente, com alteração da data no topo da página. Para mudanças relevantes que afetem preços, regras de reembolso, punições ou privacidade, notificaremos a comunidade via Discord e/ou site com antecedência razoável e solicitaremos novo aceite expresso no login do servidor ou no checkout antes de novas compras.
                                            </p>
                                        </section>

                                        <section className="space-y-2">
                                            <h4 className="text-base font-bold text-primary">10. Limitações de Responsabilidade</h4>
                                            <p>
                                                Dentro dos limites permitidos pela legislação brasileira, o Colisão Cobblemon não responde por falhas exclusivamente externas fora de seu controle operacional, tais como:
                                            </p>
                                            <ul className="list-disc pl-5 space-y-1.5">
                                                <li>Instabilidades dos serviços de autenticação da Mojang/Microsoft ou da conexão de internet do jogador.</li>
                                                <li>Erros causados por mods, pacotes de recursos ou versões não suportadas instalados por conta própria pelo jogador.</li>
                                                <li>Interrupções temporárias em plataformas terceirizadas (como Discord ou provedores externos de rede).</li>
                                            </ul>
                                        </section>

                                        <section className="space-y-2">
                                            <h4 className="text-base font-bold text-primary">11. Legislação Aplicável e Foro</h4>
                                            <p>
                                                Estes Termos de Serviço são regidos pelas leis da República Federativa do Brasil, em especial pelo Código de Defesa do Consumidor (Lei nº 8.078/1990), pelo Marco Civil da Internet (Lei nº 12.965/2014), pelo Decreto nº 7.962/2013 e pela LGPD (Lei nº 13.709/2018). Fica eleito o foro do domicílio do consumidor no Brasil para dirimir eventuais controvérsias oriundas de relações de consumo, ou o foro de Rio de Janeiro/RJ nos demais casos.
                                            </p>
                                        </section>

                                        <section className="space-y-2 border-t border-secondary/20 pt-4">
                                            <h4 className="text-base font-bold text-primary">12. Contato</h4>
                                            <p>
                                                Discord oficial:{" "}
                                                <a
                                                    href="https://discord.gg/pCQEge6hUv"
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="text-button underline"
                                                >
                                                    discord.gg/pCQEge6hUv
                                                </a>
                                            </p>
                                            <p>
                                                E-mail de suporte e privacidade:{" "}
                                                <a href="mailto:colisaocobblemon@gmail.com" className="text-button underline">
                                                    colisaocobblemon@gmail.com
                                                </a>
                                            </p>
                                            <div className="p-4 bg-button/10 border-l-4 border-button rounded-r-lg mt-4">
                                                <p className="text-sm italic">
                                                    Ao utilizar os serviços do Colisão Cobblemon, você confirma que leu e aceita estes Termos de Serviço.
                                                </p>
                                            </div>
                                        </section>
                                    </div>
                                ) : isLoadingProducts ? (
                                    <div className="flex justify-center items-center h-32">
                                        <p className="text-foreground/70 font-body animate-pulse">Carregando produtos de {selectedServer}...</p>
                                    </div>
                                ) : storeProducts.length === 0 ? (
                                    <div className="flex justify-center items-center h-32">
                                        <p className="text-foreground/50 font-body italic">Nenhum produto encontrado nesta categoria.</p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 ">
                                        {storeProducts.map((item: any) => {
                                            const getImageUrl = (path?: string) => {
                                                if (!path) return undefined;
                                                if (path.startsWith("http")) return path;
                                                return path.startsWith("/")
                                                    ? `${API_URL}${path}`
                                                    : `${API_URL}/${path}`;
                                            };

                                            return (
                                                <Card
                                                    key={item.id}
                                                    id={item.id}
                                                    productName={item.productName || item.title}
                                                    price={item.price}
                                                    originalPrice={item.originalPrice}
                                                    hasPromotion={item.hasPromotion}
                                                    photoUrl={getImageUrl(item.photoUrl) || ""}
                                                    description={item.description}
                                                    descriptionImage={getImageUrl(item.descriptionImage)}
                                                    onAdd={handleAddToCart}
                                                />
                                            );
                                        })}
                                    </div>
                                )}
                            </Box>
                        </main>
                    </div>
                )}
            </div>
        </div>
    );
}