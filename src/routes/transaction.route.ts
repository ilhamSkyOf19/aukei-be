import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import {
  ROLE_INTERNAL_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { validation } from "../middlewares/validation.middleware";
import {
  CreateTransactionForKeranjangType,
  CreateTransactionForRequestType,
  UpdateTransactionForRequestType,
} from "../models/transaction.model";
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

// create for keranjang
transactionRoute.post(
  "/for-keranjang",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validation<CreateTransactionForKeranjangType>(
    TransactionValidation.CREATE_FOR_KERANJANG,
  ),
  TransactionControllers.createForKeranjang,
);

// find all
transactionRoute.get(
  "/",
  [authMiddleware],
  validationQuery<
    PaginationType & {
      startDate?: string;
      endDate?: string;
      status?: TRANSACTION_STATUS_TYPE;
    }
  >(TransactionValidation.QUERY),
  TransactionControllers.findAll,
);

// find for keranjang by id pelanggan
transactionRoute.get(
  "/for-keranjang/:pelangganId",
  [authMiddleware],
  validationParams<{ pelangganId: number }>(
    GlobalValidation.PARAMS_PELANGGAN_ID,
  ),
  TransactionControllers.findForKeranjangByPelangganId,
);

// find by id
transactionRoute.get(
  "/:id",
  [authMiddleware],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  TransactionControllers.findById,
);

// find by pelanggan id
transactionRoute.get(
  "/pelanggan/:pelangganId",
  [authMiddleware],
  validationParams<{ pelangganId: number }>(
    GlobalValidation.PARAMS_PELANGGAN_ID,
  ),
  validationQuery<
    PaginationType & {
      startDate?: string;
      endDate?: string;
      status?: TRANSACTION_STATUS_TYPE;
    }
  >(TransactionValidation.QUERY),
  TransactionControllers.findAllByPelanggan,
);

// update completed
transactionRoute.put(
  "/:id/completed",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  TransactionControllers.completed,
);

// update
transactionRoute.patch(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validation<UpdateTransactionForRequestType>(TransactionValidation.UPDATE),
  TransactionControllers.update,
);

// exp
export default transactionRoute;
