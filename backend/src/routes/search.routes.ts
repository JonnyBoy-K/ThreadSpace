import { Router } from "express";
import { getSearchResults } from "../controllers/search.controller";

const searchRouter = Router();

searchRouter.get("/", getSearchResults);

export { searchRouter };
