"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const statistikPdf_controller_1 = require("../controllers/statistikPdf.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const validationQuery_model_1 = require("../middlewares/validationQuery.model");
const global_validation_1 = require("../validations/global.validation");
const statistikPdfRoute = (0, express_1.Router)();
// statistik all export
statistikPdfRoute.get("/all", [auth_middleware_1.authMiddleware], (0, validationQuery_model_1.validationQuery)(global_validation_1.GlobalValidation.QUERY_ONLY_RANGE_DATE), statistikPdf_controller_1.StatistikPdfControllers.exportAll);
// statistik booking export
statistikPdfRoute.get("/booking", [auth_middleware_1.authMiddleware], (0, validationQuery_model_1.validationQuery)(global_validation_1.GlobalValidation.QUERY_ONLY_RANGE_DATE), statistikPdf_controller_1.StatistikPdfControllers.exportBooking);
// statistik booking export
statistikPdfRoute.get("/laporan-stok", [auth_middleware_1.authMiddleware], statistikPdf_controller_1.StatistikPdfControllers.exportLaporanStok);
// top produk export
statistikPdfRoute.get("/top-produk", [auth_middleware_1.authMiddleware], (0, validationQuery_model_1.validationQuery)(global_validation_1.GlobalValidation.QUERY_ONLY_RANGE_DATE), statistikPdf_controller_1.StatistikPdfControllers.exportLaporanTopProduk);
// top pelanggan export
statistikPdfRoute.get("/top-pelanggan", [auth_middleware_1.authMiddleware], (0, validationQuery_model_1.validationQuery)(global_validation_1.GlobalValidation.QUERY_ONLY_RANGE_DATE), statistikPdf_controller_1.StatistikPdfControllers.exportLaporanTopPelanggan);
exports.default = statistikPdfRoute;
