import { Router } from "express";
import { deleteChannel, deletePost, getChannelById, getChannelByName, getChannels, getPosts, postChannel, postPosts } from "../controllers/channel.controller";
import { postingRateLimit } from "../middleware/rate-limit";

const channelRouter = Router();

channelRouter.get("/", getChannels);

channelRouter.post("/", postingRateLimit, postChannel);

channelRouter.get("/by-name/:channelName", getChannelByName);

channelRouter.get("/:channelId", getChannelById);

channelRouter.get("/:channelId/posts", getPosts);

channelRouter.post("/:channelId/posts", postingRateLimit, postPosts);

channelRouter.delete("/:channelId", deleteChannel)

channelRouter.delete("/:channelId/:postId", deletePost)

export { channelRouter };
