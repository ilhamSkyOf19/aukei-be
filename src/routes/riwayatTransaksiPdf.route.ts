import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { validationParams } from "../middlewares/validationParams.middleware";
import { GlobalValidation } from "../validations/global.validation";
import { RiwayatTransaksiPdfControllers } from "../controllers/riwayatTransaksiPdf.controller";
import { validationQuery } from "../middlewares/validationQuery.model";
import { RiwayatTransaksiExcelControllers } from "../controllers/riwayatTransaksiExcel.controller";

const riwayatTransaksiExportRoute: Router = Router();

// pdf
riwayatTransaksiExportRoute.get(
  "/pdf-pelanggan/:id",
  [authMiddleware],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<{ startDate?: string; endDate?: string }>(
    GlobalValidation.QUERY_ONLY_RANGE_DATE,
  ),
  RiwayatTransaksiPdfControllers.downloadInvoiceBarangKeluarPdf,
);

// excel
riwayatTransaksiExportRoute.get(
  "/excel-pelanggan/:id",
  [authMiddleware],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<{ startDate?: string; endDate?: string }>(
    GlobalValidation.QUERY_ONLY_RANGE_DATE,
  ),
  RiwayatTransaksiExcelControllers.downloadInvoiceBarangKeluarExcel,
);

export default riwayatTransaksiExportRoute;
