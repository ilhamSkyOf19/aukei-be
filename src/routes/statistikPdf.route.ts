import { Router } from "express";
import { StatistikPdfControllers } from "../controllers/statistikPdf.controller";
import { authMiddleware } from "../middlewares/auth.middleware";
import { validationQuery } from "../middlewares/validationQuery.model";
import { GlobalValidation } from "../validations/global.validation";

const statistikPdfRoute: Router = Router();

// statistik all export
statistikPdfRoute.get(
  "/all",
  [authMiddleware],
  validationQuery<{ startDate?: string; endDate?: string }>(
    GlobalValidation.QUERY_ONLY_RANGE_DATE,
  ),
  StatistikPdfControllers.exportAll,
);

// statistik booking export
statistikPdfRoute.get(
  "/booking",
  [authMiddleware],
  validationQuery<{ startDate?: string; endDate?: string }>(
    GlobalValidation.QUERY_ONLY_RANGE_DATE,
  ),
  StatistikPdfControllers.exportBooking,
);

// statistik booking export
statistikPdfRoute.get(
  "/laporan-stok",
  [authMiddleware],

  StatistikPdfControllers.exportLaporanStok,
);

// top produk export
statistikPdfRoute.get(
  "/top-produk",
  [authMiddleware],
  validationQuery<{ startDate?: string; endDate?: string }>(
    GlobalValidation.QUERY_ONLY_RANGE_DATE,
  ),
  StatistikPdfControllers.exportLaporanTopProduk,
);

// top pelanggan export
statistikPdfRoute.get(
  "/top-pelanggan",
  [authMiddleware],
  validationQuery<{ startDate?: string; endDate?: string }>(
    GlobalValidation.QUERY_ONLY_RANGE_DATE,
  ),
  StatistikPdfControllers.exportLaporanTopPelanggan,
);

export default statistikPdfRoute;
