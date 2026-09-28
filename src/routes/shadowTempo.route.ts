import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { validationQuery } from "../middlewares/validationQuery.model";
import { PaginationType } from "../models/pagination.model";
import { TEMPO_STATUS_TYPE } from "../types/constant.types";
import { TempoValidations } from "../validations/tempo.validation";
import { ShadowTempoControllers } from "../controllers/shadowTempo.controller";
import { validationParams } from "../middlewares/validationParams.middleware";
import { GlobalValidation } from "../validations/global.validation";

const shadowTempoRoute: Router = Router();

shadowTempoRoute.get(
  "/shadow/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<PaginationType & { status?: Lowercase<TEMPO_STATUS_TYPE> }>(
    TempoValidations.QUERY,
  ),
  ShadowTempoControllers.findAll,
);

shadowTempoRoute.get(
  "/tempo/:id/shadow/:shadowId",
  authMiddleware,
  validationParams<{ id: number; shadowId: number }>(
    GlobalValidation.PARAMS_ID_AND_SHADOW_ID,
  ),
  ShadowTempoControllers.findWithInstallmentsByShadowTempoId,
);

export default shadowTempoRoute;
