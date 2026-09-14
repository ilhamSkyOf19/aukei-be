import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";
import { validationParams } from "../middlewares/validationParams.middleware";
import { GlobalValidation } from "../validations/global.validation";
import { TransactionDetailOldControllers } from "../controllers/transactionDetailOld.controller";

const transactionDetailOldRoute: Router = Router();

// create
transactionDetailOldRoute.post(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  TransactionDetailOldControllers.createOld,
);

// delete by transaction id old
transactionDetailOldRoute.delete(
  "/transaction/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  TransactionDetailOldControllers.deleteByTransactionId,
);

// export default
export default transactionDetailOldRoute;
