import { Router } from "express";
import {getPost, getReplies, postReplies} from "../controllers/post.controller";

const postRouter = Router();

postRouter.get("/[postId]", getPost);

postRouter.get("/[postId]/replies", getReplies);

postRouter.post("/[postId]/replies", postReplies);

export {postRouter};