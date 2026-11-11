import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware";
import { validationQuery } from "../middlewares/validationQuery.model";

import { StatistikPdfControllers } from "../controllers/statistikPdf.controller";

import { GlobalValidation } from "../validations/global.validation";

const statistikPdfRoute: Router = Router();

// Export seluruh statistik
statistikPdfRoute.get(
  "/all",
  authMiddleware,
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(GlobalValidation.QUERY_ONLY_RANGE_DATE),
  StatistikPdfControllers.exportAll,
);

// Export statistik booking
statistikPdfRoute.get(
  "/booking",
  authMiddleware,
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(GlobalValidation.QUERY_ONLY_RANGE_DATE),
  StatistikPdfControllers.exportBooking,
);

// Export laporan stok
statistikPdfRoute.get(
  "/laporan-stok",
  authMiddleware,
  StatistikPdfControllers.exportLaporanStok,
);

// Export laporan top produk
statistikPdfRoute.get(
  "/top-produk",
  authMiddleware,
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(GlobalValidation.QUERY_ONLY_RANGE_DATE),
  StatistikPdfControllers.exportLaporanTopProduk,
);

// Export laporan top pelanggan
statistikPdfRoute.get(
  "/top-pelanggan",
  authMiddleware,
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(GlobalValidation.QUERY_ONLY_RANGE_DATE),
  StatistikPdfControllers.exportLaporanTopPelanggan,
);

export default statistikPdfRoute;
