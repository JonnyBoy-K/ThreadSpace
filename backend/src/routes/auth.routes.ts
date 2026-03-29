import { Router } from "express";
import { signIn } from "../controllers/auth.controller";
import { loginRateLimit } from "../middleware/rate-limit";

const authRouter = Router();

authRouter.post("/sign-in", loginRateLimit, signIn);

export { authRouter };
