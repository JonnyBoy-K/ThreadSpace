import { Router } from "express";
import {postAttachment, postAttachmentToReply, getAttachment, deleteAttachment} from "../controllers/attachment.controller"
import { postingRateLimit } from "../middleware/rate-limit";
import { upload } from "../middleware/upload";

const attachmentRouter = Router();

attachmentRouter.post("/posts/:postId", postingRateLimit, upload.single("file"), postAttachment);

attachmentRouter.post("/replies/:replyId", postingRateLimit, upload.single("file"), postAttachmentToReply);

attachmentRouter.get("/:attachmentId", getAttachment);

attachmentRouter.delete("/:attachmentId", deleteAttachment);

export {attachmentRouter};
