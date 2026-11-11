import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import { validation } from "../middlewares/validation.middleware";
import { validationParams } from "../middlewares/validationParams.middleware";
import { validationQuery } from "../middlewares/validationQuery.model";

import {
  PAYMENT_METHOD_TYPE,
  ROLE_INTERNAL_TYPE,
  TEMPO_STATUS_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";

import { PaginationType } from "../models/pagination.model";
import { RequestCreateShadowCutTransactionType } from "../models/shadowTransaction.model";

import { ShadowTransactionValidation } from "../validations/shadowTransaction.validation";
import { TransactionValidation } from "../validations/transaction.validation";
import { GlobalValidation } from "../validations/global.validation";

import { ShadowTransactionControllers } from "../controllers/shadowTransaction.controller";

const shadowTransactionRoute: Router = Router();

// Membuat shadow transaction berdasarkan periode
shadowTransactionRoute.post(
  "/cut-all",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validation<RequestCreateShadowCutTransactionType>(
    ShadowTransactionValidation.CUT_ALL,
  ),
  ShadowTransactionControllers.cutAll,
);

// Mendapatkan riwayat transaksi shadow
shadowTransactionRoute.get(
  "/riwayat-transaction/shadow/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<
    PaginationType & {
      startDate?: string;
      endDate?: string;
      statusTempo?: Lowercase<TEMPO_STATUS_TYPE>;
      statusTransaction?: Lowercase<Exclude<TRANSACTION_STATUS_TYPE, "CART">>;
      metodePembayaran?: Lowercase<PAYMENT_METHOD_TYPE>;
    }
  >(TransactionValidation.QUERY),
  ShadowTransactionControllers.findRiwayatTransaksi,
);

// Mendapatkan transaksi completed berdasarkan pelanggan
shadowTransactionRoute.get(
  "/transaction-completed/pelanggan/:pelangganId/shadow/:shadowId",
  authMiddleware,
  validationParams<{ pelangganId: number; shadowId: number }>(
    GlobalValidation.PARAMS_PELANGGAN_ID_AND_SHADOW_ID,
  ),
  validationQuery<
    PaginationType & {
      status?: Lowercase<TRANSACTION_STATUS_TYPE>;
      metodePembayaran?: Lowercase<PAYMENT_METHOD_TYPE>;
    }
  >(TransactionValidation.QUERY_COMPLETED),
  ShadowTransactionControllers.findAllByPelanggan,
);

// Mendapatkan pelanggan beserta riwayat transaksi shadow
shadowTransactionRoute.get(
  "/pelanggan-with-riwayat/shadow/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<PaginationType>(GlobalValidation.QUERY),
  ShadowTransactionControllers.findAllWithRiwayat,
);

export default shadowTransactionRoute;
