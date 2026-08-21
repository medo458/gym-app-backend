import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { getCurrentUser, type Role } from "../lib/auth";
export default function ProtectedRoute({children,role}:{children:ReactNode;role?:Role}){const user=getCurrentUser();if(!user)return <Navigate to="/login" replace/>;if(role&&user.role!==role)return <Navigate to={user.role==="trainer"?"/trainer":"/member"} replace/>;return children;}