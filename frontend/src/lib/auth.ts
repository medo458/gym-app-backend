export type Role = "member" | "trainer";
export interface JwtPayload { id?: string; email?: string; role?: Role; exp?: number; }
const TOKEN_KEY="gym_token";
export const getToken=()=>localStorage.getItem(TOKEN_KEY);
export const setToken=(token:string)=>localStorage.setItem(TOKEN_KEY,token);
export const clearToken=()=>localStorage.removeItem(TOKEN_KEY);
export function decodeToken(token:string):JwtPayload|null{try{const payload=token.split(".")[1];if(!payload)return null;const normalized=payload.replace(/-/g,"+").replace(/_/g,"/");return JSON.parse(atob(normalized));}catch{return null;}}
export function getCurrentUser(){const token=getToken();if(!token)return null;const payload=decodeToken(token);if(!payload)return null;if(payload.exp&&payload.exp*1000<Date.now()){clearToken();return null;}return payload;}