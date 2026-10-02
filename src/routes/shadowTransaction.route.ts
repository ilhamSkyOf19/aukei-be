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

import { CreateShadowCutTransactionType } from "../models/shadowTransaction.model";

import { ShadowTransactionValidation } from "../validations/shadowTransaction.validation";

import { TransactionValidation } from "../validations/transaction.validation";
import { ShadowTransactionControllers } from "../controllers/shadowTransaction.controller";
import { validationParams } from "../middlewares/validationParams.middleware";
import { GlobalValidation } from "../validations/global.validation";
import { validationQuery } from "../middlewares/validationQuery.model";
import { PaginationType } from "../models/pagination.model";

const shadowTransactionRoute: Router = Router();

// =========================================================
// CREATE SHADOW TRANSACTIONS BY PERIOD
// =========================================================

shadowTransactionRoute.post(
  "/cut-all",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],

  validation<CreateShadowCutTransactionType>(
    ShadowTransactionValidation.CUT_ALL,
  ),

  ShadowTransactionControllers.cutAll,
);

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

shadowTransactionRoute.get(
  "/transaction-completed/pelanggan/:pelangganId/shadow/:shadowId",
  authMiddleware,
  validationParams<{ pelangganId: number; shadowId: number }>(
    GlobalValidation.PARAMS_PELANGGAN_ID_AND_SHADOW_ID,
  ),
  validationQuery<
    PaginationType & {
      startDate?: string;
      endDate?: string;
      status?: Lowercase<TRANSACTION_STATUS_TYPE>;
      metodePembayaran?: Lowercase<PAYMENT_METHOD_TYPE>;
    }
  >(TransactionValidation.QUERY_COMPLETED),
  ShadowTransactionControllers.findAllByPelanggan,
);

shadowTransactionRoute.get(
  "/pelanggan-with-riwayat/shadow/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<PaginationType>(GlobalValidation.QUERY),
  ShadowTransactionControllers.findAllWithRiwayat,
);

export default shadowTransactionRoute;
