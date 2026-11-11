import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import { validationParams } from "../middlewares/validationParams.middleware";
import { TransactionDetailOldControllers } from "../controllers/transactionDetailOld.controller";
import { GlobalValidation } from "../validations/global.validation";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";

const transactionDetailOldRoute: Router = Router();

// CREATE
transactionDetailOldRoute.post(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  TransactionDetailOldControllers.createOld,
);

// DELETE BY TRANSACTION ID OLD
transactionDetailOldRoute.delete(
  "/transaction/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  TransactionDetailOldControllers.deleteByTransactionId,
);

export default transactionDetailOldRoute;
