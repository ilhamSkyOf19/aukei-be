import { Router } from "express";
import { InvoiceControllers } from "../controllers/invoice.controller";
import { authMiddleware } from "../middlewares/auth.middleware";
import { validationParams } from "../middlewares/validationParams.middleware";
import { validationQuery } from "../middlewares/validationQuery.model";
import { DiskonType } from "../models/invoice.model";
import { GlobalValidation } from "../validations/global.validation";

const invoiceRoute: Router = Router();

// PRINT TRANSACTION
invoiceRoute.get(
  "/print/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<{ diskonType?: DiskonType }>(
    GlobalValidation.QUERY_DISKON_TYPE,
  ),
  InvoiceControllers.print,
);

// PRINT DELIVERY INVOICE
invoiceRoute.get(
  "/print-kirim-barang/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.printInvoiceKirimBarang,
);

// PRINT CREDIT INVOICE
invoiceRoute.get(
  "/print-kredit/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.printInvoiceKredit,
);

// PRINT CREDIT PAYMENT
invoiceRoute.get(
  "/print-kredit-payment/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.printInvoiceKreditPayment,
);

// PRINT GOODS RECEIPT INVOICE
invoiceRoute.get(
  "/print-barang-masuk/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.printInvoiceBarangMasuk,
);

// PRINT GOODS ISSUE INVOICE
invoiceRoute.get(
  "/print-barang-keluar/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.printInvoiceBarangKeluar,
);

// DOWNLOAD TRANSACTION PDF
invoiceRoute.get(
  "/:id/transaksi-pdf",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<{ diskonType?: DiskonType }>(
    GlobalValidation.QUERY_DISKON_TYPE,
  ),
  InvoiceControllers.downloadInvoicePdf,
);

// DOWNLOAD CREDIT PDF
invoiceRoute.get(
  "/kredit/:id/pdf",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.downloadInvoiceKreditPdf,
);

// DOWNLOAD GOODS RECEIPT PDF
invoiceRoute.get(
  "/barang-masuk/:id/pdf",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.downloadInvoiceBarangMasukPdf,
);

// DOWNLOAD GOODS ISSUE PDF
invoiceRoute.get(
  "/barang-keluar/:id/pdf",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.downloadInvoiceBarangKeluarPdf,
);

// DOWNLOAD CREDIT PAYMENT PDF
invoiceRoute.get(
  "/kredit-payment/:id/pdf",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.downloadInvoiceKreditPaymentPdf,
);

export default invoiceRoute;
