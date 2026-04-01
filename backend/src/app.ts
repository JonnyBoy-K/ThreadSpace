import express from "express";
import cors from "cors";

import { env } from "./config/env";
import { errorHandler, notFoundHandler } from "./middleware/error-handler";
import { healthRouter } from "./routes/health.routes";
import {channelRouter} from "./routes/channel.routes";
import {postRouter} from "./routes/post.routes";
import {attachmentRouter} from "./routes/attachment.routes"
import { userRouter } from "./routes/user.routes";
import { authRouter } from "./routes/auth.routes";
import { searchRouter } from "./routes/search.routes";

export const app = express();

app.use(
  cors({
    origin: env.corsOrigin,
    credentials: true,
  }),
);
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({
    name: "cmpt353-project-backend",
    message: "Environment scaffold is running.",
  });
});

app.use("/health", healthRouter);
app.use("/api/channels", channelRouter)
app.use("/api/posts", postRouter)
app.use("/api/attachments", attachmentRouter)
app.use("/api/users", userRouter)
app.use("/api/auth", authRouter)
app.use("/api/search", searchRouter)

app.use(notFoundHandler);
app.use(errorHandler);
