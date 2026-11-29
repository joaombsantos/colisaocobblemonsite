import { Request, Response, NextFunction } from 'express';
import auth from '../config/auth';

declare global {
    namespace Express {
        interface Request {
            userId?: string;
            accessLevel?: string;
        }
    }
}

export const verifyJwt = (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        return res.status(401).json({ error: 'Token não fornecido.' });
    }

    const parts = authHeader.split(' ');

    if (parts.length !== 2) {
        return res.status(401).json({ error: 'Erro de formatação do token.' });
    }

    const [scheme, token] = parts as [string, string];

    if (!/^Bearer$/i.test(scheme)) {
        return res.status(401).json({ error: 'Token mal formatado.' });
    }

    const decoded = auth.decodeJWT(token) as any;

    if (!decoded || !decoded.sub) {
        return res.status(401).json({ error: 'Token inválido ou expirado.' });
    }

    req.userId = decoded.sub.id;
    req.accessLevel = decoded.sub.accessLevel;

    return next();
};