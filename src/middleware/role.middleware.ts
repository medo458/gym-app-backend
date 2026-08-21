import { Request, Response, NextFunction } from "express";
import { AuthRequest, JwtPayload } from "../types/auth-request";


export function requireRole(...allowedRoles: string[]) {
    return (req: Request, res: Response, next: NextFunction) => {
        const authReq = req as AuthRequest;
        if(!authReq)
        {
            return res.status(401).json({ message: "Not authenticated" });
        } 
        if(!allowedRoles.includes(authReq.user.role)){
            return res.status(403).json({message : "Forbidden: insufficient permissions"})
        }
        next();
    };
}