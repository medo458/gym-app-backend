import dotenv from "dotenv";

dotenv.config({
  path: process.env.DOTENV_CONFIG_PATH ?? ".env",
  quiet: true,
});

dotenv.config({
  path: ".env",
  quiet: true,
});

import { JwtPayload } from "../types/auth-request";

const jwt = require("jsonwebtoken");
const secret = process.env.JWT_SECRET;

if (!secret) {
    throw new Error("JWT_SECRET is not set in environment variables");
}

export const generateToken = (
    payload: object,
    expiresIn: string | number = process.env.JWT_EXPIRATION || "1h"
) => {
    return jwt.sign(payload, secret, { expiresIn });
};

export const verifyToken = (token: string): JwtPayload => {
    try {
        return jwt.verify(token, secret) as JwtPayload;
    } catch (error) {
        throw new Error("Invalid token");
    }
};