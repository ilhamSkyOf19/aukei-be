import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { validationParams } from "../middlewares/validationParams.middleware";
import { validation } from "../middlewares/validation.middleware";
import { PeriodeShadowControllers } from "../controllers/periodeShadow.controller";
import { PeriodeShadowValidation } from "../validations/periodeShadow.validation";
import {
  CreatePeriodeShadowRequestType,
  UpdatePeriodeShadowRequestType,
} from "../models/periodeShadow.model";
import { GlobalValidation } from "../validations/global.validation";

const periodeShadowRoute: Router = Router();

periodeShadowRoute.get("/", authMiddleware, PeriodeShadowControllers.findAll);

periodeShadowRoute.get(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  PeriodeShadowControllers.findById,
);

periodeShadowRoute.post(
  "/",
  authMiddleware,
  validation<CreatePeriodeShadowRequestType>(PeriodeShadowValidation.CREATE),
  PeriodeShadowControllers.create,
);

periodeShadowRoute.patch(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validation<UpdatePeriodeShadowRequestType>(PeriodeShadowValidation.UPDATE),
  PeriodeShadowControllers.update,
);

periodeShadowRoute.delete(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  PeriodeShadowControllers.delete,
);

export default periodeShadowRoute;
