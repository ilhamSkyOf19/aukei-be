import { Router, Request, Response } from "express";
import { paginate } from "../helpers/paginate";
import { InvoiceControllers } from "../controllers/invoice.controller";
import { validationParams } from "../middlewares/validationParams.middleware";
import { GlobalValidation } from "../validations/global.validation";
import { validation } from "../middlewares/validation.middleware";
import { InvoiceValidations } from "../validations/invoice.validation";
import { validationQuery } from "../middlewares/validationQuery.model";
import { authMiddleware } from "../middlewares/auth.middleware";

const invoiceRoute: Router = Router();

invoiceRoute.get(
  "/print/:id",
  [authMiddleware],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.print,
);

// print kredit
invoiceRoute.get(
  "/print-kredit/:id",
  [authMiddleware],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.printInvoiceKredit,
);

// print payment kredit
invoiceRoute.get(
  "/print-kredit-payment/:id",
  [authMiddleware],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.printInvoiceKreditPayment,
);

// print invoice barang masuk
invoiceRoute.get(
  "/print-barang-masuk/:id",
  [authMiddleware],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.printInvoiceBarangMasuk,
);

// print invoice barang keluar
invoiceRoute.get(
  "/print-barang-keluar/:id",
  [authMiddleware],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.printInvoiceBarangKeluar,
);

// download pdf
invoiceRoute.get(
  "/:id/transaksi-pdf",
  [authMiddleware],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.downloadInvoicePdf,
);

invoiceRoute.get(
  "/kredit/:id/pdf",
  [authMiddleware],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.downloadInvoiceKreditPdf,
);

// barang masuk
invoiceRoute.get(
  "/barang-masuk/:id/pdf",
  [authMiddleware],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.downloadInvoiceBarangMasukPdf,
);

// barang keluar
invoiceRoute.get(
  "/barang-keluar/:id/pdf",
  [authMiddleware],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.downloadInvoiceBarangKeluarPdf,
);

invoiceRoute.get(
  "/kredit-payment/:id/pdf",
  [authMiddleware],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.downloadInvoiceKreditPaymentPdf,
);

export default invoiceRoute;
