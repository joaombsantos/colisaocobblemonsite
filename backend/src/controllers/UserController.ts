import { Request, Response } from 'express';
import { DatabaseSync } from 'node:sqlite';
import { prisma } from "../config/prisma";
import Client from 'ssh2-sftp-client';
import path from 'path';
import fs from 'fs';
import auth from '../config/auth';

export class UserController {
    static async signUp(req: Request, res: Response) {
        try {
            const { email, name, password } = req.body;
            
            const userExists = await prisma.user.findUnique({ where: { email } });
            if (userExists) {
                return res.status(400).json({ error: "Este e-mail já está em uso." });
            }

            const { hash, salt } = await auth.generatePassword(password);

            const createdUser = await prisma.user.create({
                data: {
                    email,
                    name,
                    hash,
                    salt,
                    accessLevel: "ADMIN"
                },
                select: { id: true, email: true, name: true, accessLevel: true, createdAt: true }
            });

            return res.status(201).json(createdUser);
        } catch (error: any) {
            return res.status(500).json({ error: error.message });
        }
    }

    static async login(req: Request, res: Response) {
        try {
            const { email, password } = req.body;

            const user = await prisma.user.findUnique({ where: { email } });
            if (!user) {
                return res.status(401).json({ error: "Credenciais inválidas." });
            }

            const isPasswordValid = await auth.checkPassword(password, user.hash, user.salt);
            if (!isPasswordValid) {
                return res.status(401).json({ error: "Credenciais inválidas." });
            }

            const token = auth.generateJWT(user.id, user.accessLevel);

            return res.json({
                token,
                user: { id: user.id, email: user.email, name: user.name, accessLevel: user.accessLevel }
            });
        } catch (error: any) {
            return res.status(500).json({ error: error.message });
        }
    }

    static async getUser(req: Request, res: Response) {
        try {
            const { id } = req.params as { id: string };
            const user = await prisma.user.findUnique({
                where: { id },
                select: { id: true, email: true, name: true, accessLevel: true, createdAt: true }
            });

            if (!user) return res.status(404).json({ error: "Usuário não encontrado." });

            return res.json(user);
        } catch (error: any) {
            return res.status(500).json({ error: error.message });
        }
    }

    static async getAllUsers(req: Request, res: Response) {
        try {
            const users = await prisma.user.findMany({
                select: { id: true, email: true, name: true, accessLevel: true, createdAt: true }
            });
            return res.json(users);
        } catch (error: any) {
            return res.status(500).json({ error: error.message });
        }
    }

    static async updateUser(req: Request, res: Response) {
        try {
            const { id } = req.params as { id: string };
            const { email, name, password } = req.body;

            const updateData: any = {};
            if (email) updateData.email = email;
            if (name) updateData.name = name;
            
            if (password) {
                const { hash, salt } = await auth.generatePassword(password);
                updateData.hash = hash;
                updateData.salt = salt;
            }

            const updatedUser = await prisma.user.update({
                where: { id },
                data: updateData,
                select: { id: true, email: true, name: true, accessLevel: true }
            });

            return res.json(updatedUser);
        } catch (error: any) {
            return res.status(500).json({ error: "Erro ao atualizar usuário. Verifique se o e-mail já não está em uso." });
        }
    }

    static async deleteOwnUser(req: Request, res: Response) {
        try {
            const userId = (req as any).userId; 
            
            if (!userId) {
                return res.status(401).json({ error: "Acesso não autorizado." });
            }

            await prisma.user.delete({ where: { id: userId } });
            return res.status(204).send();
        } catch (error: any) {
            return res.status(500).json({ error: error.message });
        }
    }

    static async deleteUser(req: Request, res: Response) {
        try {
            const { id } = req.params as { id: string };
            await prisma.user.delete({ where: { id } });
            
            return res.status(204).send();
        } catch (error: any) {
            return res.status(500).json({ error: "Erro ao deletar. O usuário pode não existir." });
        }
    }

    static async verifyNick(req: Request, res: Response) {
        let db;
        const sftp = new Client();

        const tempDbPath = path.join(__dirname, 'temp_nlogin.db');

        try {
            const { nick } = req.body;

            await sftp.connect({
                host: process.env.SFTP_HOST as string,
                port: Number(process.env.SFTP_PORT) || 2022,
                username: process.env.SFTP_USERNAME as string,
                password: process.env.SFTP_PASSWORD as string
            });

            const remotePath = 'plugins/nlogin/nlogin.db';
            await sftp.fastGet(remotePath, tempDbPath);
            await sftp.end();

            db = new DatabaseSync(tempDbPath);

            const stmt = db.prepare(
                'SELECT last_name FROM nlogin WHERE last_name = ? COLLATE NOCASE'
            );

            const row = stmt.get(nick) as { last_name: string } | undefined;

            if (!row) {
                return res.status(404).json({
                    success: false,
                    error: 'Você precisa se registrar no servidor primeiro!'
                });
            }

            return res.json({
                success: true,
                nick: row.last_name
            });

        } catch (error) {
            console.error("Erro ao processar SQLite via SFTP:", error);
            return res.status(500).json({
                error: 'Erro interno ao acessar os dados do servidor.'
            });
        } finally {
            if (db) db.close();
            if (fs.existsSync(tempDbPath)) {
                fs.unlinkSync(tempDbPath);
            }
        }
    }
}