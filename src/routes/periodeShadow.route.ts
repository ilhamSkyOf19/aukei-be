import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware";
import { validationParams } from "../middlewares/validationParams.middleware";
import { validation } from "../middlewares/validation.middleware";

import { PeriodeShadowControllers } from "../controllers/periodeShadow.controller";

import {
  RequestCreatePeriodeShadowType,
  RequestUpdatePeriodeShadowType,
} from "../models/periodeShadow.model";

import { PeriodeShadowValidation } from "../validations/periodeShadow.validation";
import { GlobalValidation } from "../validations/global.validation";

const periodeShadowRoute: Router = Router();

// Mendapatkan semua periode shadow
periodeShadowRoute.get("/", authMiddleware, PeriodeShadowControllers.findAll);

// Mendapatkan periode shadow berdasarkan ID
periodeShadowRoute.get(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  PeriodeShadowControllers.findById,
);

// Membuat periode shadow
periodeShadowRoute.post(
  "/",
  authMiddleware,
  validation<RequestCreatePeriodeShadowType>(PeriodeShadowValidation.CREATE),
  PeriodeShadowControllers.create,
);

// Memperbarui periode shadow
periodeShadowRoute.patch(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validation<RequestUpdatePeriodeShadowType>(PeriodeShadowValidation.UPDATE),
  PeriodeShadowControllers.update,
);

// Menghapus periode shadow
periodeShadowRoute.delete(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  PeriodeShadowControllers.delete,
);

export default periodeShadowRoute;
