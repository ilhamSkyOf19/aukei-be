import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import {
  ROLE_INTERNAL_TYPE,
  STATUS_INVENTORI_TYPE,
} from "../types/constant.types";
import { validation } from "../middlewares/validation.middleware";
import { validationQuery } from "../middlewares/validationQuery.model";
import { PaginationType } from "../models/pagination.model";
import { PengajuanBarangValidations } from "../validations/pengajuanBarang.validation";
import { PengajuanBarangControllers } from "../controllers/pengajuanBarang.controller";

const pengajuanBarangRoute: Router = Router();

// Verifikasi pengajuan barang
pengajuanBarangRoute.post(
  "/verifikasi",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validation<{
    barangMasukId?: number;
    barangKeluarId?: number;
    keterangan?: string;
    status: Exclude<STATUS_INVENTORI_TYPE, "DRAF" | "PENDING">;
  }>(PengajuanBarangValidations.VERIFIKASI),
  PengajuanBarangControllers.verifikasi,
);

// Cancel verifikasi pengajuan barang
pengajuanBarangRoute.post(
  "/cancel-verifikasi",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validation<{
    barangMasukId?: number;
    barangKeluarId?: number;
  }>(PengajuanBarangValidations.CANCEL),
  PengajuanBarangControllers.cancelVerifikasi,
);

// Membuat pengajuan barang
pengajuanBarangRoute.post(
  "/",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validation<{
    barangMasukId?: number;
    barangKeluarId?: number;
    keterangan?: string;
  }>(PengajuanBarangValidations.PENGAJUAN),
  PengajuanBarangControllers.pengajuan,
);

// Mendapatkan riwayat pengajuan barang
pengajuanBarangRoute.get(
  "/",
  authMiddleware,
  validationQuery<
    PaginationType & {
      barangMasukId?: number;
      barangKeluarId?: number;
    }
  >(PengajuanBarangValidations.QUERY_RIWAYAT),
  PengajuanBarangControllers.findAll,
);

export default pengajuanBarangRoute;
