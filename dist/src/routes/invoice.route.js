"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const invoice_controller_1 = require("../controllers/invoice.controller");
const validationParams_middleware_1 = require("../middlewares/validationParams.middleware");
const global_validation_1 = require("../validations/global.validation");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const invoiceRoute = (0, express_1.Router)();
invoiceRoute.get("/print/:id", [auth_middleware_1.authMiddleware], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), invoice_controller_1.InvoiceControllers.print);
// print kredit
invoiceRoute.get("/print-kredit/:id", [auth_middleware_1.authMiddleware], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), invoice_controller_1.InvoiceControllers.printInvoiceKredit);
// print payment kredit
invoiceRoute.get("/print-kredit-payment/:id", [auth_middleware_1.authMiddleware], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), invoice_controller_1.InvoiceControllers.printInvoiceKreditPayment);
// print invoice barang masuk
invoiceRoute.get("/print-barang-masuk/:id", [auth_middleware_1.authMiddleware], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), invoice_controller_1.InvoiceControllers.printInvoiceBarangMasuk);
// print invoice barang keluar
invoiceRoute.get("/print-barang-keluar/:id", [auth_middleware_1.authMiddleware], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), invoice_controller_1.InvoiceControllers.printInvoiceBarangKeluar);
// download pdf
invoiceRoute.get("/:id/transaksi-pdf", [auth_middleware_1.authMiddleware], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), invoice_controller_1.InvoiceControllers.downloadInvoicePdf);
invoiceRoute.get("/kredit/:id/pdf", [auth_middleware_1.authMiddleware], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), invoice_controller_1.InvoiceControllers.downloadInvoiceKreditPdf);
// barang masuk
invoiceRoute.get("/barang-masuk/:id/pdf", [auth_middleware_1.authMiddleware], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), invoice_controller_1.InvoiceControllers.downloadInvoiceBarangMasukPdf);
// barang keluar
invoiceRoute.get("/barang-keluar/:id/pdf", [auth_middleware_1.authMiddleware], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), invoice_controller_1.InvoiceControllers.downloadInvoiceBarangKeluarPdf);
invoiceRoute.get("/kredit-payment/:id/pdf", [auth_middleware_1.authMiddleware], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), invoice_controller_1.InvoiceControllers.downloadInvoiceKreditPaymentPdf);
exports.default = invoiceRoute;
