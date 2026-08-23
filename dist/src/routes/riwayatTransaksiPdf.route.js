"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const validationParams_middleware_1 = require("../middlewares/validationParams.middleware");
const global_validation_1 = require("../validations/global.validation");
const riwayatTransaksiPdf_controller_1 = require("../controllers/riwayatTransaksiPdf.controller");
const validationQuery_model_1 = require("../middlewares/validationQuery.model");
const riwayatTransaksiExcel_controller_1 = require("../controllers/riwayatTransaksiExcel.controller");
const riwayatTransaksiExportRoute = (0, express_1.Router)();
// pdf
riwayatTransaksiExportRoute.get("/pdf-pelanggan/:id", [auth_middleware_1.authMiddleware], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), (0, validationQuery_model_1.validationQuery)(global_validation_1.GlobalValidation.QUERY_ONLY_RANGE_DATE), riwayatTransaksiPdf_controller_1.RiwayatTransaksiPdfControllers.downloadInvoiceBarangKeluarPdf);
// excel
riwayatTransaksiExportRoute.get("/excel-pelanggan/:id", [auth_middleware_1.authMiddleware], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), (0, validationQuery_model_1.validationQuery)(global_validation_1.GlobalValidation.QUERY_ONLY_RANGE_DATE), riwayatTransaksiExcel_controller_1.RiwayatTransaksiExcelControllers.downloadInvoiceBarangKeluarExcel);
exports.default = riwayatTransaksiExportRoute;
