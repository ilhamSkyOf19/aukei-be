"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const validationQuery_model_1 = require("../middlewares/validationQuery.model");
const tempo_validation_1 = require("../validations/tempo.validation");
const tempo_controller_1 = require("../controllers/tempo.controller");
const global_validation_1 = require("../validations/global.validation");
const validationParams_middleware_1 = require("../middlewares/validationParams.middleware");
const tempoRoute = (0, express_1.Router)();
// statistik
tempoRoute.get("/statistik/pelanggan/:pelangganId", auth_middleware_1.authMiddleware, (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_PELANGGAN_ID), tempo_controller_1.TempoControllers.statistikDetailPelanggan);
// statistik
tempoRoute.get("/statistik", auth_middleware_1.authMiddleware, tempo_controller_1.TempoControllers.statistik);
// find all by pelanggan
tempoRoute.get("/pelanggan/:pelangganId", auth_middleware_1.authMiddleware, (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_PELANGGAN_ID), (0, validationQuery_model_1.validationQuery)(tempo_validation_1.TempoValidations.QUERY_SHORT), tempo_controller_1.TempoControllers.findAllByPelanggan);
// history payment installment
tempoRoute.get("/:id/history-payment", auth_middleware_1.authMiddleware, (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), (0, validationQuery_model_1.validationQuery)(tempo_validation_1.TempoValidations.QUERY_HISTORY_PAYMENT), tempo_controller_1.TempoControllers.findHistoryPaymentInstallmentByTempoId);
// find all
tempoRoute.get("/:id", auth_middleware_1.authMiddleware, (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), tempo_controller_1.TempoControllers.findWithInstallmentsByTempoId);
// find all
tempoRoute.get("/", auth_middleware_1.authMiddleware, (0, validationQuery_model_1.validationQuery)(tempo_validation_1.TempoValidations.QUERY), tempo_controller_1.TempoControllers.findAll);
exports.default = tempoRoute;
