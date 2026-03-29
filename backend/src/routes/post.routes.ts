import { Router } from "express";
import {deleteReply, getPost, getReplies, postReplies} from "../controllers/post.controller";
import { putPostVote, putReplyVote } from "../controllers/vote.controller";
import { postingRateLimit } from "../middleware/rate-limit";

const postRouter = Router();

postRouter.get("/:postId", getPost);

postRouter.get("/:postId/replies", getReplies);

postRouter.post("/:postId/replies", postingRateLimit, postReplies);

postRouter.put("/:postId/vote", putPostVote);

postRouter.put("/:postId/replies/:replyId/vote", putReplyVote);

postRouter.delete("/:postId/:replyId", deleteReply);

export {postRouter};
