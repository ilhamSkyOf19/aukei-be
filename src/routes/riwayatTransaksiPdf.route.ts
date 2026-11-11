import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware";
import { validationParams } from "../middlewares/validationParams.middleware";
import { validationQuery } from "../middlewares/validationQuery.model";

import { GlobalValidation } from "../validations/global.validation";

import { RiwayatTransaksiPdfControllers } from "../controllers/riwayatTransaksiPdf.controller";
import { RiwayatTransaksiExcelControllers } from "../controllers/riwayatTransaksiExcel.controller";

const riwayatTransaksiExportRoute: Router = Router();

// Export riwayat transaksi pelanggan dalam format PDF
riwayatTransaksiExportRoute.get(
  "/pdf-pelanggan/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(GlobalValidation.QUERY_ONLY_RANGE_DATE),
  RiwayatTransaksiPdfControllers.downloadInvoiceBarangKeluarPdf,
);

// Export riwayat transaksi pelanggan dalam format Excel
riwayatTransaksiExportRoute.get(
  "/excel-pelanggan/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(GlobalValidation.QUERY_ONLY_RANGE_DATE),
  RiwayatTransaksiExcelControllers.downloadInvoiceBarangKeluarExcel,
);

export default riwayatTransaksiExportRoute;
