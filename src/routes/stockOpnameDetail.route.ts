import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware";
import { validation } from "../middlewares/validation.middleware";
import { validationParams } from "../middlewares/validationParams.middleware";

import { STATUS_STOCK_OPNAME_TYPE } from "../types/constant.types";

import {
  RequestCreateStockOpnameDetailType,
  RequestUpdateStockOpnameDetailType,
} from "../models/stokOpnameDetail.model";

import { StockOpnameDetailValidation } from "../validations/stockOpnameDetail.validation";

import { StockOpnameDetailControllers } from "../controllers/stockOpnameDetail.controller";

const stockOpnameDetailRoute: Router = Router();

// Membuat detail stock opname
stockOpnameDetailRoute.post(
  "/",
  authMiddleware,
  validation<RequestCreateStockOpnameDetailType>(
    StockOpnameDetailValidation.CREATE,
  ),
  StockOpnameDetailControllers.create,
);

// Memperbarui detail stock opname
stockOpnameDetailRoute.patch(
  "/:id/status/:status",
  authMiddleware,
  validationParams<{
    id: number;
    status: Lowercase<Extract<STATUS_STOCK_OPNAME_TYPE, "DRAFT" | "REJECTED">>;
  }>(StockOpnameDetailValidation.PARAMS_ID_AND_STATUS),
  validation<RequestUpdateStockOpnameDetailType>(
    StockOpnameDetailValidation.UPDATE,
  ),
  StockOpnameDetailControllers.update,
);

// Menghapus detail stock opname
stockOpnameDetailRoute.delete(
  "/:id/status/:status",
  authMiddleware,
  validationParams<{
    id: number;
    status: Lowercase<STATUS_STOCK_OPNAME_TYPE>;
  }>(StockOpnameDetailValidation.PARAMS_ID_AND_STATUS),
  StockOpnameDetailControllers.deleteStockOpname,
);

export default stockOpnameDetailRoute;
