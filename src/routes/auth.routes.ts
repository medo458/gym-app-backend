import {Router} from "express";
import { authenticate } from "../middleware/auth.middleware";
import { registerUser, loginUser } from "../controllers/auth.controller";

const route = Router();

route.post("/register", registerUser)
route.post("/login", loginUser)

export default route;