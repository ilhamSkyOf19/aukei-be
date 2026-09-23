import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware";

import { aclMiddleware } from "../middlewares/acl.middleware";

import { ROLE_INTERNAL_TYPE } from "../types/constant.types";

import { validation } from "../middlewares/validation.middleware";

import { CreateShadowTransactionType } from "../models/shadowTransaction.model";

import { ShadowTransactionValidation } from "../validations/shadowTransaction.validation";

import { ShadowTransactionControllers } from "../controllers/shadowTransaction.controller";

const shadowTransactionRoute: Router = Router();

// =========================================================
// CREATE SHADOW TRANSACTIONS BY PERIOD
// =========================================================

shadowTransactionRoute.post(
  "/",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],

  validation<CreateShadowTransactionType>(ShadowTransactionValidation.CREATE),

  ShadowTransactionControllers.create,
);

export default shadowTransactionRoute;
