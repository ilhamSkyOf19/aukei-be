import { Router, Request, Response } from "express";
import { paginate } from "../helpers/paginate";
import { InvoiceControllers } from "../controllers/invoice.controller";
import { validationParams } from "../middlewares/validationParams.middleware";
import { GlobalValidation } from "../validations/global.validation";
import { validation } from "../middlewares/validation.middleware";
import { InvoiceValidations } from "../validations/invoice.validation";
import { validationQuery } from "../middlewares/validationQuery.model";

const invoiceRoute: Router = Router();

invoiceRoute.get(
  "/print/:id",
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.print,
);

// print kredit
invoiceRoute.get(
  "/print-kredit/:id",
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.printInvoiceKredit,
);

// print payment kredit
invoiceRoute.get(
  "/print-kredit-payment",
  validationQuery<{ installmentId: number; tempoPaymentIds?: number[] }>(
    InvoiceValidations.INVOICE_PAYMENT_KREDIT,
  ),
  InvoiceControllers.printInvoiceKreditPayment,
);

// print invoice barang masuk
invoiceRoute.get(
  "/print-barang-masuk/:id",
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.printInvoiceBarangMasuk,
);

// print invoice barang keluar
invoiceRoute.get(
  "/print-barang-keluar/:id",
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.printInvoiceBarangKeluar,
);

export default invoiceRoute;
