import { z } from 'zod';

export const signupSchema = z.object({
    body: z.object({
        email: z.email("Formato de e-mail inválido."),
        name: z.string().min(1, "Nome não pode ser vazio"),
        password: z.string()
            .min(8, "A senha deve ter pelo menos 8 caracteres."),
    })
});

export const loginSchema = z.object({
    body: z.object({
        email: z.email("Formato de e-mail inválido."),
        password: z.string()
            .min(1, "A senha não pode estar vazia.")
    })
});

export const updateUserSchema = z.object({
    body: z.object({
        email: z.email("Formato de e-mail inválido.").optional(),
        name: z.string().min(1, "Nome não pode ser vazio").optional(),
        password: z.string()
            .min(6, "A senha deve ter pelo menos 6 caracteres.").optional(),
    })
});

export const verifyUserSchema = z.object({
    body: z.object({
        nick: z.string({
            message: 'O nick é obrigatório.'
        })
            .min(3, 'O nick deve ter pelo menos 3 caracteres.')
            .max(16, 'O nick não pode ter mais de 16 caracteres.')
            .trim()
            .regex(/^[a-zA-Z0-9_]+$/, 'O nick contém caracteres inválidos. Use apenas letras, números e underline (_).'),
    })
});