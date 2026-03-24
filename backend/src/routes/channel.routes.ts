import { Router } from "express";
import { getChannelById, getChannels, getPosts, postChannel, postPosts } from "../controllers/channel.controller";

const channelRouter = Router();

channelRouter.get("/", getChannels);

channelRouter.post("/", postChannel);

channelRouter.get("/[channelId]", getChannelById);

channelRouter.get("/[channelId]/posts", getPosts);

channelRouter.post("/[channelId]/posts", postPosts);

export { channelRouter };