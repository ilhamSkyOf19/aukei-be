import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import { validationParams } from "../middlewares/validationParams.middleware";
import { GlobalValidation } from "../validations/global.validation";
import { TransactionPaymentOldControllers } from "../controllers/transactionPaymentOld.controller";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";

const transactionPaymentOldRoute: Router = Router();

// UPSERT TRANSACTION PAYMENT OLD
transactionPaymentOldRoute.post(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  TransactionPaymentOldControllers.upsert,
);

export default transactionPaymentOldRoute;
