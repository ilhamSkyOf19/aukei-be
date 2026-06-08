import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";
import { JenisKeluarControllers } from "../controllers/jenisKeluar.controller";

const jenisKeluarRoute: Router = Router();

// find all
jenisKeluarRoute.get(
  "/",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  JenisKeluarControllers.findAll,
);

export default jenisKeluarRoute;
