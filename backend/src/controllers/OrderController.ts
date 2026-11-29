import { Request, Response } from 'express';
import { prisma } from "../config/prisma";

export class OrderController {
    // ==========================================
    // READ
    // ==========================================
    static async getAllOrders(req: Request, res: Response) {
        try {
            const orders = await prisma.order.findMany({
                include: {
                    items: {
                        include: {
                            product: {
                                select: { productName: true, server: true }
                            }
                        }
                    }
                },
                orderBy: { createdAt: 'desc' }
            });

            return res.status(200).json(orders);
        } catch (error: any) {
            return res.status(500).json({ message: error.message });
        }
    }

    // ==========================================
    // READ
    // ==========================================
    static async getMonthlyRevenue(req: Request, res: Response) {
        try {
            const paidOrders = await prisma.order.findMany({
                where: { status: 'PAID' },
                select: { total: true, createdAt: true }
            });

            const revenueByMonth = paidOrders.reduce((acc: any, order) => {
                const date = new Date(order.createdAt);
                const monthYear = `${date.getMonth() + 1}-${date.getFullYear()}`;

                if (!acc[monthYear]) acc[monthYear] = 0;
                acc[monthYear] += Number(order.total);

                return acc;
            }, {});

            return res.status(200).json(revenueByMonth);
        } catch (error: any) {
            return res.status(500).json({ message: error.message });
        }
    }

    // ==========================================
    // READ
    // ==========================================
    static async getTopBuyers(req: Request, res: Response) {
        try {
            const limit = Number(req.query.limit) || 5;
            const now = new Date();

            const month = req.query.month ? Number(req.query.month) : now.getMonth() + 1;
            const year = req.query.year ? Number(req.query.year) : now.getFullYear();

            const startDate = new Date(year, month - 1, 1, 0, 0, 0, 0);
            const endDate = new Date(year, month, 0, 23, 59, 59, 999);

            const grouped = await prisma.order.groupBy({
                by: ['nick'],
                where: {
                    status: { in: ['PAID', 'DELIVERED'] },
                    createdAt: {
                        gte: startDate,
                        lte: endDate
                    }
                },
                _sum: {
                    total: true
                },
                _count: {
                    id: true
                }
            });

            const formatted = grouped
                .map((item) => ({
                    nick: item.nick,
                    totalSpent: Number(item._sum.total || 0),
                    ordersCount: Number(item._count.id || 0)
                }))
                .sort((a, b) => b.totalSpent - a.totalSpent)
                .slice(0, limit);

            return res.status(200).json(formatted);
        } catch (error: any) {
            console.error('[ORDER] Erro em getTopBuyers:', error);
            return res.status(500).json({ message: error.message });
        }
    }

    // ==========================================
    // READ
    // ==========================================
    static async getSalesByCategory(req: Request, res: Response) {
        try {
            const { month, year } = req.query;

            if (!month || !year) {
                return res.status(400).json({ error: "Parâmetros 'month' e 'year' são obrigatórios." });
            }

            const startDate = new Date(Number(year), Number(month) - 1, 1);
            const endDate = new Date(Number(year), Number(month), 0, 23, 59, 59);

            const orderItems = await prisma.orderItem.findMany({
                where: {
                    order: {
                        status: 'PAID',
                        createdAt: {
                            gte: startDate,
                            lte: endDate
                        }
                    }
                },
                include: {
                    product: {
                        select: { category: true }
                    }
                }
            });

            const salesByCategory = orderItems.reduce((acc: Record<string, number>, item) => {
                const category = item.product.category;

                if (!acc[category]) acc[category] = 0;
                acc[category] += item.quantity;

                return acc;
            }, {});

            const formattedData = Object.entries(salesByCategory).map(([category, count]) => ({
                category,
                sells: count
            }));

            return res.status(200).json(formattedData);
        } catch (error: any) {
            return res.status(500).json({ message: error.message });
        }
    }

    // ==========================================
    // READ
    // ==========================================
    static async getSalesByProduct(req: Request, res: Response) {
        try {
            const { month, year } = req.query;

            if (!month || !year) {
                return res.status(400).json({ error: "Parâmetros 'month' e 'year' são obrigatórios." });
            }

            const startDate = new Date(Number(year), Number(month) - 1, 1);
            const endDate = new Date(Number(year), Number(month), 0, 23, 59, 59);

            const orderItems = await prisma.orderItem.findMany({
                where: {
                    order: {
                        status: 'PAID',
                        createdAt: {
                            gte: startDate,
                            lte: endDate
                        }
                    }
                },
                include: {
                    product: {
                        select: { id: true, productName: true, server: true }
                    }
                }
            });

            const salesByProductMap = orderItems.reduce((acc: any, item) => {
                const productId = item.product.id;

                if (!acc[productId]) {
                    acc[productId] = {
                        productId: productId,
                        productName: item.product.productName,
                        server: item.product.server,
                        sells: 0
                    };
                }

                acc[productId].sells += item.quantity;

                return acc;
            }, {});

            const formattedData = Object.values(salesByProductMap).sort((a: any, b: any) => b.sells - a.sells);

            return res.status(200).json(formattedData);
        } catch (error: any) {
            return res.status(500).json({ message: error.message });
        }
    }
}