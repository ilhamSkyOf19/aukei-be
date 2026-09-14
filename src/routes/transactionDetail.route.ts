import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";
import { validationParams } from "../middlewares/validationParams.middleware";
import { GlobalValidation } from "../validations/global.validation";
import { TransactionDetailControllers } from "../controllers/transactionDetail.controller";
import { validation } from "../middlewares/validation.middleware";
import { UpdateHargaAndDiskonForRequestType } from "../models/transactionDetail.model";
import { TransactionDetailValidations } from "../validations/transactionDetail.validation";

const transactionDetailRoute: Router = Router();

transactionDetailRoute.patch(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validation<UpdateHargaAndDiskonForRequestType>(
    TransactionDetailValidations.UPDATE,
  ),
  TransactionDetailControllers.updateHargaAndDiskon,
);

// update
transactionDetailRoute.patch(
  "/old/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  TransactionDetailControllers.updateOld,
);

export default transactionDetailRoute;
