import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware";
import { validationParams } from "../middlewares/validationParams.middleware";
import { validationQuery } from "../middlewares/validationQuery.model";

import { StatistikPdfShadowControllers } from "../controllers/shadowStatistikPdf.controller";

import { GlobalValidation } from "../validations/global.validation";

const statistikPdfShadowRoute: Router = Router();

// Export seluruh statistik shadow
statistikPdfShadowRoute.get(
  "/all/shadow/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(GlobalValidation.QUERY_ONLY_RANGE_DATE),
  StatistikPdfShadowControllers.exportAllShadow,
);

// Export laporan top produk shadow
statistikPdfShadowRoute.get(
  "/top-produk/shadow/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(GlobalValidation.QUERY_ONLY_RANGE_DATE),
  StatistikPdfShadowControllers.exportLaporanTopProduk,
);

// Export laporan top pelanggan shadow
statistikPdfShadowRoute.get(
  "/top-pelanggan/shadow/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(GlobalValidation.QUERY_ONLY_RANGE_DATE),
  StatistikPdfShadowControllers.exportLaporanTopPelanggan,
);

export default statistikPdfShadowRoute;
