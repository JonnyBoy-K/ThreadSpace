import { Router } from "express";
import {postAttachment, postAttachmentToReply, getAttachment} from "../controllers/attachment.controller"

const attachmentRouter = Router();

attachmentRouter.post("/[postId]/attachment", postAttachment);

attachmentRouter.post("/[replyId]/attachment", postAttachmentToReply);

attachmentRouter.get("/[attachmentId]", getAttachment);

export {attachmentRouter};