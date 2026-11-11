import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware";
import { validation } from "../middlewares/validation.middleware";
import { validationParams } from "../middlewares/validationParams.middleware";
import { validationQuery } from "../middlewares/validationQuery.model";

import { PaginationType } from "../models/pagination.model";
import { RequestCreateTempoType } from "../models/tempo.model";

import { TEMPO_STATUS_TYPE } from "../types/constant.types";

import { TempoValidations } from "../validations/tempo.validation";
import { GlobalValidation } from "../validations/global.validation";

import { TempoControllers } from "../controllers/tempo.controller";

const tempoRoute: Router = Router();

// Membuat tempo
tempoRoute.post(
  "/",
  authMiddleware,
  validation<RequestCreateTempoType>(TempoValidations.CREATE_TEMPO),
  TempoControllers.createTempo,
);

// Statistik tempo berdasarkan pelanggan
tempoRoute.get(
  "/statistik/pelanggan/:pelangganId",
  authMiddleware,
  validationParams<{ pelangganId: number }>(
    GlobalValidation.PARAMS_PELANGGAN_ID,
  ),
  TempoControllers.statistikDetailPelanggan,
);

// Statistik tempo
tempoRoute.get("/statistik", authMiddleware, TempoControllers.statistik);

// Riwayat pembayaran cicilan berdasarkan tempo
tempoRoute.get(
  "/:id/history-payment",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<
    Omit<PaginationType, "search"> & {
      cicilanKe?: number;
    }
  >(TempoValidations.QUERY_HISTORY_PAYMENT),
  TempoControllers.findHistoryPaymentInstallmentByTempoId,
);

// Mendapatkan tempo beserta cicilan berdasarkan ID
tempoRoute.get(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  TempoControllers.findWithInstallmentsByTempoId,
);

// Mendapatkan semua tempo
tempoRoute.get(
  "/",
  authMiddleware,
  validationQuery<
    PaginationType & {
      status?: Lowercase<TEMPO_STATUS_TYPE>;
    }
  >(TempoValidations.QUERY),
  TempoControllers.findAll,
);

export default tempoRoute;
