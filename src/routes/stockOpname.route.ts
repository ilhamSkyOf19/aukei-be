import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";

import { ROLE_INTERNAL_TYPE } from "../types/constant.types";

import { validation } from "../middlewares/validation.middleware";

import {
  CreateStockOpnameForRequestType,
  UpdateStockOpnameForRequestType,
} from "../models/stockOpname.model";

import { StockOpnameValidation } from "../validations/stockOpname.validation";

import { StockOpnameControllers } from "../controllers/stockOpname.controller";

import { validationParams } from "../middlewares/validationParams.middleware";

import { validationQuery } from "../middlewares/validationQuery.model";

import { PaginationType } from "../models/pagination.model";

import { GlobalValidation } from "../validations/global.validation";

const stockOpnameRoute: Router = Router();

// ==================================================
// CREATE
// ==================================================

stockOpnameRoute.post(
  "/",
  authMiddleware,
  validation<CreateStockOpnameForRequestType>(StockOpnameValidation.CREATE),
  StockOpnameControllers.create,
);

// ==================================================
// UPDATE
// ==================================================

stockOpnameRoute.patch(
  "/:id",
  authMiddleware,
  validation<UpdateStockOpnameForRequestType>(StockOpnameValidation.UPDATE),
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  StockOpnameControllers.update,
);

// ==================================================
// FIND ALL WITH AUTHOR
// ==================================================

stockOpnameRoute.get(
  "/author",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationQuery<PaginationType>(GlobalValidation.QUERY_WITH_RANGE_DATE),
  StockOpnameControllers.findAllWithAuthor,
);

// ==================================================
// FIND ALL BY AUTHOR
// ==================================================

stockOpnameRoute.get(
  "/by-author",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationQuery<PaginationType>(GlobalValidation.QUERY_WITH_RANGE_DATE),
  StockOpnameControllers.findAllByAuthor,
);

// ==================================================
// FIND DETAIL
// ==================================================

stockOpnameRoute.get(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  StockOpnameControllers.findDetail,
);

// ==================================================
// FIND ALL
// ==================================================

stockOpnameRoute.get(
  "/",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationQuery<PaginationType>(GlobalValidation.QUERY_WITH_RANGE_DATE),
  StockOpnameControllers.findAll,
);

// delete
stockOpnameRoute.delete(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  StockOpnameControllers.delete,
);

// ============================================================
// POSTED
// ============================================================

stockOpnameRoute.put(
  "/:id/posted",

  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],

  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),

  StockOpnameControllers.posted,
);

// ============================================================
// CANCEL POSTED
// ============================================================

stockOpnameRoute.put(
  "/:id/cancel-posted",

  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],

  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),

  StockOpnameControllers.cancelPosted,
);

// ==================================================
// EXPORT
// ==================================================

export default stockOpnameRoute;
