"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const transaction_validation_1 = require("../validations/transaction.validation");
const statistik_controller_1 = require("../controllers/statistik.controller");
const validationQuery_model_1 = require("../middlewares/validationQuery.model");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const produk_validation_1 = require("../validations/produk.validation");
const statistik_validation_1 = require("../validations/statistik.validation");
const statistikRoute = (0, express_1.Router)();
// ringkasan transaction
statistikRoute.get("/ringkasan", auth_middleware_1.authMiddleware, (0, validationQuery_model_1.validationQuery)(transaction_validation_1.TransactionValidation.QUERY_RINGKASAN), statistik_controller_1.StatistikControllers.ringkasanTransaction);
// statistik with persentase
statistikRoute.get("/statistik", [auth_middleware_1.authMiddleware], (0, validationQuery_model_1.validationQuery)(transaction_validation_1.TransactionValidation.QUERY_STATISTIK), statistik_controller_1.StatistikControllers.findStatistikWithPersentaseType);
// chart omzet
statistikRoute.get("/chart-omzet", [auth_middleware_1.authMiddleware], (0, validationQuery_model_1.validationQuery)(transaction_validation_1.TransactionValidation.QUERY_STATISTIK), statistik_controller_1.StatistikControllers.chartOmzet);
// chart omzet
statistikRoute.get("/chart-kas-masuk", [auth_middleware_1.authMiddleware], (0, validationQuery_model_1.validationQuery)(transaction_validation_1.TransactionValidation.QUERY_STATISTIK), statistik_controller_1.StatistikControllers.chartKasMasuk);
// chart kerugian
statistikRoute.get("/chart-kerugian", [auth_middleware_1.authMiddleware], (0, validationQuery_model_1.validationQuery)(transaction_validation_1.TransactionValidation.QUERY_STATISTIK), statistik_controller_1.StatistikControllers.chartKerugian);
statistikRoute.get("/chart-modal", [auth_middleware_1.authMiddleware], (0, validationQuery_model_1.validationQuery)(transaction_validation_1.TransactionValidation.QUERY_STATISTIK), statistik_controller_1.StatistikControllers.chartModal);
statistikRoute.get("/chart-laba", [auth_middleware_1.authMiddleware], (0, validationQuery_model_1.validationQuery)(transaction_validation_1.TransactionValidation.QUERY_STATISTIK), statistik_controller_1.StatistikControllers.chartLaba);
statistikRoute.get("/chart-produk", [auth_middleware_1.authMiddleware], (0, validationQuery_model_1.validationQuery)(transaction_validation_1.TransactionValidation.QUERY_STATISTIK), statistik_controller_1.StatistikControllers.chartProduk);
statistikRoute.get("/chart-barang-rusak", [auth_middleware_1.authMiddleware], (0, validationQuery_model_1.validationQuery)(transaction_validation_1.TransactionValidation.QUERY_STATISTIK), statistik_controller_1.StatistikControllers.chartBarangRusak);
statistikRoute.get("/chart-barang-hilang", [auth_middleware_1.authMiddleware], (0, validationQuery_model_1.validationQuery)(transaction_validation_1.TransactionValidation.QUERY_STATISTIK), statistik_controller_1.StatistikControllers.chartBarangHilang);
statistikRoute.get("/chart-item", [auth_middleware_1.authMiddleware], (0, validationQuery_model_1.validationQuery)(transaction_validation_1.TransactionValidation.QUERY_STATISTIK), statistik_controller_1.StatistikControllers.chartItem);
statistikRoute.get("/chart-metode-pembayaran", [auth_middleware_1.authMiddleware], (0, validationQuery_model_1.validationQuery)(transaction_validation_1.TransactionValidation.QUERY_STATISTIK), statistik_controller_1.StatistikControllers.chartMetodePembayaran);
statistikRoute.get("/top-pelanggan", [auth_middleware_1.authMiddleware], (0, validationQuery_model_1.validationQuery)(statistik_validation_1.StatistikValidations.QUERY_STATISTIK_TOP_PELANGGAN), statistik_controller_1.StatistikControllers.statistikTopPelanggan);
statistikRoute.get("/top-produk", [auth_middleware_1.authMiddleware], (0, validationQuery_model_1.validationQuery)(statistik_validation_1.StatistikValidations.QUERY_STATISTIK_TOP_PRODUK), statistik_controller_1.StatistikControllers.statistikTopProduk);
// get kebutuhan barang
statistikRoute.get("/kebutuhan-barang-booking", [auth_middleware_1.authMiddleware], (0, validationQuery_model_1.validationQuery)(produk_validation_1.ProdukValidation.QUERY_WITH_KATEGORI), statistik_controller_1.StatistikControllers.kebutuhanBarangBookingWithMeta);
// statistik pantauan stok
statistikRoute.get("/statistik-pantauan-stok", [auth_middleware_1.authMiddleware], (0, validationQuery_model_1.validationQuery)(produk_validation_1.ProdukValidation.QUERY_KATEGORI_ID), statistik_controller_1.StatistikControllers.statistikPantauanStok);
exports.default = statistikRoute;
