import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware";
import { validation } from "../middlewares/validation.middleware";
import { validationParams } from "../middlewares/validationParams.middleware";
import { validationQuery } from "../middlewares/validationQuery.model";

import { PaginationType } from "../models/pagination.model";
import {
  RequestCreateStockOpnameType,
  RequestUpdateStockOpnameType,
} from "../models/stockOpname.model";

import { StockOpnameValidation } from "../validations/stockOpname.validation";
import { GlobalValidation } from "../validations/global.validation";

import { StockOpnameControllers } from "../controllers/stockOpname.controller";

const stockOpnameRoute: Router = Router();

// Membuat stock opname
stockOpnameRoute.post(
  "/",
  authMiddleware,
  validation<RequestCreateStockOpnameType>(StockOpnameValidation.CREATE),
  StockOpnameControllers.create,
);

// Memperbarui stock opname
stockOpnameRoute.patch(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validation<RequestUpdateStockOpnameType>(StockOpnameValidation.UPDATE),
  StockOpnameControllers.update,
);

// Mendapatkan stock opname beserta author
stockOpnameRoute.get(
  "/author",
  authMiddleware,
  validationQuery<
    PaginationType & {
      startDate?: string;
      endDate?: string;
    }
  >(GlobalValidation.QUERY_WITH_RANGE_DATE),
  StockOpnameControllers.findAllWithAuthor,
);

// Mendapatkan stock opname berdasarkan author
stockOpnameRoute.get(
  "/by-author",
  authMiddleware,
  validationQuery<
    PaginationType & {
      startDate?: string;
      endDate?: string;
    }
  >(GlobalValidation.QUERY_WITH_RANGE_DATE),
  StockOpnameControllers.findAllByAuthor,
);

// Mendapatkan detail stock opname berdasarkan ID
stockOpnameRoute.get(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  StockOpnameControllers.findDetail,
);

stockOpnameRoute.get(
  "/:id/daftar-produk",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<Pick<PaginationType, "limit" | "page" | "sort">>(
    GlobalValidation.QUERY_NON_SEARCH,
  ),
  StockOpnameControllers.findDetailDaftarProdukStockOpname,
);

// Mendapatkan semua stock opname
stockOpnameRoute.get(
  "/",
  authMiddleware,
  validationQuery<
    PaginationType & {
      startDate?: string;
      endDate?: string;
    }
  >(GlobalValidation.QUERY_WITH_RANGE_DATE),
  StockOpnameControllers.findAll,
);

// Menghapus stock opname
stockOpnameRoute.delete(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  StockOpnameControllers.delete,
);

// Posting stock opname
stockOpnameRoute.put(
  "/:id/posted",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  StockOpnameControllers.posted,
);

// Membatalkan posting stock opname
stockOpnameRoute.put(
  "/:id/cancel-posted",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  StockOpnameControllers.cancelPosted,
);

export default stockOpnameRoute;
