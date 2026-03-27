import { Router } from "express";
import { deleteUser, getUserById, getUsers, postUser } from "../controllers/user.controller";

const userRouter = Router();

userRouter.get("/", getUsers);
userRouter.post("/", postUser);
userRouter.get("/:userId", getUserById);
userRouter.delete("/:userId", deleteUser);

export { userRouter };
