import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import jsonwebtoken from "jsonwebtoken";

const keysDir = path.resolve(__dirname, '..', '..', 'keys');
const PRIV_KEY_PATH = path.join(keysDir, "id_rsa_priv.pem");
const PUB_KEY_PATH = path.join(keysDir, "id_rsa_pub.pem");

const PRIV_KEY = fs.readFileSync(PRIV_KEY_PATH, "utf-8");
const PUB_KEY = fs.readFileSync(PUB_KEY_PATH, "utf-8");

const generatePassword = (password: string): Promise<{ salt: string; hash: string }> => {
    return new Promise((resolve, reject) => {
        const salt = crypto.randomBytes(32).toString("hex");
        crypto.pbkdf2(password, salt, 10000, 64, "sha512", (err, derivedKey) => {
            if (err) reject(new Error("Error generating password"));
            else resolve({ salt, hash: derivedKey.toString("hex") });
        });
    });
};

const checkPassword = (password: string, hash: string, salt: string): Promise<boolean> => {
    return new Promise((resolve, reject) => {
        crypto.pbkdf2(password, salt, 10000, 64, "sha512", (err, derivedKey) => {
            if (err) reject(new Error("Error checking password"));
            else resolve(derivedKey.toString("hex") === hash);
        });
    });
};

const generateJWT = (userId: string, accessLevel: string) => {
    try {
        const payload = {
            sub: { id: userId, accessLevel: accessLevel },
            iat: Math.floor(Date.now() / 1000),
        };

        return jsonwebtoken.sign(payload, PRIV_KEY, { expiresIn: '7d', algorithm: "RS256" });
    } catch (error) {
        throw new Error("Error generating token");
    }
};

const decodeJWT = (token: string) => {
    try {
        return jsonwebtoken.verify(token, PUB_KEY, { algorithms: ['RS256'] });
    } catch (error) {
        console.log("Invalid token");
        return null;
    }
};

export default {
    generatePassword,
    checkPassword,
    generateJWT,
    decodeJWT
};