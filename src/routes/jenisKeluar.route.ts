import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { JenisKeluarControllers } from "../controllers/jenisKeluar.controller";

const jenisKeluarRoute: Router = Router();

// find all
jenisKeluarRoute.get("/", authMiddleware, JenisKeluarControllers.findAll);

export default jenisKeluarRoute;
