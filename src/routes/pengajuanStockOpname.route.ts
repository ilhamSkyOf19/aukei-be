import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import { validation } from "../middlewares/validation.middleware";
import { validationQuery } from "../middlewares/validationQuery.model";

import {
  ROLE_INTERNAL_TYPE,
  STATUS_STOCK_OPNAME_TYPE,
} from "../types/constant.types";

import { PaginationType } from "../models/pagination.model";

import { PengajuanStockOpnameValidations } from "../validations/pengajuanStockOpname.validation";
import { GlobalValidation } from "../validations/global.validation";

import { PengajuanStockOpnameControllers } from "../controllers/pengajuanStockOpname.controller";

const pengajuanStockOpnameRoute: Router = Router();

// Verifikasi pengajuan stock opname
pengajuanStockOpnameRoute.post(
  "/verifikasi",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validation<{
    stockOpnameId: number;
    status: Extract<STATUS_STOCK_OPNAME_TYPE, "APPROVED" | "REJECTED">;
    keterangan?: string;
  }>(PengajuanStockOpnameValidations.VERIFIKASI),
  PengajuanStockOpnameControllers.verifikasi,
);

// Membatalkan verifikasi pengajuan stock opname
pengajuanStockOpnameRoute.post(
  "/cancel-verifikasi",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validation<{
    stockOpnameId: number;
  }>(PengajuanStockOpnameValidations.CANCEL),
  PengajuanStockOpnameControllers.cancelVerifikasi,
);

// Mengajukan stock opname
pengajuanStockOpnameRoute.post(
  "/ajukan",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validation<{
    stockOpnameId: number;
    keterangan?: string;
  }>(PengajuanStockOpnameValidations.PENGAJUAN),
  PengajuanStockOpnameControllers.ajukan,
);

// Mendapatkan riwayat pengajuan stock opname
pengajuanStockOpnameRoute.get(
  "/riwayat",
  authMiddleware,
  validationQuery<
    PaginationType & {
      stockOpnameId: number;
    }
  >(PengajuanStockOpnameValidations.QUERY_RIWAYAT),
  PengajuanStockOpnameControllers.findAllRiwayat,
);

// Mendapatkan daftar pengajuan stock opname
pengajuanStockOpnameRoute.get(
  "/",
  authMiddleware,
  validationQuery<
    PaginationType & {
      startDate?: string;
      endDate?: string;
    }
  >(GlobalValidation.QUERY_WITH_RANGE_DATE),
  PengajuanStockOpnameControllers.findPengajuan,
);

export default pengajuanStockOpnameRoute;
