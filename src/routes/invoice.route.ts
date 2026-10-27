import { Router } from "express";
import { InvoiceControllers } from "../controllers/invoice.controller";
import { validationParams } from "../middlewares/validationParams.middleware";
import { GlobalValidation } from "../validations/global.validation";
import { authMiddleware } from "../middlewares/auth.middleware";
import { validationQuery } from "../middlewares/validationQuery.model";
import { DiskonType } from "../models/invoice.model";

const invoiceRoute: Router = Router();

invoiceRoute.get(
  "/print/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<{ diskonType?: DiskonType }>(
    GlobalValidation.QUERY_DISKON_TYPE,
  ),
  InvoiceControllers.print,
);

invoiceRoute.get(
  "/print-kirim-barang/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.printInvoiceKirimBarang,
);

// print kredit
invoiceRoute.get(
  "/print-kredit/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.printInvoiceKredit,
);

// print payment kredit
invoiceRoute.get(
  "/print-kredit-payment/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.printInvoiceKreditPayment,
);

// print invoice barang masuk
invoiceRoute.get(
  "/print-barang-masuk/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.printInvoiceBarangMasuk,
);

// print invoice barang keluar
invoiceRoute.get(
  "/print-barang-keluar/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.printInvoiceBarangKeluar,
);

// download pdf
invoiceRoute.get(
  "/:id/transaksi-pdf",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<{ diskonType?: DiskonType }>(
    GlobalValidation.QUERY_DISKON_TYPE,
  ),
  InvoiceControllers.downloadInvoicePdf,
);

invoiceRoute.get(
  "/kredit/:id/pdf",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.downloadInvoiceKreditPdf,
);

// barang masuk
invoiceRoute.get(
  "/barang-masuk/:id/pdf",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.downloadInvoiceBarangMasukPdf,
);

// barang keluar
invoiceRoute.get(
  "/barang-keluar/:id/pdf",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.downloadInvoiceBarangKeluarPdf,
);

invoiceRoute.get(
  "/kredit-payment/:id/pdf",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.downloadInvoiceKreditPaymentPdf,
);

export default invoiceRoute;
