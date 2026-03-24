import { Request, Response } from "express";
import { prisma } from "../lib/prisma";

//gets a post by id
export const getPost = async (_req: Request, _res: Response) => {};

//get all replies to a post or reply
export const getReplies = async (_req: Request, _res: Response) => {};

//post a reply to a post or reply
export const postReplies = async (_req: Request, _res: Response) => {};

// delete a reply
export const deleteReply = async (_req: Request, _res: Response) => {};