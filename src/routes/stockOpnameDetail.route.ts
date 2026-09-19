import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";

import {
  JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE,
  ROLE_INTERNAL_TYPE,
  STATUS_STOCK_OPNAME_TYPE,
} from "../types/constant.types";

import { validation } from "../middlewares/validation.middleware";

import { StockOpnameDetailValidation } from "../validations/stockOpnameDetail.validation";

import { StockOpnameDetailControllers } from "../controllers/stockOpnameDetail.controller";

import { validationParams } from "../middlewares/validationParams.middleware";
import {
  CreateStockOpnameDetailArrayType,
  UpdateStockOpnameDetailType,
} from "../models/stokOpnameDetail.model";

const stockOpnameDetailRoute: Router = Router();

// ============================================================
// CREATE
// ============================================================

stockOpnameDetailRoute.post(
  "/",
  authMiddleware,
  validation<CreateStockOpnameDetailArrayType>(
    StockOpnameDetailValidation.CREATE,
  ),
  StockOpnameDetailControllers.create,
);

// ============================================================
// UPDATE
// ============================================================

stockOpnameDetailRoute.patch(
  "/:id/status/:status",
  authMiddleware,
  validationParams<{
    id: number;
    status: Lowercase<Extract<STATUS_STOCK_OPNAME_TYPE, "DRAFT" | "REJECTED">>;
  }>(StockOpnameDetailValidation.PARAMS_ID_AND_STATUS),
  validation<UpdateStockOpnameDetailType>(StockOpnameDetailValidation.UPDATE),
  StockOpnameDetailControllers.update,
);

// ============================================================
// DELETE
// ============================================================

stockOpnameDetailRoute.delete(
  "/:id/status/:status",
  authMiddleware,
  validationParams<{
    id: number;
    status: Lowercase<STATUS_STOCK_OPNAME_TYPE>;
  }>(StockOpnameDetailValidation.PARAMS_ID_AND_STATUS),
  StockOpnameDetailControllers.deleteStockOpname,
);

// ============================================================
// EXPORT
// ============================================================

export default stockOpnameDetailRoute;
