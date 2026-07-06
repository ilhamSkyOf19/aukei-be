import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import {
  PAYMENT_METHOD_TYPE,
  ROLE_INTERNAL_TYPE,
  TEMPO_STATUS_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { validation } from "../middlewares/validation.middleware";
import { CreateTransactionForRequestType } from "../models/transaction.model";
import { TransactionValidation } from "../validations/transaction.validation";
import { TransactionControllers } from "../controllers/transaction.controller";
import { validationParams } from "../middlewares/validationParams.middleware";
import { GlobalValidation } from "../validations/global.validation";
import { validationQuery } from "../middlewares/validationQuery.model";
import { PaginationType } from "../models/pagination.model";

const transactionRoute: Router = Router();

// create
transactionRoute.post(
  "/",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validation<CreateTransactionForRequestType>(TransactionValidation.CREATE),
  TransactionControllers.create,
);

// find all
transactionRoute.get(
  "/",
  [authMiddleware],
  validationQuery<
    PaginationType & {
      startDate?: string;
      endDate?: string;
      statusTempo?: Lowercase<TEMPO_STATUS_TYPE>;
      metodePembayaran?: Lowercase<PAYMENT_METHOD_TYPE>;
    }
  >(TransactionValidation.QUERY),
  TransactionControllers.findRiwayatTransaksi,
);

// find by pelanggan id
// transactionRoute.get(
//   "/pelanggan/:pelangganId",
//   [authMiddleware],
//   validationParams<{ pelangganId: number }>(
//     GlobalValidation.PARAMS_PELANGGAN_ID,
//   ),
//   validationQuery<
//     PaginationType & {
//       startDate?: string;
//       endDate?: string;
//       status?: TRANSACTION_STATUS_TYPE;
//     }
//   >(TransactionValidation.QUERY),
//   TransactionControllers.findAllByPelanggan,
// );

// ringkasan transaction
transactionRoute.get(
  "/ringkasan",
  [authMiddleware],
  validationQuery<{
    startDate?: string;
    endDate?: string;
    metodePembayaran?: string;
  }>(TransactionValidation.QUERY_RINGKASAN),
  TransactionControllers.ringkasanTransaction,
);

// statistik with persentase
transactionRoute.get(
  "/statistik",
  [authMiddleware],
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),
  TransactionControllers.findStatistikWithPersentaseType,
);

// chart omzet
transactionRoute.get(
  "/chart-omzet",
  [authMiddleware],
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),
  TransactionControllers.chartOmzet,
);

// find by id
transactionRoute.get(
  "/:id",
  [authMiddleware],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  TransactionControllers.findById,
);

// exp
export default transactionRoute;
