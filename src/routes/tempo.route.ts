import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { validationQuery } from "../middlewares/validationQuery.model";
import { PaginationType } from "../models/pagination.model";
import { TEMPO_STATUS_TYPE } from "../types/constant.types";
import { TempoValidations } from "../validations/tempo.validation";
import { TempoControllers } from "../controllers/tempo.controller";
import { GlobalValidation } from "../validations/global.validation";
import { validationParams } from "../middlewares/validationParams.middleware";
import { validation } from "../middlewares/validation.middleware";
import { CreateTempoForRequestType } from "../models/tempo.model";

const tempoRoute: Router = Router();

// create
tempoRoute.post(
  "/",
  authMiddleware,
  validation<CreateTempoForRequestType>(TempoValidations.CREATE_TEMPO),
  TempoControllers.createTempo,
);

// statistik
tempoRoute.get(
  "/statistik/pelanggan/:pelangganId",
  authMiddleware,
  validationParams<{ pelangganId: number }>(
    GlobalValidation.PARAMS_PELANGGAN_ID,
  ),
  TempoControllers.statistikDetailPelanggan,
);

// statistik
tempoRoute.get("/statistik", authMiddleware, TempoControllers.statistik);

// find all by pelanggan
// tempoRoute.get(
//   "/pelanggan/:pelangganId",
//   authMiddleware,

//   validationParams<{ pelangganId: number }>(
//     GlobalValidation.PARAMS_PELANGGAN_ID,
//   ),
//   validationQuery<
//     PaginationType & {
//       status?: Lowercase<Exclude<TEMPO_STATUS_TYPE, "PARTIAL" | "OVERDUE">>;
//     }
//   >(TempoValidations.QUERY_SHORT),
//   TempoControllers.findAllByPelanggan,
// );

// history payment installment
tempoRoute.get(
  "/:id/history-payment",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<Omit<PaginationType, "search"> & { cicilanKe?: number }>(
    TempoValidations.QUERY_HISTORY_PAYMENT,
  ),
  TempoControllers.findHistoryPaymentInstallmentByTempoId,
);

// find all
tempoRoute.get(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  TempoControllers.findWithInstallmentsByTempoId,
);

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
