import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { validationQuery } from "../middlewares/validationQuery.model";
import { PaginationType } from "../models/pagination.model";
import { TEMPO_STATUS_TYPE } from "../types/constant.types";
import { TempoValidations } from "../validations/tempo.validation";
import { TempoControllers } from "../controllers/tempo.controller";

const tempoRoute: Router = Router();

// statistik
tempoRoute.get("/statistik", authMiddleware, TempoControllers.statistik);

// find all
tempoRoute.get(
  "/",
  authMiddleware,
  validationQuery<PaginationType & { status?: Lowercase<TEMPO_STATUS_TYPE> }>(
    TempoValidations.QUERY,
  ),
  TempoControllers.findAll,
);

export default tempoRoute;
