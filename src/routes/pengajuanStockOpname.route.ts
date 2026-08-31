import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";

import {
  ROLE_INTERNAL_TYPE,
  STATUS_STOCK_OPNAME_TYPE,
} from "../types/constant.types";

import { validation } from "../middlewares/validation.middleware";
import { validationQuery } from "../middlewares/validationQuery.model";

import { PengajuanStockOpnameValidations } from "../validations/pengajuanStockOpname.validation";

import { PengajuanStockOpnameControllers } from "../controllers/pengajuanStockOpname.controller";

import { PaginationType } from "../models/pagination.model";
import { GlobalValidation } from "../validations/global.validation";

// ============================================================
// PENGAJUAN STOCK OPNAME ROUTE
// ============================================================

const pengajuanStockOpnameRoute: Router = Router();

// ============================================================
// VERIFIKASI
// ============================================================
//
// OWNER:
// - APPROVED
// - REJECTED
//
// ============================================================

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

// ============================================================
// CANCEL VERIFIKASI
// ============================================================
//
// OWNER membatalkan hasil verifikasi.
//
// Contoh:
// APPROVED -> PENDING
//
// ============================================================

pengajuanStockOpnameRoute.post(
  "/cancel-verifikasi",

  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],

  validation<{
    stockOpnameId: number;
  }>(PengajuanStockOpnameValidations.CANCEL),

  PengajuanStockOpnameControllers.cancelVerifikasi,
);

// ============================================================
// PENGAJUAN
// ============================================================
//
// KASIR mengajukan stock opname
// untuk diverifikasi owner.
//
// DRAFT / REJECTED -> PENDING
//
// ============================================================

pengajuanStockOpnameRoute.post(
  "/ajukan",

  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],

  validation<{
    stockOpnameId: number;

    keterangan?: string;
  }>(PengajuanStockOpnameValidations.PENGAJUAN),

  PengajuanStockOpnameControllers.ajukan,
);

// ============================================================
// GET RIWAYAT PENGAJUAN
// ============================================================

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

// ============================================================
// GET pengajuan
// ============================================================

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
