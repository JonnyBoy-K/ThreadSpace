import { Router } from "express";
import {deleteReply, getPost, getReplies, postReplies} from "../controllers/post.controller";
import { postingRateLimit } from "../middleware/rate-limit";

const postRouter = Router();

postRouter.get("/:postId", getPost);

postRouter.get("/:postId/replies", getReplies);

postRouter.post("/:postId/replies", postingRateLimit, postReplies);

postRouter.delete("/:postId/:replyId", deleteReply);

export {postRouter};
