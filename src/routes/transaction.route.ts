import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";
import { validation } from "../middlewares/validation.middleware";
import {
  CreateTransactionForRequestType,
  UpdateTransactionForRequestType,
} from "../models/transaction.model";
import { TransactionValidation } from "../validations/transaction.validation";
import { TransactionControllers } from "../controllers/transaction.controller";
import { validationParams } from "../middlewares/validationParams.middleware";
import { GlobalValidation } from "../validations/global.validation";

const transactionRoute: Router = Router();

// create
transactionRoute.post(
  "/",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validation<CreateTransactionForRequestType>(TransactionValidation.CREATE),
  TransactionControllers.create,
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
