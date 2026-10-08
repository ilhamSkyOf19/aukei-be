import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { validationQuery } from "../middlewares/validationQuery.model";
import { GlobalValidation } from "../validations/global.validation";
import { validationParams } from "../middlewares/validationParams.middleware";
import { StatistikPdfShadowControllers } from "../controllers/shadowStatistikPdf.controller";

const statistikPdfShadowRoute: Router = Router();

// statistik all export
statistikPdfShadowRoute.get(
  "/all/shadow/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<{ startDate?: string; endDate?: string }>(
    GlobalValidation.QUERY_ONLY_RANGE_DATE,
  ),
  StatistikPdfShadowControllers.exportAllShadow,
);

// statistik booking export
// statistikPdfShadowRoute.get(
//   "/booking",
//   [authMiddleware],
//   validationQuery<{ startDate?: string; endDate?: string }>(
//     GlobalValidation.QUERY_ONLY_RANGE_DATE,
//   ),
//   StatistikPdfControllers.exportBooking,
// );

// top produk export
statistikPdfShadowRoute.get(
  "/top-produk/shadow/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<{ startDate?: string; endDate?: string }>(
    GlobalValidation.QUERY_ONLY_RANGE_DATE,
  ),
  StatistikPdfShadowControllers.exportLaporanTopProduk,
);

// top pelanggan export
statistikPdfShadowRoute.get(
  "/top-pelanggan/shadow/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<{ startDate?: string; endDate?: string }>(
    GlobalValidation.QUERY_ONLY_RANGE_DATE,
  ),
  StatistikPdfShadowControllers.exportLaporanTopPelanggan,
);

export default statistikPdfShadowRoute;
