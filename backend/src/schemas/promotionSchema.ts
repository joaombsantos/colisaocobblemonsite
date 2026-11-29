import { z } from 'zod';

export const promotionSchema = z.object({
    body: z.object({
        category: z.enum(['all', 'vips', 'caixas', 'passes', 'ALL', 'VIPS', 'CAIXAS', 'PASSES'])
            .transform((val) => val.toLowerCase()),
        discount: z.number().min(1).max(99),
        time_days: z.number().int().min(0).default(0),
        time_hours: z.number().int().min(0).max(23).default(0),
        time_minutes: z.number().int().min(0).max(59).default(0),
    }).refine((data) => data.time_days > 0 || data.time_hours > 0 || data.time_minutes > 0, {
        message: "A duração total deve ser maior que zero.",
    })
});