import { Router } from "express";
import {deleteReply, getPost, getReplies, postReplies} from "../controllers/post.controller";

const postRouter = Router();

postRouter.get("/:postId", getPost);

postRouter.get("/:postId/replies", getReplies);

postRouter.post("/:postId/replies", postReplies);

postRouter.delete("/:postId/:replyId", deleteReply);

export {postRouter};