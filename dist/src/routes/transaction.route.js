"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const acl_middleware_1 = require("../middlewares/acl.middleware");
const constant_types_1 = require("../types/constant.types");
const validation_middleware_1 = require("../middlewares/validation.middleware");
const transaction_validation_1 = require("../validations/transaction.validation");
const transaction_controller_1 = require("../controllers/transaction.controller");
const validationParams_middleware_1 = require("../middlewares/validationParams.middleware");
const global_validation_1 = require("../validations/global.validation");
const validationQuery_model_1 = require("../middlewares/validationQuery.model");
const transactionRoute = (0, express_1.Router)();
// create
transactionRoute.post("/", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.KASIR])], (0, validation_middleware_1.validation)(transaction_validation_1.TransactionValidation.CREATE), transaction_controller_1.TransactionControllers.create);
// statistik
transactionRoute.get("/booking/statistik/pelanggan/:pelangganId", auth_middleware_1.authMiddleware, (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_PELANGGAN_ID), transaction_controller_1.TransactionControllers.statistikBookingByPelanggan);
// statistik
transactionRoute.get("/booking/statistik", auth_middleware_1.authMiddleware, transaction_controller_1.TransactionControllers.statistikBookingAll);
// statistik
transactionRoute.get("/booking/kebutuhan-barang", [auth_middleware_1.authMiddleware], (0, validationQuery_model_1.validationQuery)(transaction_validation_1.TransactionValidation.QUERY_TRANSACTION_ID), transaction_controller_1.TransactionControllers.kebutuhanBarang);
// find all riwayat booking
transactionRoute.get("/booking", [auth_middleware_1.authMiddleware], (0, validationQuery_model_1.validationQuery)(global_validation_1.GlobalValidation.QUERY), transaction_controller_1.TransactionControllers.findRiwayatTransaksiBooking);
// find all  booking by pelanggan
transactionRoute.get("/booking/pelanggan/:pelangganId", [auth_middleware_1.authMiddleware], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_PELANGGAN_ID), (0, validationQuery_model_1.validationQuery)(transaction_validation_1.TransactionValidation.QUERY), transaction_controller_1.TransactionControllers.findTransacionBookingByPelanggan);
// find by pelanggan id
transactionRoute.get("/completed/pelanggan/:pelangganId", [auth_middleware_1.authMiddleware], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_PELANGGAN_ID), (0, validationQuery_model_1.validationQuery)(transaction_validation_1.TransactionValidation.QUERY_COMPLETED), transaction_controller_1.TransactionControllers.findAllByPelanggan);
//  find for retur barang
transactionRoute.get("/:id/for-retur-barang", [auth_middleware_1.authMiddleware], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), transaction_controller_1.TransactionControllers.findDetailForReturBarang);
transactionRoute.get("/", [auth_middleware_1.authMiddleware], (0, validationQuery_model_1.validationQuery)(transaction_validation_1.TransactionValidation.QUERY), transaction_controller_1.TransactionControllers.findRiwayatTransaksi);
// find by id
transactionRoute.get("/:id", [auth_middleware_1.authMiddleware], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), transaction_controller_1.TransactionControllers.findById);
// exp
exports.default = transactionRoute;
