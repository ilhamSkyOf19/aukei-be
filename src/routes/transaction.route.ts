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

// statistik
transactionRoute.get(
  "/booking/statistik/pelanggan/:pelangganId",
  authMiddleware,
  validationParams<{ pelangganId: number }>(
    GlobalValidation.PARAMS_PELANGGAN_ID,
  ),
  TransactionControllers.statistikBookingByPelanggan,
);

// statistik
transactionRoute.get(
  "/booking/statistik",
  authMiddleware,
  TransactionControllers.statistikBookingAll,
);

// statistik
transactionRoute.get(
  "/booking/kebutuhan-barang",
  [authMiddleware],
  validationQuery<{ transactionId?: number }>(
    TransactionValidation.QUERY_TRANSACTION_ID,
  ),
  TransactionControllers.kebutuhanBarang,
);

// find all riwayat booking
transactionRoute.get(
  "/booking",
  [authMiddleware],
  validationQuery<PaginationType>(GlobalValidation.QUERY),
  TransactionControllers.findRiwayatTransaksiBooking,
);

// find all  booking by pelanggan
transactionRoute.get(
  "/booking/pelanggan/:pelangganId",
  [authMiddleware],
  validationParams<{ pelangganId: number }>(
    GlobalValidation.PARAMS_PELANGGAN_ID,
  ),
  validationQuery<
    PaginationType & {
      startDate?: string;
      endDate?: string;
      statusTempo?: Lowercase<TEMPO_STATUS_TYPE>;
      metodePembayaran?: Lowercase<PAYMENT_METHOD_TYPE>;
    }
  >(TransactionValidation.QUERY),
  TransactionControllers.findTransacionBookingByPelanggan,
);

// find by pelanggan id
transactionRoute.get(
  "/completed/pelanggan/:pelangganId",
  [authMiddleware],
  validationParams<{ pelangganId: number }>(
    GlobalValidation.PARAMS_PELANGGAN_ID,
  ),
  validationQuery<
    PaginationType & {
      startDate?: string;
      endDate?: string;
      status?: Lowercase<TRANSACTION_STATUS_TYPE>;
      metodePembayaran?: Lowercase<Exclude<PAYMENT_METHOD_TYPE, "TEMPO">>;
    }
  >(TransactionValidation.QUERY_COMPLETED),
  TransactionControllers.findAllCompletedNotTempoByPelanggan,
);

//  find for retur barang
transactionRoute.get(
  "/:id/for-retur-barang",
  [authMiddleware],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  TransactionControllers.findDetailForReturBarang,
);

transactionRoute.get(
  "/",
  [authMiddleware],
  validationQuery<
    PaginationType & {
      startDate?: string;
      endDate?: string;
      statusTempo?: Lowercase<TEMPO_STATUS_TYPE>;
      statusTransaction?: Lowercase<Exclude<TRANSACTION_STATUS_TYPE, "CART">>;
      metodePembayaran?: Lowercase<PAYMENT_METHOD_TYPE>;
    }
  >(TransactionValidation.QUERY),
  TransactionControllers.findRiwayatTransaksi,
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
