import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware";
import { validationParams } from "../middlewares/validationParams.middleware";
import { validationQuery } from "../middlewares/validationQuery.model";

import { PaginationType } from "../models/pagination.model";

import { GlobalValidation } from "../validations/global.validation";

import { RiwayatPengajuanReturnControllers } from "../controllers/riwayatPengajuanReturn.controller";

const riwayatPengajuanReturnRoute: Router = Router();

// Mendapatkan riwayat pengajuan berdasarkan return transaction
riwayatPengajuanReturnRoute.get(
  "/return-transaction/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<PaginationType>(GlobalValidation.QUERY),
  RiwayatPengajuanReturnControllers.findAll,
);

// Mendapatkan riwayat pengajuan untuk highlight
riwayatPengajuanReturnRoute.get(
  "/highlight",
  authMiddleware,
  RiwayatPengajuanReturnControllers.findAllForHighlight,
);

export default riwayatPengajuanReturnRoute;
