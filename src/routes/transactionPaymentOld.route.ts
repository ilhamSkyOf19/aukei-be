import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { TransactionPaymentOldControllers } from "../controllers/transactionPaymentOld.controller";
import { validationParams } from "../middlewares/validationParams.middleware";
import { GlobalValidation } from "../validations/global.validation";
import { aclMiddleware } from "../middlewares/acl.middleware";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";

const transactionPaymentOldRoute: Router = Router();

// find transaksi draft
transactionPaymentOldRoute.post(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  TransactionPaymentOldControllers.upsert,
);

export default transactionPaymentOldRoute;
