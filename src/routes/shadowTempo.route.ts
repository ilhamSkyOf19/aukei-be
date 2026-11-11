import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware";
import { validationParams } from "../middlewares/validationParams.middleware";
import { validationQuery } from "../middlewares/validationQuery.model";

import { PaginationType } from "../models/pagination.model";

import { TEMPO_STATUS_TYPE } from "../types/constant.types";

import { TempoValidations } from "../validations/tempo.validation";
import { GlobalValidation } from "../validations/global.validation";

import { ShadowTempoControllers } from "../controllers/shadowTempo.controller";

const shadowTempoRoute: Router = Router();

// Mendapatkan daftar tempo berdasarkan shadow
shadowTempoRoute.get(
  "/shadow/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<
    PaginationType & {
      status?: Lowercase<TEMPO_STATUS_TYPE>;
    }
  >(TempoValidations.QUERY),
  ShadowTempoControllers.findAll,
);

export default shadowTempoRoute;
