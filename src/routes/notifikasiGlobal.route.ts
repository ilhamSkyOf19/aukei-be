import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";
import { NotifikasiGlobalControllers } from "../controllers/notifikasiGlobal.controller";

const notifikasiGlobalRoute: Router = Router();

// find all
notifikasiGlobalRoute.get(
  "/",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  NotifikasiGlobalControllers.findAll,
);

// exp
export default notifikasiGlobalRoute;
