import nodemailer from "nodemailer";
import PDFDocument from "pdfkit";
import { PromotionHelper } from "../utils/promotionHelper";

export interface PaymentReceiptInfo {
    orderId: string | number;
    paymentId: string;
    paymentMethod: string;
    approvedAt: string;
    buyerName?: string | null;
    buyerEmail?: string | null;
    buyerCpf?: string | null;
}

function maskCpf(cpf?: string | null): string {
    const digits = (cpf ?? "").replace(/\D/g, "");
    if (digits.length !== 11) return "Não informado";
    return `***.${digits.slice(3, 6)}.${digits.slice(6, 9)}-**`;
}

function buildReceiptPdfBuffer(params: {
    nick: string;
    orderId: string | number;
    paymentId: string;
    paymentMethod: string;
    approvedDate: string;
    buyerName: string;
    buyerEmail: string;
    maskedCpf: string;
    items: any[];
    total: number;
}): Promise<Buffer> {
    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({ size: "A4", margin: 50 });
        const chunks: Buffer[] = [];

        doc.on("data", (chunk: Buffer) => chunks.push(chunk));
        doc.on("end", () => resolve(Buffer.concat(chunks)));
        doc.on("error", reject);

        doc.fontSize(18).font("Helvetica-Bold").text("Comprovante de Pedido — Loja Colisão Cobblemon");
        doc.moveDown(0.3);
        doc
            .fontSize(9)
            .font("Helvetica")
            .fillColor("#6b7280")
            .text("Documento sem valor fiscal (comprovante interno de confirmação de pagamento).");

        doc.moveDown(1.2).fillColor("#111827").fontSize(11);
        doc.text(`Pedido: #${params.orderId}`);
        doc.text(`Transação Mercado Pago: ${params.paymentId}`);
        doc.text(`Jogador: ${params.nick}`);
        doc.text(`Comprador: ${params.buyerName}`);
        doc.text(`E-mail: ${params.buyerEmail}`);
        doc.text(`CPF: ${params.maskedCpf}`);
        doc.text(`Método: ${params.paymentMethod}`);
        doc.text(`Aprovado em: ${params.approvedDate}`);

        doc.moveDown(1.2);
        doc.font("Helvetica-Bold").text("Itens do pedido");
        doc.moveTo(50, doc.y + 4).lineTo(545, doc.y + 4).strokeColor("#111827").stroke();
        doc.moveDown(0.7).font("Helvetica");

        for (const item of params.items) {
            const unitPrice = Number(item.product.price);
            const subtotal = unitPrice * item.quantity;
            const promoNote = item.product.hasPromotion
                ? ` (De R$ ${Number(item.product.originalPrice).toFixed(2)} por R$ ${unitPrice.toFixed(2)}/un.)`
                : "";

            doc.text(
                `${item.quantity}x ${item.product.productName} (${item.product.server})${promoNote} — R$ ${subtotal.toFixed(2)}`
            );
            doc.moveDown(0.3);
        }

        doc.moveTo(50, doc.y + 4).lineTo(545, doc.y + 4).strokeColor("#d1d5db").stroke();
        doc
            .moveDown(0.8)
            .fontSize(13)
            .font("Helvetica-Bold")
            .text(`Total pago: R$ ${params.total.toFixed(2)}`, { align: "right" });

        doc.end();
    });
}

export class EmailService {
    private static transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
        },
    });

    static async sendPurchaseNotification(
        nick: string,
        items: any[],
        receipt: PaymentReceiptInfo
    ) {
        try {
            const discountedItems = await PromotionHelper.applyToCartItems(items);
            const total = discountedItems.reduce(
                (acc, item) => acc + Number(item.product.price) * item.quantity,
                0
            );

            const itemsList = discountedItems
                .map((item) => {
                    const priceStr = item.product.hasPromotion
                        ? `R$${item.product.price.toFixed(2)} (Antigo: R$${item.product.originalPrice.toFixed(2)})`
                        : `R$${item.product.price.toFixed(2)}`;

                    return `${item.quantity}x ${item.product.productName} - ${priceStr} (${item.product.server})`;
                })
                .join("\n");

            const approvedDate = new Date(receipt.approvedAt).toLocaleString("pt-BR", {
                timeZone: "America/Sao_Paulo"
            });

            const buyerName = receipt.buyerName?.trim() || "Não informado";
            const buyerEmail = receipt.buyerEmail?.trim() || "Não informado";
            const maskedCpf = maskCpf(receipt.buyerCpf);
            
            const pdfBuffer = await buildReceiptPdfBuffer({
                nick,
                orderId: receipt.orderId,
                paymentId: receipt.paymentId,
                paymentMethod: receipt.paymentMethod,
                approvedDate,
                buyerName,
                buyerEmail,
                maskedCpf,
                items: discountedItems,
                total,
            });

            const recipients = ["colisaocobblemon@gmail.com"];
            if (receipt.buyerEmail && receipt.buyerEmail !== "colisaocobblemon@gmail.com") {
                recipients.push(receipt.buyerEmail);
            }

            const mailOptions = {
                from: `"Loja Colisão" <${process.env.EMAIL_USER}>`,
                to: recipients.join(", "),
                subject: `Compra de R$${total.toFixed(2)} feita para ${nick}`,
                text: `${nick} comprou os seguintes produtos:\n\n${itemsList}`,
                attachments: [
                    {
                        filename: `comprovante_pedido_${receipt.orderId}.pdf`,
                        content: pdfBuffer,
                        contentType: "application/pdf",
                    },
                ],
            };

            await this.transporter.sendMail(mailOptions);
            console.log(`[EMAIL] Comprovante de compra de ${nick} enviada com sucesso!`);
        } catch (error) {
            console.error("[EMAIL] Erro ao enviar e-mail de notificação:", error);
        }
    }
}