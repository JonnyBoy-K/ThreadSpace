import { Router } from "express";
import { deleteChannel, deletePost, getChannelById, getChannels, getPosts, postChannel, postPosts } from "../controllers/channel.controller";

const channelRouter = Router();

channelRouter.get("/", getChannels);

channelRouter.post("/", postChannel);

channelRouter.get("/:channelId", getChannelById);

channelRouter.get("/:channelId/posts", getPosts);

channelRouter.post("/:channelId/posts", postPosts);

channelRouter.delete("/:channelId", deleteChannel)

channelRouter.delete("/:channelId/:postId", deletePost)

export { channelRouter };
